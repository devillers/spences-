import { NextResponse } from "next/server"
import { getToken } from "next-auth/jwt"
import type { NextRequest } from "next/server"
import type { JWT } from "next-auth/jwt"

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  const token = (await getToken({ req, secret: process.env.NEXTAUTH_SECRET })) as JWT | null

  const isApiAdmin = pathname.startsWith("/api/admin/")
  const isAdminArea = pathname.startsWith("/admin")
  const isAppArea = pathname.startsWith("/dashboard") || pathname.startsWith("/depenses") || pathname.startsWith("/recettes")

  if (!token) {
    if (isApiAdmin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    if (isAdminArea || isAppArea) {
      const url = req.nextUrl.clone()
      url.pathname = "/login"
      return NextResponse.redirect(url)
    }
    return NextResponse.next()
  }

  const role = token.role
  if (isApiAdmin && role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  if (isAdminArea && role !== "admin") {
    const url = req.nextUrl.clone()
    url.pathname = "/dashboard"
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/dashboard/:path*", "/depenses/:path*", "/recettes/:path*", "/admin/:path*", "/api/admin/:path*"]
}
