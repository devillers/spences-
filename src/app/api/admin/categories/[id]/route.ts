import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Category } from "@/lib/db/models/Category"
import { UpdateCategorySchema } from "@/lib/validators/category.schema"
import { slugify } from "@/lib/utils/slug"

export const runtime = "nodejs"

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json().catch(() => null)
  const parsed = UpdateCategorySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()
  const category = await Category.findById(params.id)
  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (parsed.data.name) {
    const name = parsed.data.name.trim()
    category.name = name
    const base = slugify(name) || `category-${Date.now()}`
    let slug = base
    const existing = await Category.findOne({ slug, _id: { $ne: category._id } }).lean()
    if (existing) slug = `${base}-${Math.random().toString(16).slice(2, 6)}`
    category.slug = slug
  }

  if (typeof parsed.data.isActive === "boolean") category.isActive = parsed.data.isActive

  await category.save()
  return NextResponse.json({ category: category.toObject() })
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  await dbConnect()
  const category = await Category.findById(params.id).lean()
  if (!category) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await Category.deleteOne({ _id: category._id })
  return NextResponse.json({ ok: true })
}

