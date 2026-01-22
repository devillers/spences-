import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { isApprovedOrAdmin, canViewAllExpenses, getPermissionLevel } from "@/lib/auth/rbac"
import { dbConnect } from "@/lib/db/mongoose"
import { Expense } from "@/lib/db/models/Expense"
import { Revenue } from "@/lib/db/models/Revenue"
import { User } from "@/lib/db/models/User"
import { round2 } from "@/lib/utils/money"
import { MonthlyAnalyticsSchema } from "@/lib/validators/analytics.schema"

export const runtime = "nodejs"

type MonthTotals = { month: number; expenses: number; revenues: number }
type DateRangeMatch = { $gte: Date; $lt: Date }
type TotalsMatch = { projectId: mongoose.Types.ObjectId; date: DateRangeMatch; createdBy?: mongoose.Types.ObjectId }

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const url = new URL(req.url)
  const parsed = MonthlyAnalyticsSchema.safeParse({
    projectId: url.searchParams.get("projectId"),
    year: url.searchParams.get("year") ?? undefined
  })
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  const year = parsed.data.year ?? new Date().getFullYear()
  const start = new Date(Date.UTC(year, 0, 1, 0, 0, 0, 0))
  const endExclusive = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0, 0))
  const projectId = new mongoose.Types.ObjectId(parsed.data.projectId)

  await dbConnect()

  let createdByFilter: mongoose.Types.ObjectId | null = null
  if (session.user.role !== "admin") {
    const user = await User.findById(session.user.id).lean()
    const level = getPermissionLevel(
      (user?.projectPermissions ?? []).map((p) => ({ projectId: p.projectId.toString(), level: p.level })),
      parsed.data.projectId
    )
    if (!level) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    if (!canViewAllExpenses(level)) createdByFilter = new mongoose.Types.ObjectId(session.user.id)
  }

  const baseMatch: Omit<TotalsMatch, "createdBy"> = { projectId, date: { $gte: start, $lt: endExclusive } }
  const expenseMatch: TotalsMatch = createdByFilter ? { ...baseMatch, createdBy: createdByFilter } : baseMatch
  const revenueMatch: TotalsMatch = createdByFilter ? { ...baseMatch, createdBy: createdByFilter } : baseMatch

  const [expenseAgg, revenueAgg] = await Promise.all([
    Expense.aggregate<{ month: number; total: number }>([
      { $match: expenseMatch },
      {
        $group: {
          _id: { month: { $month: "$date" } },
          total: {
            $sum: {
              $ifNull: ["$amountBaseEUR", { $cond: [{ $eq: ["$currency", "EUR"] }, "$amountTTC", 0] }]
            }
          }
        }
      },
      { $project: { _id: 0, month: "$_id.month", total: 1 } }
    ]),
    Revenue.aggregate<{ month: number; total: number }>([
      { $match: revenueMatch },
      {
        $group: {
          _id: { month: { $month: "$date" } },
          total: {
            $sum: {
              $ifNull: ["$amountBaseEUR", { $cond: [{ $eq: ["$currency", "EUR"] }, "$amountTTC", 0] }]
            }
          }
        }
      },
      { $project: { _id: 0, month: "$_id.month", total: 1 } }
    ])
  ])

  const expensesByMonth = new Map(expenseAgg.map((x) => [x.month, x.total]))
  const revenuesByMonth = new Map(revenueAgg.map((x) => [x.month, x.total]))

  const months: MonthTotals[] = Array.from({ length: 12 }, (_, idx) => {
    const month = idx + 1
    return {
      month,
      expenses: round2(expensesByMonth.get(month) ?? 0),
      revenues: round2(revenuesByMonth.get(month) ?? 0)
    }
  })

  return NextResponse.json({ year, months })
}
