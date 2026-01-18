import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Expense } from "@/lib/db/models/Expense"
import { User } from "@/lib/db/models/User"
import { canViewAllExpenses, getPermissionLevel, isApprovedOrAdmin } from "@/lib/auth/rbac"
import { ExpenseSchema } from "@/lib/validators/expense.schema"
import { computeVatParts } from "@/lib/utils/money"

export const runtime = "nodejs"

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const url = new URL(req.url)
  const projectId = url.searchParams.get("projectId") ?? undefined
  const from = url.searchParams.get("from") ?? undefined
  const to = url.searchParams.get("to") ?? undefined

  if (!projectId && session.user.role !== "admin") {
    return NextResponse.json({ error: "projectId is required" }, { status: 400 })
  }

  await dbConnect()

  const query: Record<string, any> = {}
  if (projectId) query.projectId = new mongoose.Types.ObjectId(projectId)
  if (from || to) {
    query.date = {}
    if (from) query.date.$gte = new Date(from)
    if (to) query.date.$lte = new Date(to)
  }

  if (session.user.role !== "admin" && projectId) {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      projectId
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (!canViewAllExpenses(level)) query.createdBy = new mongoose.Types.ObjectId(session.user.id)
  }

  const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 }).lean()
  return NextResponse.json({ expenses })
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = ExpenseSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()

  if (session.user.role !== "admin") {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      parsed.data.projectId
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const date = new Date(parsed.data.date)
  if (Number.isNaN(date.getTime())) return NextResponse.json({ error: "Invalid date" }, { status: 400 })

  const vat = computeVatParts({
    amountHT: parsed.data.amountHT,
    amountVAT: parsed.data.amountVAT,
    amountTTC: parsed.data.amountTTC,
    vatRate: parsed.data.vatRate
  })

  const expense = await Expense.create({
    projectId: new mongoose.Types.ObjectId(parsed.data.projectId),
    createdBy: new mongoose.Types.ObjectId(session.user.id),
    date,
    category: parsed.data.category,
    vendor: parsed.data.vendor,
    description: parsed.data.description,
    currency: parsed.data.currency ?? "EUR",
    amountHT: vat.amountHT,
    vatRate: vat.vatRate,
    amountVAT: vat.amountVAT,
    amountTTC: vat.amountTTC ?? parsed.data.amountTTC,
    paymentMethod: parsed.data.paymentMethod,
    receiptId: parsed.data.receiptId ? new mongoose.Types.ObjectId(parsed.data.receiptId) : undefined
  })

  return NextResponse.json({ expense })
}
