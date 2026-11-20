import "server-only";
import { createHash } from "node:crypto";

export const OPERATOR_LINK_LIFETIME_MS = 30 * 60 * 1000;

export function operatorLinkHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export function isOperatorLinkToken(token: unknown): token is string {
  return typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token);
}
