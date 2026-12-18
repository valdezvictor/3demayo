import { NextResponse } from "next/server"
import { MEMBER_COOKIE } from "@/lib/member"

export const dynamic = "force-dynamic"

// Joining now happens by emailed link (POST /api/auth/request). This route only signs out of this browser.
export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(MEMBER_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 })
  return res
}
