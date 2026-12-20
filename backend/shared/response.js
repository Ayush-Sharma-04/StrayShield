const CORS_HEADERS = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Authorization",
  "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
};

export function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(payload),
  };
}

export function ok(payload) {
  return jsonResponse(200, payload);
}

export function created(payload) {
  return jsonResponse(201, payload);
}

export function badRequest(message) {
  return jsonResponse(400, { error: "BAD_REQUEST", message });
}

export function unauthorized(message = "Authentication required.") {
  return jsonResponse(401, { error: "UNAUTHORIZED", message });
}

export function forbidden(message = "Insufficient role permissions.") {
  return jsonResponse(403, { error: "FORBIDDEN", message });
}

export function notFound(message = "Resource not found.") {
  return jsonResponse(404, { error: "NOT_FOUND", message });
}

export function conflict(message = "Resource state conflict.") {
  return jsonResponse(409, { error: "CONFLICT", message });
}

export function mapDdbError(err) {
  if (
    err?.name === "ConditionalCheckFailedException" ||
    err?.name === "TransactionCanceledException"
  ) {
    return conflict("Concurrent modification or insufficient stock detected. Refresh and retry.");
  }
  console.error("Unhandled DynamoDB/Service Error:", err);
  return jsonResponse(500, {
    error: "INTERNAL_ERROR",
    message: "An unexpected error occurred.",
  });
}

/**
 * Extracts Cognito user ID and groups from API Gateway HTTP API v2 JWT authorizer claims.
 */
export function getAuthContext(event) {
  const claims = event?.requestContext?.authorizer?.jwt?.claims || {};
  const sub = claims.sub || null;
  const rawGroups = claims["cognito:groups"];
  let groups = [];
  if (Array.isArray(rawGroups)) {
    groups = rawGroups;
  } else if (typeof rawGroups === "string") {
    groups = rawGroups
      .replace(/^\[|\]$/g, "")
      .split(/[\s,]+/)
      .filter(Boolean);
  }
  return { userId: sub, groups };
}

export function hasAnyRole(auth, allowedRoles) {
  return auth.groups.some((g) => allowedRoles.includes(g));
}

