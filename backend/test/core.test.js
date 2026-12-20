import test from "node:test";
import assert from "node:assert/strict";

import {
  encodeGeohash,
  decodeGeohash,
  getGeohashWithNeighbors,
  haversineKm,
  fuzzCoordinates,
} from "../shared/geo.js";
import {
  validatePresignPayload,
  validateCreateTicketPayload,
  validateAllocationPayload,
  isValidVetLicenseId,
} from "../shared/validate.js";
import {
  computeWeightedAllocations,
  deriveBundleId,
} from "../functions/dispatchService.js";
import { serializeTicketForRequester } from "../functions/ticketService.js";
import { isCriticalEscalation } from "../functions/streamProcessor.js";
import { handler as cognitoPreSignUp } from "../functions/cognitoTriggers.js";
import { ITEM_TYPES, SEVERITY, TICKET_STATUS, URGENCY } from "../shared/constants.js";

test("geohash encoding, decoding, and 9-cell neighbor lookup", () => {
  const gh = encodeGeohash(37.781, -122.412, 5);
  assert.equal(gh.length, 5);
  assert.equal(gh, "9q8yy");

  const decoded = decodeGeohash(gh);
  assert.ok(Math.abs(decoded.lat - 37.781) < 0.05);
  assert.ok(Math.abs(decoded.lng - -122.412) < 0.05);

  const neighbors = getGeohashWithNeighbors(37.781, -122.412, 5);
  assert.equal(neighbors.length, 9);
  assert.ok(neighbors.includes(gh));
});

test("haversineKm and fuzzCoordinates accuracy", () => {
  const d = haversineKm(37.781, -122.412, 37.794, -122.403);
  assert.ok(d > 1.2 && d < 2.0, `Expected ~1.6 km, got ${d}`);

  const fuzzed = fuzzCoordinates(37.781456, -122.412789);
  assert.equal(fuzzed.approxLat, 37.781);
  assert.equal(fuzzed.approxLng, -122.413);
});

test("runtime payload validators enforce constraints", () => {
  assert.equal(
    validatePresignPayload({ contentType: "image/jpeg", fileSize: 1024 }),
    null
  );
  assert.ok(
    validatePresignPayload({ contentType: "application/pdf", fileSize: 1024 })
  );
  assert.ok(
    validatePresignPayload({ contentType: "image/png", fileSize: 10 * 1024 * 1024 })
  );

  assert.equal(
    validateCreateTicketPayload({
      severity: SEVERITY.COLD_EXPOSURE,
      lat: 37.781,
      lng: -122.412,
      landmark: "North Pier Freight Yard",
      needsVet: false,
    }),
    null
  );
  assert.ok(
    validateCreateTicketPayload({
      severity: "UNKNOWN",
      lat: 37.781,
      lng: -122.412,
      landmark: "North Pier",
      needsVet: false,
    })
  );

  assert.equal(
    validateAllocationPayload({
      itemType: ITEM_TYPES.KIBBLE_KG,
      quantity: 120,
      lat: 37.781,
      lng: -122.412,
    }),
    null
  );
  assert.ok(
    validateAllocationPayload({
      itemType: "ITEM#INVALID",
      quantity: 10,
      lat: 37.781,
      lng: -122.412,
    })
  );
});

test("Weighted Allocation Engine scores and greedily splits within 15 km", () => {
  const candidates = [
    {
      shelterId: "sh-1",
      shelterName: "Hearthstone Haven",
      itemType: ITEM_TYPES.KIBBLE_KG,
      urgency: URGENCY.CRITICAL,
      neededQty: 70,
      lat: 37.79,
      lng: -122.405,
    },
    {
      shelterId: "sh-2",
      shelterName: "Bayview Rescue Loft",
      itemType: ITEM_TYPES.KIBBLE_KG,
      urgency: URGENCY.HIGH,
      neededQty: 70,
      lat: 37.75,
      lng: -122.43,
    },
    {
      shelterId: "sh-3",
      shelterName: "Far Outpost",
      itemType: ITEM_TYPES.KIBBLE_KG,
      urgency: URGENCY.CRITICAL,
      neededQty: 100,
      lat: 38.2,
      lng: -122.9, // > 50 km away, should be filtered out
    },
  ];

  const { allocations, unallocatedQty } = computeWeightedAllocations(
    candidates,
    120,
    37.781,
    -122.412,
    15
  );

  assert.equal(allocations.length, 2);
  assert.equal(allocations[0].shelterId, "sh-1");
  assert.equal(allocations[0].allocatedQty, 70);
  assert.equal(allocations[1].shelterId, "sh-2");
  assert.equal(allocations[1].allocatedQty, 50);
  assert.equal(unallocatedQty, 0);
});

test("deriveBundleId is deterministic per idempotencyKey and shelterId", () => {
  const a = deriveBundleId("idem-123", "sh-1");
  const b = deriveBundleId("idem-123", "sh-1");
  const c = deriveBundleId("idem-123", "sh-2");
  assert.equal(a, b);
  assert.notEqual(a, c);
});

test("location privacy serializer masks exact coordinates for public and unassigned users", () => {
  const ticket = {
    ticketId: "TK-4092",
    creatorId: "user-creator",
    status: TICKET_STATUS.CLAIMED,
    severity: SEVERITY.INJURY_CRITICAL,
    needsVet: true,
    landmark: "North Pier",
    geohash5: "9q8yy",
    approxLat: 37.781,
    approxLng: -122.412,
    exactLat: 37.78142,
    exactLng: -122.41231,
    reporterContact: "+1-555-0192",
    assignedVolunteerId: "vol-1",
    createdAt: "2026-12-20T00:00:00Z",
    updatedAt: "2026-12-20T00:05:00Z",
  };

  const publicView = serializeTicketForRequester(ticket, null);
  assert.equal(publicView.locationPrecision, "FUZZED_NEIGHBORHOOD");
  assert.equal(publicView.exactLat, undefined);
  assert.equal(publicView.reporterContact, undefined);

  const otherVolView = serializeTicketForRequester(ticket, "vol-other");
  assert.equal(otherVolView.locationPrecision, "FUZZED_NEIGHBORHOOD");
  assert.equal(otherVolView.exactLat, undefined);

  const assignedView = serializeTicketForRequester(ticket, "vol-1");
  assert.equal(assignedView.locationPrecision, "EXACT");
  assert.equal(assignedView.exactLat, 37.78142);
  assert.equal(assignedView.reporterContact, "+1-555-0192");
});

test("isCriticalEscalation detects transition to CRITICAL", () => {
  assert.equal(
    isCriticalEscalation(
      { recordType: "ITEM#BLANKET", urgency: URGENCY.CRITICAL },
      { recordType: "ITEM#BLANKET", urgency: URGENCY.HIGH }
    ),
    true
  );
  assert.equal(
    isCriticalEscalation(
      { recordType: "ITEM#BLANKET", urgency: URGENCY.CRITICAL },
      { recordType: "ITEM#BLANKET", urgency: URGENCY.CRITICAL }
    ),
    false
  );
});

test("Cognito Pre-Sign-Up validates vetLicenseId for VET role", async () => {
  assert.equal(isValidVetLicenseId("VET-CA-48291"), true);
  assert.equal(isValidVetLicenseId("invalid"), false);

  await assert.doesNotReject(
    cognitoPreSignUp({
      request: {
        userAttributes: {
          "custom:role": "VET",
          "custom:vetLicenseId": "VET-CA-48291",
        },
      },
    })
  );

  await assert.rejects(
    cognitoPreSignUp({
      request: {
        userAttributes: {
          "custom:role": "VET",
          "custom:vetLicenseId": "bad-id",
        },
      },
    })
  );
});

