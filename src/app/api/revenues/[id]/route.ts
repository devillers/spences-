import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Revenue } from "@/lib/db/models/Revenue"
import { User } from "@/lib/db/models/User"
import { canEditOthersExpenses, getPermissionLevel, isApprovedOrAdmin } from "@/lib/auth/rbac"
import { UpdateRevenueSchema } from "@/lib/validators/revenue.schema"
import { computeVatParts } from "@/lib/utils/money"
import { computeBaseEUR, type SupportedCurrency } from "@/lib/utils/fx"

export const runtime = "nodejs"

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = UpdateRevenueSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  const revenue = await Revenue.findById(params.id)
  if (!revenue) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (session.user.role !== "admin") {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      revenue.projectId.toString()
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (!canEditOthersExpenses(level)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  if (parsed.data.date) {
    const d = new Date(parsed.data.date)
    if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Invalid date" }, { status: 400 })
    revenue.date = d
  }

  if (parsed.data.label !== undefined) revenue.label = parsed.data.label
  if (parsed.data.description !== undefined) revenue.description = parsed.data.description
  if (parsed.data.currency !== undefined) revenue.currency = parsed.data.currency
  if (parsed.data.paymentMethod !== undefined) revenue.paymentMethod = parsed.data.paymentMethod

  const vat = computeVatParts({
    amountHT: parsed.data.amountHT ?? revenue.amountHT,
    amountVAT: parsed.data.amountVAT ?? revenue.amountVAT,
    amountTTC: parsed.data.amountTTC ?? revenue.amountTTC,
    vatRate: parsed.data.vatRate ?? revenue.vatRate
  })

  if (parsed.data.amountHT !== undefined || revenue.amountHT != null) revenue.amountHT = vat.amountHT
  if (parsed.data.vatRate !== undefined || revenue.vatRate != null) revenue.vatRate = vat.vatRate
  if (parsed.data.amountVAT !== undefined || revenue.amountVAT != null) revenue.amountVAT = vat.amountVAT
  if (parsed.data.amountTTC !== undefined || revenue.amountTTC != null)
    revenue.amountTTC = vat.amountTTC ?? revenue.amountTTC

  const currency = (revenue.currency || "EUR").toUpperCase()
  if (currency !== "EUR" && currency !== "USD" && currency !== "GBP") {
    return NextResponse.json({ error: "Unsupported currency" }, { status: 400 })
  }
  try {
    const fx = await computeBaseEUR({ amount: revenue.amountTTC, currency: currency as SupportedCurrency, date: revenue.date })
    revenue.amountBaseEUR = fx.amountBaseEUR
    revenue.fxRate = fx.fxRate
    revenue.fxDate = fx.fxDate
  } catch {
    return NextResponse.json({ error: "FX unavailable" }, { status: 502 })
  }

  await revenue.save()
  return NextResponse.json({ revenue: revenue.toObject() })
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  await dbConnect()
  const revenue = await Revenue.findById(params.id).lean()
  if (!revenue) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (session.user.role !== "admin") {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      revenue.projectId.toString()
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (!canEditOthersExpenses(level)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  await Revenue.deleteOne({ _id: revenue._id })
  return NextResponse.json({ ok: true })
}
