import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Expense } from "@/lib/db/models/Expense"
import { User } from "@/lib/db/models/User"
import { canEditOthersExpenses, getPermissionLevel, isApprovedOrAdmin } from "@/lib/auth/rbac"
import { UpdateExpenseSchema } from "@/lib/validators/expense.schema"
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
  const parsed = UpdateExpenseSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  const expense = await Expense.findById(params.id)
  if (!expense) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (session.user.role !== "admin") {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      expense.projectId.toString()
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (!canEditOthersExpenses(level)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  if (parsed.data.date) {
    const d = new Date(parsed.data.date)
    if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Invalid date" }, { status: 400 })
    expense.date = d
  }

  if (parsed.data.category !== undefined) expense.category = parsed.data.category
  if (parsed.data.vendor !== undefined) expense.vendor = parsed.data.vendor
  if (parsed.data.description !== undefined) expense.description = parsed.data.description
  if (parsed.data.currency !== undefined) expense.currency = parsed.data.currency
  if (parsed.data.paymentMethod !== undefined) expense.paymentMethod = parsed.data.paymentMethod
  if (parsed.data.receiptId !== undefined)
    expense.receiptId = parsed.data.receiptId ? new mongoose.Types.ObjectId(parsed.data.receiptId) : undefined

  const vat = computeVatParts({
    amountHT: parsed.data.amountHT ?? expense.amountHT,
    amountVAT: parsed.data.amountVAT ?? expense.amountVAT,
    amountTTC: parsed.data.amountTTC ?? expense.amountTTC,
    vatRate: parsed.data.vatRate ?? expense.vatRate
  })

  if (parsed.data.amountHT !== undefined || expense.amountHT != null) expense.amountHT = vat.amountHT
  if (parsed.data.vatRate !== undefined || expense.vatRate != null) expense.vatRate = vat.vatRate
  if (parsed.data.amountVAT !== undefined || expense.amountVAT != null) expense.amountVAT = vat.amountVAT
  if (parsed.data.amountTTC !== undefined || expense.amountTTC != null)
    expense.amountTTC = vat.amountTTC ?? expense.amountTTC

  const currency = (expense.currency || "EUR").toUpperCase()
  if (currency !== "EUR" && currency !== "USD" && currency !== "GBP") {
    return NextResponse.json({ error: "Unsupported currency" }, { status: 400 })
  }
  try {
    const fx = await computeBaseEUR({ amount: expense.amountTTC, currency: currency as SupportedCurrency, date: expense.date })
    expense.amountBaseEUR = fx.amountBaseEUR
    expense.fxRate = fx.fxRate
    expense.fxDate = fx.fxDate
  } catch {
    return NextResponse.json({ error: "FX unavailable" }, { status: 502 })
  }

  await expense.save()
  return NextResponse.json({ expense: expense.toObject() })
}

export async function DELETE(_: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  await dbConnect()
  const expense = await Expense.findById(params.id).lean()
  if (!expense) return NextResponse.json({ error: "Not found" }, { status: 404 })

  if (session.user.role !== "admin") {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      expense.projectId.toString()
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (!canEditOthersExpenses(level)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  await Expense.deleteOne({ _id: expense._id })
  return NextResponse.json({ ok: true })
}
