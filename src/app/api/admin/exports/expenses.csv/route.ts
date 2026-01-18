import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Expense } from "@/lib/db/models/Expense"
import { Project } from "@/lib/db/models/Project"
import { User } from "@/lib/db/models/User"
import { computeVatParts, round2 } from "@/lib/utils/money"
import { toCsv } from "@/lib/utils/csv"

export const runtime = "nodejs"

function parseIds(ids: string | null) {
  if (!ids) return []
  return ids
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const url = new URL(req.url)
  const projectId = url.searchParams.get("projectId")
  const from = url.searchParams.get("from")
  const to = url.searchParams.get("to")
  const ids = parseIds(url.searchParams.get("ids"))

  await dbConnect()

  const query: Record<string, any> = {}
  if (projectId) query.projectId = new mongoose.Types.ObjectId(projectId)
  if (ids.length) query._id = { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) }
  if (from || to) {
    query.date = {}
    if (from) query.date.$gte = new Date(from)
    if (to) query.date.$lte = new Date(to)
  }

  const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 }).lean()
  const projectIds = Array.from(new Set(expenses.map((e) => e.projectId.toString())))
  const userIds = Array.from(new Set(expenses.map((e) => e.createdBy.toString())))

  const projects = await Project.find({ _id: { $in: projectIds } }).select({ name: 1 }).lean()
  const users = await User.find({ _id: { $in: userIds } }).select({ name: 1, email: 1 }).lean()

  const projectNameById = new Map(projects.map((p) => [p._id.toString(), p.name]))
  const userLabelById = new Map(users.map((u) => [u._id.toString(), u.name || u.email]))

  const headers = [
    "Date",
    "Projet",
    "Catégorie",
    "Fournisseur",
    "Description/Note",
    "Devise",
    "Montant HT",
    "Taux TVA (%)",
    "Montant TVA",
    "Montant TTC",
    "Moyen de paiement",
    "Créé par",
    "Créé le"
  ]

  const rows = expenses.map((e) => {
    const vat = computeVatParts({
      amountHT: e.amountHT,
      amountVAT: e.amountVAT,
      amountTTC: e.amountTTC,
      vatRate: e.vatRate
    })
    return {
      Date: new Date(e.date),
      Projet: projectNameById.get(e.projectId.toString()) || e.projectId.toString(),
      Catégorie: e.category || "",
      Fournisseur: e.vendor || "",
      "Description/Note": e.description || "",
      Devise: e.currency || "EUR",
      "Montant HT": vat.amountHT != null ? round2(vat.amountHT) : "",
      "Taux TVA (%)": vat.vatRate != null ? round2(vat.vatRate) : "",
      "Montant TVA": vat.amountVAT != null ? round2(vat.amountVAT) : "",
      "Montant TTC": vat.amountTTC != null ? round2(vat.amountTTC) : round2(e.amountTTC),
      "Moyen de paiement": e.paymentMethod || "",
      "Créé par": userLabelById.get(e.createdBy.toString()) || e.createdBy.toString(),
      "Créé le": new Date(e.createdAt)
    }
  })

  const csv = toCsv(rows, headers, ";")

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="expenses.csv"`
    }
  })
}

