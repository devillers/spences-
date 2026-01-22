import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Category } from "@/lib/db/models/Category"
import { isApprovedOrAdmin } from "@/lib/auth/rbac"

export const runtime = "nodejs"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  await dbConnect()
  const categories = await Category.find({ isActive: true }).sort({ name: 1 }).select({ name: 1 }).lean()
  return NextResponse.json({ categories })
}

