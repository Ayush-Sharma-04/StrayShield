import crypto from "node:crypto";
import {
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { ddb } from "../shared/ddb.js";
import {
  BUNDLE_STATUS,
  LEASE_SECONDS,
  MAX_ALLOCATION_RADIUS_KM,
  ROLES,
  URGENCY_NORM,
} from "../shared/constants.js";
import { haversineKm } from "../shared/geo.js";
import {
  badRequest,
  created,
  forbidden,
  getAuthContext,
  hasAnyRole,
  mapDdbError,
  ok,
  unauthorized,
} from "../shared/response.js";
import { validateAllocationPayload } from "../shared/validate.js";

const SHELTERS_TABLE = process.env.SHELTERS_TABLE || "SheltersAndStock";
const BUNDLES_TABLE = process.env.BUNDLES_TABLE || "DispatchBundles";

/**
 * Pure Weighted Resource Allocation Engine:
 * Score = 0.50 * U_norm + 0.35 * D_norm - 0.15 * Dist_norm
 */
export function computeWeightedAllocations(
  candidates,
  quantity,
  donorLat,
  donorLng,
  maxRadiusKm = MAX_ALLOCATION_RADIUS_KM
) {
  const eligible = candidates
    .filter((c) => Number(c.neededQty) > 0)
    .map((c) => ({
      ...c,
      distanceKm: haversineKm(donorLat, donorLng, c.lat, c.lng),
    }))
    .filter((c) => c.distanceKm <= maxRadiusKm);

  if (eligible.length === 0) {
    return { allocations: [], unallocatedQty: quantity };
  }

  const maxNeeded = Math.max(...eligible.map((c) => Number(c.neededQty)));

  const scored = eligible
    .map((c) => {
      const uNorm = URGENCY_NORM[c.urgency] ?? 0.33;
      const dNorm = maxNeeded > 0 ? Number(c.neededQty) / maxNeeded : 0;
      const distNorm = maxRadiusKm > 0 ? c.distanceKm / maxRadiusKm : 0;
      const score = 0.5 * uNorm + 0.35 * dNorm - 0.15 * distNorm;
      return {
        ...c,
        score: Math.round(score * 1000) / 1000,
      };
    })
    .sort((a, b) => b.score - a.score);

  let remaining = quantity;
  const allocations = [];

  for (const shelter of scored) {
    if (remaining <= 0) break;
    const allocatedQty = Math.min(remaining, Number(shelter.neededQty));
    if (allocatedQty > 0) {
      allocations.push({
        shelterId: shelter.shelterId,
        shelterName: shelter.shelterName || shelter.shelterId,
        itemType: shelter.itemType,
        urgency: shelter.urgency,
        distanceKm: Math.round(shelter.distanceKm * 10) / 10,
        score: shelter.score,
        neededQty: shelter.neededQty,
        allocatedQty,
      });
      remaining -= allocatedQty;
    }
  }

  return { allocations, unallocatedQty: remaining };
}

/**
 * Generates deterministic bundleId from idempotencyKey and shelterId.
 */
export function deriveBundleId(idempotencyKey, shelterId) {
  return crypto
    .createHash("sha256")
    .update(`${idempotencyKey}:${shelterId}`)
    .digest("hex")
    .slice(0, 24);
}

export async function handleRecommendAllocation(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.CITIZEN, ROLES.VOLUNTEER])) {
    return forbidden("Only CITIZEN or VOLUNTEER may request allocation recommendations.");
  }

  const body = JSON.parse(event.body || "{}");
  const err = validateAllocationPayload(body);
  if (err) return badRequest(err);

  const radiusKm = Number(body.radiusKm ?? MAX_ALLOCATION_RADIUS_KM);

  const queryRes = await ddb.send(
    new QueryCommand({
      TableName: SHELTERS_TABLE,
      IndexName: "UrgencyIndex",
      KeyConditionExpression: "itemType = :item",
      ExpressionAttributeValues: { ":item": body.itemType },
      ScanIndexForward: false,
    })
  );

  const result = computeWeightedAllocations(
    queryRes.Items || [],
    body.quantity,
    body.lat,
    body.lng,
    radiusKm
  );

  return ok({
    itemType: body.itemType,
    requestedQty: body.quantity,
    ...result,
  });
}

export async function handleCommitAllocation(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.CITIZEN, ROLES.VOLUNTEER])) {
    return forbidden("Only CITIZEN or VOLUNTEER may commit supply allocations.");
  }

  const body = JSON.parse(event.body || "{}");
  if (!body.idempotencyKey || typeof body.idempotencyKey !== "string") {
    return badRequest("idempotencyKey is required.");
  }
  if (!Array.isArray(body.allocations) || body.allocations.length === 0) {
    return badRequest("allocations must be a non-empty array.");
  }

  const isoNow = new Date().toISOString();
  const transactItems = [];
  const createdBundles = [];

  for (const alloc of body.allocations) {
    const qty = Number(alloc.allocatedQty);
    if (!alloc.shelterId || !alloc.itemType || !Number.isFinite(qty) || qty <= 0) {
      return badRequest("Invalid allocation entry.");
    }

    transactItems.push({
      Update: {
        TableName: SHELTERS_TABLE,
        Key: {
          shelterId: alloc.shelterId,
          recordType: alloc.itemType,
        },
        UpdateExpression:
          "SET neededQty = neededQty - :qty, reservedQty = if_not_exists(reservedQty, :zero) + :qty, updatedAt = :now",
        ConditionExpression: "neededQty >= :qty",
        ExpressionAttributeValues: {
          ":qty": qty,
          ":zero": 0,
          ":now": isoNow,
        },
      },
    });

    const bundleId = deriveBundleId(body.idempotencyKey, alloc.shelterId);
    const bundle = {
      bundleId,
      donorId: auth.userId,
      shelterId: alloc.shelterId,
      volunteerId: null,
      items: [{ itemType: alloc.itemType, qty }],
      status: BUNDLE_STATUS.OPEN,
      proposedShelterId: null,
      leaseExpiresAt: null,
      createdAt: isoNow,
      updatedAt: isoNow,
    };

    transactItems.push({
      Put: {
        TableName: BUNDLES_TABLE,
        Item: bundle,
        ConditionExpression: "attribute_not_exists(bundleId)",
      },
    });

    createdBundles.push(bundle);
  }

  await ddb.send(new TransactWriteCommand({ TransactItems: transactItems }));

  return created({ bundles: createdBundles });
}

export async function handleClaimBundle(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.VOLUNTEER, ROLES.VET])) {
    return forbidden("Only VOLUNTEER or VET may claim supply bundles.");
  }

  const bundleId = event.pathParameters?.id;
  if (!bundleId) return badRequest("Missing bundle id.");

  const now = Math.floor(Date.now() / 1000);
  const res = await ddb.send(
    new UpdateCommand({
      TableName: BUNDLES_TABLE,
      Key: { bundleId },
      UpdateExpression:
        "SET #s = :claimed, volunteerId = :vol, leaseExpiresAt = :lease, updatedAt = :now",
      ConditionExpression:
        "#s = :open OR (#s = :claimed AND leaseExpiresAt < :epochNow)",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":claimed": BUNDLE_STATUS.CLAIMED,
        ":open": BUNDLE_STATUS.OPEN,
        ":vol": auth.userId,
        ":lease": now + LEASE_SECONDS,
        ":epochNow": now,
        ":now": new Date().toISOString(),
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return ok({ bundle: res.Attributes });
}

export async function handleDetourResponse(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.VOLUNTEER, ROLES.VET])) {
    return forbidden("Only assigned VOLUNTEER may respond to detour proposals.");
  }

  const bundleId = event.pathParameters?.id;
  if (!bundleId) return badRequest("Missing bundle id.");

  const body = JSON.parse(event.body || "{}");
  if (typeof body.accept !== "boolean") {
    return badRequest("accept (boolean) is required.");
  }

  const isoNow = new Date().toISOString();
  const updateExpr = body.accept
    ? "SET #s = :inTransit, shelterId = proposedShelterId, proposedShelterId = :nullVal, updatedAt = :now"
    : "SET #s = :inTransit, proposedShelterId = :nullVal, updatedAt = :now";

  const res = await ddb.send(
    new UpdateCommand({
      TableName: BUNDLES_TABLE,
      Key: { bundleId },
      UpdateExpression: updateExpr,
      ConditionExpression: "volunteerId = :vol AND #s = :redirectProposed",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":inTransit": BUNDLE_STATUS.IN_TRANSIT,
        ":redirectProposed": BUNDLE_STATUS.REDIRECT_PROPOSED,
        ":vol": auth.userId,
        ":nullVal": null,
        ":now": isoNow,
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return ok({ bundle: res.Attributes });
}

export async function handler(event) {
  try {
    const routeKey = event.routeKey || `${event.httpMethod} ${event.resource}`;
    if (routeKey.includes("/allocations/recommend")) {
      return await handleRecommendAllocation(event);
    }
    if (routeKey.includes("/allocations/commit")) {
      return await handleCommitAllocation(event);
    }
    if (routeKey.includes("/bundles/{id}/claim")) {
      return await handleClaimBundle(event);
    }
    if (routeKey.includes("/bundles/{id}/detour-response")) {
      return await handleDetourResponse(event);
    }
    return badRequest(`Unsupported route: ${routeKey}`);
  } catch (err) {
    return mapDdbError(err);
  }
}

