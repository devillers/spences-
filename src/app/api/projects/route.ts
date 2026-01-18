import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Project } from "@/lib/db/models/Project"
import { User } from "@/lib/db/models/User"
import { getPermissionLevel, isApprovedOrAdmin } from "@/lib/auth/rbac"
import { CreateProjectSchema } from "@/lib/validators/project.schema"
import { slugify } from "@/lib/utils/slug"

export const runtime = "nodejs"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  await dbConnect()
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  if (session.user.role === "admin") {
    const projects = await Project.find().sort({ createdAt: -1 }).lean()
    return NextResponse.json({ projects })
  }

  const user = await User.findById(session.user.id).lean()
  const projectIds = (user?.projectPermissions ?? []).map((p) => p.projectId.toString())
  const projects = await Project.find({ _id: { $in: projectIds } }).sort({ createdAt: -1 }).lean()
  return NextResponse.json({
    projects: projects.map((p) => ({
      ...p,
      permissionLevel: getPermissionLevel(
        (user?.projectPermissions ?? []).map((perm) => ({
          projectId: perm.projectId.toString(),
          level: perm.level
        })),
        p._id.toString()
      )
    }))
  })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = CreateProjectSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  const base = slugify(parsed.data.name)
  const candidate = base || `project-${Date.now()}`
  let slug = candidate

  const existing = await Project.findOne({ slug }).lean()
  if (existing) slug = `${candidate}-${Math.random().toString(16).slice(2, 6)}`

  const project = await Project.create({
    name: parsed.data.name.trim(),
    slug,
    createdBy: new mongoose.Types.ObjectId(session.user.id)
  })

  await User.updateOne(
    { _id: session.user.id },
    { $addToSet: { projectPermissions: { projectId: project._id, level: "editor" } } }
  )

  return NextResponse.json({ project })
}
