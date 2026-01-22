import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Project } from "@/lib/db/models/Project"
import { User } from "@/lib/db/models/User"
import { SetPermissionSchema } from "@/lib/validators/permissions.schema"

export const runtime = "nodejs"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  await dbConnect()
  await User.updateMany(
    { "projectPermissions.level": "viewer_plus" },
    { $set: { "projectPermissions.$[p].level": "viewer" } },
    { arrayFilters: [{ "p.level": "viewer_plus" }] }
  )
  const projects = await Project.find().select({ name: 1, slug: 1 }).sort({ createdAt: -1 }).lean()
  const users = await User.find()
    .select({ name: 1, email: 1, status: 1, role: 1, projectPermissions: 1 })
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json({ projects, users })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json().catch(() => null)
  const parsed = SetPermissionSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  if (parsed.data.level === "none") {
    await User.updateOne(
      { _id: parsed.data.userId },
      { $pull: { projectPermissions: { projectId: new mongoose.Types.ObjectId(parsed.data.projectId) } } }
    )
    return NextResponse.json({ ok: true })
  }

  const user = await User.findById(parsed.data.userId)
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 })

  for (const p of user.projectPermissions) {
    if (String(p.level) === "viewer_plus") p.level = "viewer"
  }

  const pid = new mongoose.Types.ObjectId(parsed.data.projectId)
  const idx = user.projectPermissions.findIndex((p) => p.projectId.toString() === parsed.data.projectId)
  if (idx >= 0) user.projectPermissions[idx].level = parsed.data.level
  else user.projectPermissions.push({ projectId: pid, level: parsed.data.level })

  await user.save()
  return NextResponse.json({ ok: true })
}
