import crypto from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { SNSClient, PublishCommand } from "@aws-sdk/client-sns";
import {
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { ddb } from "../shared/ddb.js";
import {
  LEASE_SECONDS,
  PRESIGN_TTL_SECONDS,
  ROLES,
  TICKET_STATUS,
} from "../shared/constants.js";
import {
  encodeGeohash,
  fuzzCoordinates,
  getGeohashWithNeighbors,
  haversineKm,
} from "../shared/geo.js";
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
import {
  validateCreateTicketPayload,
  validatePresignPayload,
  validateTicketStatusPayload,
} from "../shared/validate.js";

const s3 = new S3Client({});
const sns = new SNSClient({});

const TICKETS_TABLE = process.env.TICKETS_TABLE || "RescueTickets";
const PHOTOS_BUCKET = process.env.PHOTOS_BUCKET || "strayshield-photos";
const ALERTS_TOPIC_ARN = process.env.ALERTS_TOPIC_ARN || "";

/**
 * Enforces server-side location privacy matrix:
 * Exact coordinates & reporter contact are stripped unless requester is creator or active assigned responder.
 */
export function serializeTicketForRequester(ticket, requesterId) {
  const isPrivileged =
    Boolean(requesterId) &&
    (ticket.creatorId === requesterId || ticket.assignedVolunteerId === requesterId);

  const base = {
    ticketId: ticket.ticketId,
    status: ticket.status,
    severity: ticket.severity,
    needsVet: Boolean(ticket.needsVet),
    landmark: ticket.landmark,
    notes: ticket.notes || "",
    geohash5: ticket.geohash5,
    approxLat: ticket.approxLat,
    approxLng: ticket.approxLng,
    assignedVolunteerId: ticket.assignedVolunteerId || null,
    leaseExpiresAt: ticket.leaseExpiresAt || null,
    photoS3Key: ticket.photoS3Key || null,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
    locationPrecision: isPrivileged ? "EXACT" : "FUZZED_NEIGHBORHOOD",
  };

  if (isPrivileged) {
    base.exactLat = ticket.exactLat;
    base.exactLng = ticket.exactLng;
    base.reporterContact = ticket.reporterContact || null;
  }

  return base;
}

export async function handlePresignUpload(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();

  const body = JSON.parse(event.body || "{}");
  const err = validatePresignPayload(body);
  if (err) return badRequest(err);

  const ext = body.contentType.split("/")[1] || "jpg";
  const photoS3Key = `incidents/${auth.userId}/${crypto.randomUUID()}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: PHOTOS_BUCKET,
    Key: photoS3Key,
    ContentType: body.contentType,
    ContentLength: body.fileSize,
  });

  const uploadUrl = await getSignedUrl(s3, command, {
    expiresIn: PRESIGN_TTL_SECONDS,
  });

  return ok({
    uploadUrl,
    photoS3Key,
    expiresIn: PRESIGN_TTL_SECONDS,
  });
}

export async function handleCreateTicket(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.CITIZEN, ROLES.VOLUNTEER, ROLES.VET])) {
    return forbidden("Only CITIZEN, VOLUNTEER, or VET may submit tickets.");
  }

  const body = JSON.parse(event.body || "{}");
  const err = validateCreateTicketPayload(body);
  if (err) return badRequest(err);

  const nowIso = new Date().toISOString();
  const ticketId = crypto.randomUUID();
  const geohash5 = encodeGeohash(body.lat, body.lng, 5);
  const { approxLat, approxLng } = fuzzCoordinates(body.lat, body.lng);

  const item = {
    ticketId,
    creatorId: auth.userId,
    status: TICKET_STATUS.OPEN,
    severity: body.severity,
    needsVet: body.needsVet,
    landmark: body.landmark.trim(),
    notes: typeof body.notes === "string" ? body.notes.trim() : "",
    geohash5,
    approxLat,
    approxLng,
    exactLat: body.lat,
    exactLng: body.lng,
    reporterContact: body.reporterContact || null,
    assignedVolunteerId: null,
    leaseExpiresAt: null,
    photoS3Key: body.photoS3Key || null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await ddb.send(
    new PutCommand({
      TableName: TICKETS_TABLE,
      Item: item,
      ConditionExpression: "attribute_not_exists(ticketId)",
    })
  );

  if (item.needsVet && ALERTS_TOPIC_ARN) {
    await sns.send(
      new PublishCommand({
        TopicArn: ALERTS_TOPIC_ARN,
        Subject: `StrayShield Vet Alert: ${item.severity} (${item.geohash5})`,
        Message: JSON.stringify({
          event: "VET_TRIAGE_TICKET",
          ticketId,
          severity: item.severity,
          geohash5,
          landmark: item.landmark,
        }),
      })
    );
  }

  return created(serializeTicketForRequester(item, auth.userId));
}

export async function handleListTickets(event) {
  const auth = getAuthContext(event);
  const qs = event.queryStringParameters || {};
  const lat = Number(qs.lat ?? 37.781);
  const lng = Number(qs.lng ?? -122.412);
  const radiusKm = Math.min(50, Math.max(1, Number(qs.radiusKm ?? 15)));
  const needsVetFilter =
    qs.needsVet === "true" ? true : qs.needsVet === "false" ? false : null;

  const cells = getGeohashWithNeighbors(lat, lng, 5);
  const queries = cells.map((cell) =>
    ddb.send(
      new QueryCommand({
        TableName: TICKETS_TABLE,
        IndexName: "GeohashIndex",
        KeyConditionExpression: "geohash5 = :gh",
        ExpressionAttributeValues: { ":gh": cell },
      })
    )
  );

  const results = await Promise.all(queries);
  const merged = results.flatMap((r) => r.Items || []);

  const filtered = merged.filter((t) => {
    if (needsVetFilter !== null && Boolean(t.needsVet) !== needsVetFilter) {
      return false;
    }
    const dist = haversineKm(lat, lng, t.approxLat, t.approxLng);
    return dist <= radiusKm;
  });

  filtered.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

  return ok({
    tickets: filtered.map((t) => serializeTicketForRequester(t, auth.userId)),
    count: filtered.length,
  });
}

export async function handleClaimTicket(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.VOLUNTEER, ROLES.VET])) {
    return forbidden("Only VOLUNTEER or VET responders may claim tickets.");
  }

  const ticketId = event.pathParameters?.id;
  if (!ticketId) return badRequest("Missing ticket id.");

  const now = Math.floor(Date.now() / 1000);
  const leaseExpiresAt = now + LEASE_SECONDS;
  const isoNow = new Date().toISOString();

  const res = await ddb.send(
    new UpdateCommand({
      TableName: TICKETS_TABLE,
      Key: { ticketId },
      UpdateExpression:
        "SET #s = :claimed, assignedVolunteerId = :vol, leaseExpiresAt = :lease, updatedAt = :updated",
      ConditionExpression:
        "#s = :open OR (#s = :claimed AND leaseExpiresAt < :now)",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":claimed": TICKET_STATUS.CLAIMED,
        ":open": TICKET_STATUS.OPEN,
        ":vol": auth.userId,
        ":lease": leaseExpiresAt,
        ":now": now,
        ":updated": isoNow,
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return ok(serializeTicketForRequester(res.Attributes, auth.userId));
}

export async function handleUpdateTicketStatus(event) {
  const auth = getAuthContext(event);
  if (!auth.userId) return unauthorized();
  if (!hasAnyRole(auth, [ROLES.VOLUNTEER, ROLES.VET])) {
    return forbidden("Only assigned VOLUNTEER or VET may update ticket status.");
  }

  const ticketId = event.pathParameters?.id;
  if (!ticketId) return badRequest("Missing ticket id.");

  const body = JSON.parse(event.body || "{}");
  const err = validateTicketStatusPayload(body);
  if (err) return badRequest(err);

  const isoNow = new Date().toISOString();
  const res = await ddb.send(
    new UpdateCommand({
      TableName: TICKETS_TABLE,
      Key: { ticketId },
      UpdateExpression:
        "SET #s = :status, updatedAt = :updated, completionPhotoKey = if_not_exists(completionPhotoKey, :ev)",
      ConditionExpression: "assignedVolunteerId = :vol",
      ExpressionAttributeNames: { "#s": "status" },
      ExpressionAttributeValues: {
        ":status": body.status,
        ":updated": isoNow,
        ":vol": auth.userId,
        ":ev": body.evidenceS3Key || null,
      },
      ReturnValues: "ALL_NEW",
    })
  );

  return ok(serializeTicketForRequester(res.Attributes, auth.userId));
}

export async function handler(event) {
  try {
    const routeKey = event.routeKey || `${event.httpMethod} ${event.resource}`;
    if (routeKey.includes("/uploads/presign")) return await handlePresignUpload(event);
    if (routeKey.startsWith("POST /tickets") && !routeKey.includes("/claim")) {
      return await handleCreateTicket(event);
    }
    if (routeKey.startsWith("GET /tickets")) return await handleListTickets(event);
    if (routeKey.includes("/tickets/{id}/claim")) return await handleClaimTicket(event);
    if (routeKey.includes("/tickets/{id}/status")) return await handleUpdateTicketStatus(event);
    return badRequest(`Unsupported route: ${routeKey}`);
  } catch (err) {
    return mapDdbError(err);
  }
}

