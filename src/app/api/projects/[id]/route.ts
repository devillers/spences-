import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Project } from "@/lib/db/models/Project"
import { Expense } from "@/lib/db/models/Expense"
import { Revenue } from "@/lib/db/models/Revenue"
import { User } from "@/lib/db/models/User"
import { getPermissionLevel, isApprovedOrAdmin } from "@/lib/auth/rbac"
import { UpdateProjectSchema } from "@/lib/validators/project.schema"
import { slugify } from "@/lib/utils/slug"

export const runtime = "nodejs"

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 })

  const body = await req.json().catch(() => null)
  const parsed = UpdateProjectSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  const project = await Project.findById(params.id)
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (session.user.role !== "admin") {
    const isCreator = project.createdBy.toString() === session.user.id
    if (!isCreator) {
      const user = await User.findById(session.user.id).lean()
      const level = getPermissionLevel(
        (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
        project._id.toString()
      )
      if (level !== "editor") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
  }

  project.name = parsed.data.name.trim()

  const base = slugify(project.name)
  const candidate = base || `project-${Date.now()}`
  let slug = candidate

  const existing = await Project.findOne({ slug, _id: { $ne: project._id } }).lean()
  if (existing) slug = `${candidate}-${Math.random().toString(16).slice(2, 6)}`
  project.slug = slug

  await project.save()
  return NextResponse.json({ project: project.toObject() })
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  if (!mongoose.isValidObjectId(params.id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 })

  await dbConnect()

  const project = await Project.findById(params.id).lean()
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (session.user.role !== "admin") {
    const isCreator = project.createdBy.toString() === session.user.id
    if (!isCreator) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const [expensesCount, revenuesCount] = await Promise.all([
    Expense.countDocuments({ projectId: project._id }),
    Revenue.countDocuments({ projectId: project._id })
  ])
  if (expensesCount > 0 || revenuesCount > 0) {
    return NextResponse.json({ error: "Project not empty", code: "PROJECT_NOT_EMPTY" }, { status: 409 })
  }

  await Project.deleteOne({ _id: project._id })
  await User.updateMany(
    { "projectPermissions.projectId": project._id },
    { $pull: { projectPermissions: { projectId: project._id } } }
  )
  return NextResponse.json({ ok: true })
}

