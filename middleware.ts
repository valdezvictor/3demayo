import { NextRequest, NextResponse } from "next/server"

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const localeAdminMatch = pathname.match(/^\/(en|es)(\/admin.*)$/)
  if (localeAdminMatch) {
    const stripped = localeAdminMatch[2]
    return NextResponse.redirect(new URL(stripped, request.url))
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/:locale(en|es)/admin/:path*"],
}
