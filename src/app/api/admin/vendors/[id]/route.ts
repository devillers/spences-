import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Vendor } from "@/lib/db/models/Vendor"
import { UpdateVendorSchema } from "@/lib/validators/vendor.schema"
import { slugify } from "@/lib/utils/slug"

export const runtime = "nodejs"

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const body = await req.json().catch(() => null)
  const parsed = UpdateVendorSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()
  const vendor = await Vendor.findById(params.id)
  if (!vendor) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (parsed.data.name) {
    const name = parsed.data.name.trim()
    vendor.name = name
    const base = slugify(name) || `vendor-${Date.now()}`
    let slug = base
    const existing = await Vendor.findOne({ slug, _id: { $ne: vendor._id } }).lean()
    if (existing) slug = `${base}-${Math.random().toString(16).slice(2, 6)}`
    vendor.slug = slug
  }

  if (typeof parsed.data.isActive === "boolean") vendor.isActive = parsed.data.isActive

  await vendor.save()
  return NextResponse.json({ vendor: vendor.toObject() })
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  await dbConnect()
  const vendor = await Vendor.findById(params.id).lean()
  if (!vendor) return NextResponse.json({ error: "Not found" }, { status: 404 })

  await Vendor.deleteOne({ _id: vendor._id })
  return NextResponse.json({ ok: true })
}

