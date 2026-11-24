export type JwtPayload = {
  sub?: string;
  exp?: number;
  is_activated?: number;
};

// Only reads the payload, the signature is not checked. The backend verifies the token on every request.
export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  try {
    // A JWT is encoded as base64url without padding, atob expects regular base64.
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    return JSON.parse(atob(padded)) as JwtPayload;
  } catch {
    return null;
  }
}

const EXPIRY_MARGIN_MS = 2 * 60 * 1000;

// True when the token is already expired or expires within the next 2 minutes.
// A token that cannot be decoded or has no "exp" is treated as expired.
export function isTokenExpiredOrExpiringSoon(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return true;
  }
  return payload.exp * 1000 - Date.now() <= EXPIRY_MARGIN_MS;
}

// The backend puts is_activated = 1 into the access token once the account was activated with the link from the email.
// Every endpoint except sendActivationMail answers 403 for a token without it.
export function isAccountActivated(token: string): boolean {
  const payload = decodeJwtPayload(token);
  return payload !== null && payload.is_activated === 1;
}
