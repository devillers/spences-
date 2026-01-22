import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Category } from "@/lib/db/models/Category"
import { CreateCategorySchema } from "@/lib/validators/category.schema"
import { slugify } from "@/lib/utils/slug"

export const runtime = "nodejs"

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  await dbConnect()
  const categories = await Category.find().sort({ name: 1 }).lean()
  return NextResponse.json({ categories })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json().catch(() => null)
  const parsed = CreateCategorySchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  const name = parsed.data.name.trim()
  const base = slugify(name) || `category-${Date.now()}`
  let slug = base

  const existing = await Category.findOne({ slug }).lean()
  if (existing) slug = `${base}-${Math.random().toString(16).slice(2, 6)}`

  const category = await Category.create({ name, slug, isActive: true })
  return NextResponse.json({ category })
}

