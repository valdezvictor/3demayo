import { NextRequest, NextResponse } from "next/server"
import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  adminConfigured,
  createSessionToken,
  passwordMatches,
} from "@/lib/adminAuth"

// Simple in-memory brake on password guessing: 5 failures per 15 minutes per IP.
const failures = new Map<string, { count: number; first: number }>()
const WINDOW_MS = 15 * 60 * 1000
const MAX_FAILURES = 5

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown"
}

export async function POST(req: NextRequest) {
  if (!adminConfigured()) {
    return NextResponse.json({ error: "Admin is not configured on the server" }, { status: 503 })
  }
  const ip = clientIp(req)
  const now = Date.now()
  const rec = failures.get(ip)
  if (rec && now - rec.first < WINDOW_MS && rec.count >= MAX_FAILURES) {
    return NextResponse.json({ error: "Too many attempts. Try again later." }, { status: 429 })
  }

  let password = ""
  try {
    const body = await req.json()
    password = typeof body?.password === "string" ? body.password : ""
  } catch {
    /* fall through with empty password */
  }

  if (!passwordMatches(password)) {
    const fresh = !rec || now - rec.first >= WINDOW_MS
    failures.set(ip, { count: fresh ? 1 : rec!.count + 1, first: fresh ? now : rec!.first })
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  failures.delete(ip)
  const token = createSessionToken()
  if (!token) return NextResponse.json({ error: "Admin is not configured on the server" }, { status: 503 })
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: ADMIN_SESSION_SECONDS,
    path: "/",
  })
  return res
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(ADMIN_COOKIE, "", { maxAge: 0, path: "/" })
  return res
}
