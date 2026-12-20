import {
  ALLOWED_IMAGE_TYPES,
  ITEM_TYPES,
  MAX_IMAGE_BYTES,
  SEVERITY,
  TICKET_STATUS,
  URGENCY,
} from "./constants.js";

const VALID_SEVERITIES = new Set(Object.values(SEVERITY));
const VALID_ITEM_TYPES = new Set(Object.values(ITEM_TYPES));
const VALID_URGENCIES = new Set(Object.values(URGENCY));
const VALID_TICKET_STATUSES = new Set(Object.values(TICKET_STATUS));

export function isValidCoordinate(lat, lng) {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

export function validatePresignPayload(body) {
  if (!body || typeof body !== "object") {
    return "Request body must be a JSON object.";
  }
  const { contentType, fileSize } = body;
  if (!ALLOWED_IMAGE_TYPES.includes(contentType)) {
    return `contentType must be one of: ${ALLOWED_IMAGE_TYPES.join(", ")}`;
  }
  if (
    typeof fileSize !== "number" ||
    !Number.isFinite(fileSize) ||
    fileSize <= 0 ||
    fileSize > MAX_IMAGE_BYTES
  ) {
    return `fileSize must be between 1 and ${MAX_IMAGE_BYTES} bytes (5 MB).`;
  }
  return null;
}

export function validateCreateTicketPayload(body) {
  if (!body || typeof body !== "object") {
    return "Request body must be a JSON object.";
  }
  if (!VALID_SEVERITIES.has(body.severity)) {
    return `severity must be one of: ${[...VALID_SEVERITIES].join(", ")}`;
  }
  if (!isValidCoordinate(body.lat, body.lng)) {
    return "lat and lng must be valid finite coordinates.";
  }
  if (typeof body.landmark !== "string" || body.landmark.trim().length < 2) {
    return "landmark must be a non-empty string.";
  }
  if (typeof body.needsVet !== "boolean") {
    return "needsVet must be a boolean.";
  }
  return null;
}

export function validateTicketStatusPayload(body) {
  if (!body || typeof body !== "object") {
    return "Request body must be a JSON object.";
  }
  if (!VALID_TICKET_STATUSES.has(body.status)) {
    return `status must be one of: ${[...VALID_TICKET_STATUSES].join(", ")}`;
  }
  return null;
}

export function validateStockUpdatePayload(body) {
  if (!body || typeof body !== "object") {
    return "Request body must be a JSON object.";
  }
  if (!VALID_ITEM_TYPES.has(body.itemType)) {
    return `itemType must be one of: ${[...VALID_ITEM_TYPES].join(", ")}`;
  }
  if (
    body.neededQty !== undefined &&
    (typeof body.neededQty !== "number" || body.neededQty < 0)
  ) {
    return "neededQty must be a non-negative number.";
  }
  if (
    body.availableQty !== undefined &&
    (typeof body.availableQty !== "number" || body.availableQty < 0)
  ) {
    return "availableQty must be a non-negative number.";
  }
  if (body.urgency !== undefined && !VALID_URGENCIES.has(body.urgency)) {
    return `urgency must be one of: ${[...VALID_URGENCIES].join(", ")}`;
  }
  return null;
}

export function validateAllocationPayload(body) {
  if (!body || typeof body !== "object") {
    return "Request body must be a JSON object.";
  }
  if (!VALID_ITEM_TYPES.has(body.itemType)) {
    return `itemType must be one of: ${[...VALID_ITEM_TYPES].join(", ")}`;
  }
  if (typeof body.quantity !== "number" || !Number.isFinite(body.quantity) || body.quantity <= 0) {
    return "quantity must be a positive number.";
  }
  if (!isValidCoordinate(body.lat, body.lng)) {
    return "lat and lng must be valid finite coordinates.";
  }
  return null;
}

/**
 * Validates veterinary license ID format (e.g., VET-CA-48291 or DVM-2026-1042).
 */
export function isValidVetLicenseId(licenseId) {
  if (typeof licenseId !== "string") return false;
  return /^[A-Z]{2,5}-[A-Z0-9]{2,6}-\d{3,8}$/.test(licenseId.trim().toUpperCase());
}

