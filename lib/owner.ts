// Brand-owner session (server only): signed, expiring cookie holding the owner's email. What the owner may touch is read from brand_owners on every request.
import { syncCookies } from "./syncCookies"
import { createHmac, timingSafeEqual } from "crypto"

export const OWNER_COOKIE = "dm_owner"
export const OWNER_SECONDS = 60 * 60 * 24 * 30

function key(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET
  return s && s.length >= 32 ? createHmac("sha256", s).update("owner-cookie").digest("hex") : null
}
const sign = (p: string, k: string) => createHmac("sha256", k).update(p).digest("base64url")

export function createOwnerToken(email: string): string | null {
  const k = key(); if (!k) return null
  const p = `${Math.floor(Date.now() / 1000) + OWNER_SECONDS}.${Buffer.from(email).toString("base64url")}`
  return `${p}.${sign(p, k)}`
}
export function ownerEmailFromToken(token: string | undefined): string | null {
  const k = key(); if (!k || !token) return null
  const parts = token.split("."); if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^[A-Za-z0-9_-]+$/.test(parts[1])) return null
  if (Number(parts[0]) < Date.now() / 1000) return null
  const exp = Buffer.from(sign(`${parts[0]}.${parts[1]}`, k)), got = Buffer.from(parts[2])
  if (got.length !== exp.length || !timingSafeEqual(got, exp)) return null
  const email = Buffer.from(parts[1], "base64url").toString()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : null
}
export const currentOwnerEmail = () => ownerEmailFromToken(syncCookies().get(OWNER_COOKIE)?.value)
