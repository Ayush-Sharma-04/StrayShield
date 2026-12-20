export const TICKET_STATUS = Object.freeze({
  OPEN: "OPEN",
  CLAIMED: "CLAIMED",
  EN_ROUTE: "EN_ROUTE",
  RESOLVED: "RESOLVED",
  EXPIRED: "EXPIRED",
  CANCELLED: "CANCELLED",
});

export const SEVERITY = Object.freeze({
  COLD_EXPOSURE: "COLD_EXPOSURE",
  HUNGER: "HUNGER",
  INJURY_CRITICAL: "INJURY_CRITICAL",
});

export const ITEM_TYPES = Object.freeze({
  BLANKET: "ITEM#BLANKET",
  JUTE_COAT: "ITEM#JUTE_COAT",
  KIBBLE_KG: "ITEM#KIBBLE_KG",
  FIRST_AID: "ITEM#FIRST_AID",
});

export const URGENCY = Object.freeze({
  CRITICAL: "CRITICAL",
  HIGH: "HIGH",
  MEDIUM: "MEDIUM",
});

export const URGENCY_SCORE = Object.freeze({
  CRITICAL: 3,
  HIGH: 2,
  MEDIUM: 1,
});

export const URGENCY_NORM = Object.freeze({
  CRITICAL: 1.0,
  HIGH: 0.66,
  MEDIUM: 0.33,
});

export const BUNDLE_STATUS = Object.freeze({
  OPEN: "OPEN",
  CLAIMED: "CLAIMED",
  IN_TRANSIT: "IN_TRANSIT",
  REDIRECT_PROPOSED: "REDIRECT_PROPOSED",
  DELIVERED: "DELIVERED",
});

export const ROLES = Object.freeze({
  CITIZEN: "CITIZEN",
  VOLUNTEER: "VOLUNTEER",
  SHELTER: "SHELTER",
  VET: "VET",
});

export const LEASE_SECONDS = 1800; // 30-minute confirmation window
export const MAX_ALLOCATION_RADIUS_KM = 15;
export const DETOUR_RADIUS_KM = 5;
export const PRESIGN_TTL_SECONDS = 60;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_TYPES = Object.freeze([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

