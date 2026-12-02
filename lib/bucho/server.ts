import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

export function getBuchoServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Bucho Supabase server configuration is missing.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

export function isBuchoToken(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
}

export function hashBuchoToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
