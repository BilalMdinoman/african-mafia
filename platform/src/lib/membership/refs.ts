import { createHash, randomBytes } from "node:crypto";

export function newReference(prefix: string) {
  const tail = randomBytes(4).toString("hex").toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${tail}`;
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function generateAccessToken() {
  return randomBytes(32).toString("base64url");
}