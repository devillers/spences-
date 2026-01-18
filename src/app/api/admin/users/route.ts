import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"

export const runtime = "nodejs"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  await dbConnect()
  const pendingUsers = await User.find({ status: "pending" })
    .select({ name: 1, email: 1, createdAt: 1, status: 1, role: 1 })
    .sort({ createdAt: -1 })
    .lean()

  const allUsers = await User.find()
    .select({ name: 1, email: 1, createdAt: 1, status: 1, role: 1 })
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json({ pendingUsers, allUsers })
}

