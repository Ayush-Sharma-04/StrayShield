import { ROLES } from "../shared/constants.js";
import { isValidVetLicenseId } from "../shared/validate.js";

/**
 * Cognito Pre-Sign-Up trigger:
 * Validates vetLicenseId format when a user registers for the VET role.
 */
export async function handler(event) {
  const attrs = event?.request?.userAttributes || {};
  const requestedRole = (attrs["custom:role"] || ROLES.CITIZEN).toUpperCase();

  if (requestedRole === ROLES.VET) {
    const licenseId = attrs["custom:vetLicenseId"];
    if (!isValidVetLicenseId(licenseId)) {
      throw new Error(
        "Invalid vetLicenseId format. Expected format like VET-CA-48291."
      );
    }
  }

  return event;
}

