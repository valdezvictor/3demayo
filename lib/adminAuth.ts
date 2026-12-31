// Admin session helpers (server only).
// The session cookie is a signed, expiring token. It cannot be forged without ADMIN_SESSION_SECRET.
// There is NO default password: if ADMIN_PASSWORD or ADMIN_SESSION_SECRET is missing, admin stays locked.
import { syncCookies } from "./syncCookies"
import { NextResponse } from "next/server"
import { createHmac, timingSafeEqual } from "crypto"

export const ADMIN_COOKIE = "dm_admin_session"
export const ADMIN_SESSION_SECONDS = 60 * 60 * 8 // 8 hours, then sign in again

function sessionSecret(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET
  return s && s.length >= 32 ? s : null
}

export function adminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD) && sessionSecret() !== null
}

function sign(payload: string, key: string): string {
  return createHmac("sha256", key).update(payload).digest("base64url")
}

export function createSessionToken(): string | null {
  const key = sessionSecret()
  if (!key) return null
  const exp = String(Math.floor(Date.now() / 1000) + ADMIN_SESSION_SECONDS)
  return `${exp}.${sign(exp, key)}`
}

export function verifySessionToken(token: string | undefined): boolean {
  const key = sessionSecret()
  if (!key || !token) return false
  const [exp, sig] = token.split(".")
  if (!exp || !sig || !/^\d+$/.test(exp)) return false
  if (Number(exp) < Date.now() / 1000) return false
  // Tokens issued under the old 7-day rule are refused too: no valid session may outlast the current limit.
  if (Number(exp) > Date.now() / 1000 + ADMIN_SESSION_SECONDS + 60) return false
  const expected = Buffer.from(sign(exp, key))
  const given = Buffer.from(sig)
  return given.length === expected.length && timingSafeEqual(given, expected)
}

export function passwordMatches(input: string): boolean {
  const pw = process.env.ADMIN_PASSWORD
  if (!pw || !input) return false
  // Hash both sides first so the comparison is constant-length and constant-time.
  const a = createHmac("sha256", "dm-admin").update(input).digest()
  const b = createHmac("sha256", "dm-admin").update(pw).digest()
  return timingSafeEqual(a, b)
}

export function isAdminAuthed(): boolean {
  return verifySessionToken(syncCookies().get(ADMIN_COOKIE)?.value)
}

/** Call at the top of every /api/admin handler. Returns a 401 response, or null when allowed. */
export function requireAdmin(): NextResponse | null {
  if (isAdminAuthed()) return null
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  )
}

/** JSON response that must never be cached (admin data, contacts). */
export function adminJson(data: unknown, init?: { status?: number }) {
  return NextResponse.json(data, {
    status: init?.status ?? 200,
    headers: { "Cache-Control": "no-store" },
  })
}
