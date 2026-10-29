export type JwtPayload = {
  sub?: string;
  exp?: number;
  is_activated?: number;
};

export function decodeJwtPayload(token: string): JwtPayload | null {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  try {
    const json = Buffer.from(parts[1], "base64url").toString("utf8");
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

export function isTokenNotExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return false;
  }
  return payload.exp * 1000 > Date.now();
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
