import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import { UserApprovalSchema } from "@/lib/validators/user-approval.schema"

export const runtime = "nodejs"

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json().catch(() => null)
  const parsed = UserApprovalSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  const update: Record<string, any> = { status: parsed.data.status }
  if (parsed.data.status === "approved") {
    update.approvedAt = new Date()
    update.approvedBy = new mongoose.Types.ObjectId(session.user.id)
  } else {
    update.approvedAt = undefined
    update.approvedBy = undefined
  }

  const res = await User.updateOne({ _id: params.id }, update)
  if (res.matchedCount === 0) return NextResponse.json({ error: "Not found" }, { status: 404 })

  return NextResponse.json({ ok: true })
}
