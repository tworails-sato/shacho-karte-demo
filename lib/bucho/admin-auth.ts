import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const BUCHO_ADMIN_COOKIE = "bucho_admin_session";
export const BUCHO_ADMIN_SESSION_SECONDS = 8 * 60 * 60;

function secret() {
  const password = process.env.BUCHO_ADMIN_PASSWORD;
  return password && password.length >= 16 ? password : null;
}

export function isBuchoAdminConfigured() {
  return Boolean(secret());
}

export function verifyBuchoAdminPassword(password: unknown) {
  const expected = secret();
  if (!expected || typeof password !== "string") return false;
  return timingSafeEqual(createHash("sha256").update(password).digest(),
    createHash("sha256").update(expected).digest());
}

export function createBuchoAdminSession() {
  const key = secret();
  if (!key) throw new Error("Bucho admin password is not configured.");
  const payload = `${Date.now() + BUCHO_ADMIN_SESSION_SECONDS * 1000}.${randomBytes(16).toString("hex")}`;
  return `${payload}.${createHmac("sha256", key).update(payload).digest("hex")}`;
}

export function hasBuchoAdminSession(request: NextRequest) {
  const key = secret();
  const value = request.cookies.get(BUCHO_ADMIN_COOKIE)?.value || "";
  if (!key || !/^\d{13}\.[a-f0-9]{32}\.[a-f0-9]{64}$/.test(value)) return false;
  const [expiry, nonce, signature] = value.split(".");
  const expiresAt = Number(expiry);
  if (expiresAt <= Date.now() || expiresAt > Date.now() + BUCHO_ADMIN_SESSION_SECONDS * 1000) return false;
  const expected = createHmac("sha256", key).update(`${expiry}.${nonce}`).digest();
  return timingSafeEqual(Buffer.from(signature, "hex"), expected);
}

export function isBuchoSameOrigin(request: NextRequest) {
  return request.headers.get("origin") === request.nextUrl.origin;
}
