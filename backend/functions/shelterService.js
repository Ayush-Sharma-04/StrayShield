import { ScanCommand, UpdateCommand } from "@aws-sdk/lib-dynamodb";
import { ddb } from "../shared/ddb.js";
import { ROLES, URGENCY_SCORE } from "../shared/constants.js";
import {
  badRequest,
  forbidden,
  getAuthContext,
  hasAnyRole,
  mapDdbError,
  ok,
  unauthorized,
} from "../shared/response.js";
import { validateStockUpdatePayload } from "../shared/validate.js";

const SHELTERS_TABLE = process.env.SHELTERS_TABLE || "SheltersAndStock";

export async function handleListInventory() {
  const res = await ddb.send(new ScanCommand({ TableName: SHELTERS_TABLE }));
  const items = res.Items || [];

  const sheltersMap = new Map();
  for (const row of items) {
    if (!sheltersMap.has(row.shelterId)) {
      sheltersMap.set(row.shelterId, {
        shelterId: row.shelterId,
        name: row.shelterName || row.shelterId,
        lat: row.lat,
        lng: row.lng,
        geohash5: row.geohash5,
        items: [],
      });
    }
    if (row.recordType === "META") {
      const s = sheltersMap.get(row.shelterId);
      s.name = row.name || s.name;
      s.lat = row.lat ?? s.lat;
      s.lng = row.lng ?? s.lng;
      s.geohash5 = row.geohash5 ?? s.geohash5;
    } else if (row.recordType?.startsWith("ITEM#")) {
      sheltersMap.get(row.shelterId).items.push({
        itemType: row.itemType,
        neededQty: row.neededQty ?? 0,
        availableQty: row.availableQty ?? 0,
        reservedQty: row.reservedQty ?? 0,
        urgency: row.urgency || "MEDIUM",
        urgencyScore: row.urgencyScore ?? 1,
      });
    }
  }

  return ok({ shelters: Array.from(sheltersMap.values()) });
}

export async function handleUpdateStock(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.SHELTER])) {
    return forbidden("Only SHELTER coordinators may update shelter stock.");
  }

  const shelterId = event.pathParameters?.id;
  if (!shelterId) return badRequest("Missing shelter id.");

  const body = JSON.parse(event.body || "{}");
  const err = validateStockUpdatePayload(body);
  if (err) return badRequest(err);

  const updates = ["updatedAt = :now"];
  const values = { ":now": new Date().toISOString() };

  if (body.neededQty !== undefined) {
    updates.push("neededQty = :needed");
    values[":needed"] = body.neededQty;
  }
  if (body.availableQty !== undefined) {
    updates.push("availableQty = :avail");
    values[":avail"] = body.availableQty;
  }
  if (body.urgency !== undefined) {
    updates.push("urgency = :urg, urgencyScore = :uScore");
    values[":urg"] = body.urgency;
    values[":uScore"] = URGENCY_SCORE[body.urgency];
  }

  const res = await ddb.send(
    new UpdateCommand({
      TableName: SHELTERS_TABLE,
      Key: {
        shelterId,
        recordType: body.itemType,
      },
      UpdateExpression: `SET ${updates.join(", ")}`,
      ExpressionAttributeValues: values,
      ReturnValues: "ALL_NEW",
    })
  );

  return ok({ item: res.Attributes });
}

export async function handler(event) {
  try {
    const routeKey = event.routeKey || `${event.httpMethod} ${event.resource}`;
    if (routeKey.startsWith("GET /shelters/inventory")) {
      return await handleListInventory();
    }
    if (routeKey.includes("/shelters/{id}/stock")) {
      return await handleUpdateStock(event);
    }
    return badRequest(`Unsupported route: ${routeKey}`);
  } catch (err) {
    return mapDdbError(err);
  }
}

