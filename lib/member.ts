// Member session (server only): a signed, expiring cookie. No password, no email check yet: a member is whoever gave an email.
import { cookies } from "next/headers"
import { createHmac, timingSafeEqual } from "crypto"

export const MEMBER_COOKIE = "dm_member"
export const MEMBER_SECONDS = 60 * 60 * 24 * 180

function key(): string | null {
  const s = process.env.ADMIN_SESSION_SECRET
  return s && s.length >= 32 ? createHmac("sha256", s).update("member-cookie").digest("hex") : null // derived, so it can never double as an admin token
}
const sign = (p: string, k: string) => createHmac("sha256", k).update(p).digest("base64url")

export function createMemberToken(memberId: number): string | null {
  const k = key(); if (!k) return null
  const p = `${Math.floor(Date.now() / 1000) + MEMBER_SECONDS}.${memberId}`
  return `${p}.${sign(p, k)}`
}
export function verifyMemberToken(token: string | undefined): boolean {
  const k = key(); if (!k || !token) return false
  const parts = token.split("."); if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^\d+$/.test(parts[1])) return false
  if (Number(parts[0]) < Date.now() / 1000) return false
  const exp = Buffer.from(sign(`${parts[0]}.${parts[1]}`, k)), got = Buffer.from(parts[2])
  return got.length === exp.length && timingSafeEqual(got, exp)
}
export const isMember = () => verifyMemberToken(cookies().get(MEMBER_COOKIE)?.value)
