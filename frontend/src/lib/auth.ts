import type { AuthSession, RoleGroup } from "./types";

const SESSION_KEY = "strayshield-session";

export function getSession(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthSession;
  } catch {
    return null;
  }
}

export function setSession(session: AuthSession): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // ignore storage errors
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function signInDemo(
  email: string,
  role: RoleGroup,
  vetLicenseId?: string
): AuthSession {
  const session: AuthSession = {
    userId: `usr-${role.toLowerCase()}-01`,
    email,
    role,
    vetLicenseId,
    token: `demo-jwt.${btoa(JSON.stringify({ sub: `usr-${role.toLowerCase()}-01`, groups: [role] }))}.sig`,
  };
  setSession(session);
  return session;
}

export function isValidVetLicenseId(licenseId: string): boolean {
  return /^[A-Z]{2,5}-[A-Z0-9]{2,6}-\d{3,8}$/.test(
    licenseId.trim().toUpperCase()
  );
}

