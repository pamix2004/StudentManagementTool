/**
 * Claims the frontend reads from the JWT. The token is only decoded, NOT
 * verified - the signature is checked by the API Gateway on every request.
 * Use this for display purposes only (e.g. the navbar), never for access control.
 */
export type JwtPayload = {
  sub?: string;
  exp?: number; // expiration time in seconds since epoch
  is_activated?: number;
};

/** Decodes the payload part of a JWT. Returns null if the token is malformed. */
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

/** True if the token can be decoded and its exp claim is in the future. */
export function isTokenNotExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload.exp !== "number") {
    return false;
  }
  return payload.exp * 1000 > Date.now();
}
