import { NextResponse } from "next/server"
import { getServerSession, type Session } from "next-auth"
import mongoose from "mongoose"
import { authOptions } from "@/lib/auth/nextauth"
import { dbConnect } from "@/lib/db/mongoose"
import { Expense } from "@/lib/db/models/Expense"
import { Project } from "@/lib/db/models/Project"
import { Revenue } from "@/lib/db/models/Revenue"
import { User } from "@/lib/db/models/User"
import { sendEmail } from "@/lib/email/mailer"
import { ExportExpensesEmailSchema } from "@/lib/validators/export.schema"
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

function toObjectId(id: string) {
  if (!mongoose.isValidObjectId(id)) throw new Error("INVALID_OBJECT_ID")
  return new mongoose.Types.ObjectId(id)
}

function toValidDate(v: string) {
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) throw new Error("INVALID_DATE")
  return d
}

async function buildCsv({
  projectId,
  from,
  to,
  ids,
  includeRevenues
}: {
  projectId?: string | null
  from?: string | null
  to?: string | null
  ids?: string[]
  includeRevenues: boolean
}) {
  await dbConnect()

  const expenseQuery: Record<string, unknown> = {}
  if (projectId) expenseQuery.projectId = toObjectId(projectId)
  if (ids?.length) expenseQuery._id = { $in: ids.map((id) => toObjectId(id)) }
  if (from || to) {
    const date: Record<string, Date> = {}
    if (from) date.$gte = toValidDate(from)
    if (to) date.$lte = toValidDate(to)
    expenseQuery.date = date
  }

  const expenses = await Expense.find(expenseQuery).sort({ date: -1, createdAt: -1 }).lean()

  const revenueQuery: Record<string, unknown> = {}
  if (projectId) revenueQuery.projectId = toObjectId(projectId)
  if (from || to) {
    const date: Record<string, Date> = {}
    if (from) date.$gte = toValidDate(from)
    if (to) date.$lte = toValidDate(to)
    revenueQuery.date = date
  }
  const revenues = includeRevenues ? await Revenue.find(revenueQuery).sort({ date: -1, createdAt: -1 }).lean() : []

  const projectIds = Array.from(new Set([...expenses, ...revenues].map((e) => e.projectId.toString())))
  const userIds = Array.from(new Set([...expenses, ...revenues].map((e) => e.createdBy.toString())))

  const projects = await Project.find({ _id: { $in: projectIds } }).select({ name: 1 }).lean()
  const users = await User.find({ _id: { $in: userIds } }).select({ name: 1, email: 1 }).lean()

  const projectNameById = new Map(projects.map((p) => [p._id.toString(), p.name]))
  const userLabelById = new Map(users.map((u) => [u._id.toString(), u.name || u.email]))

  const headers = [
    ...(includeRevenues ? ["Type"] : []),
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

  const expensesRows = expenses.map((e) => {
    const vat = computeVatParts({
      amountHT: e.amountHT,
      amountVAT: e.amountVAT,
      amountTTC: e.amountTTC,
      vatRate: e.vatRate
    })
    const base = {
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
    const row = includeRevenues ? { Type: "Dépense", ...base } : base
    return { date: new Date(e.date), createdAt: new Date(e.createdAt), row }
  })

  const revenuesRows = revenues.map((r) => {
    const vat = computeVatParts({
      amountHT: r.amountHT,
      amountVAT: r.amountVAT,
      amountTTC: r.amountTTC,
      vatRate: r.vatRate
    })
    const base = {
      Date: new Date(r.date),
      Projet: projectNameById.get(r.projectId.toString()) || r.projectId.toString(),
      Catégorie: "",
      Fournisseur: r.label || "",
      "Description/Note": r.description || "",
      Devise: r.currency || "EUR",
      "Montant HT": vat.amountHT != null ? round2(vat.amountHT) : "",
      "Taux TVA (%)": vat.vatRate != null ? round2(vat.vatRate) : "",
      "Montant TVA": vat.amountVAT != null ? round2(vat.amountVAT) : "",
      "Montant TTC": vat.amountTTC != null ? round2(vat.amountTTC) : round2(r.amountTTC),
      "Moyen de paiement": r.paymentMethod || "",
      "Créé par": userLabelById.get(r.createdBy.toString()) || r.createdBy.toString(),
      "Créé le": new Date(r.createdAt)
    }
    const row = includeRevenues ? { Type: "Recette", ...base } : base
    return { date: new Date(r.date), createdAt: new Date(r.createdAt), row }
  })

  const rows = [...expensesRows, ...revenuesRows]
    .sort((a, b) => {
      const dateDelta = b.date.getTime() - a.date.getTime()
      if (dateDelta !== 0) return dateDelta
      return b.createdAt.getTime() - a.createdAt.getTime()
    })
    .map((x) => x.row)

  const csv = toCsv(rows, headers, ";")
  const filename = `${includeRevenues ? "transactions" : "expenses"}.csv`

  return { csv, filename }
}

function assertAdmin(session: Session | null) {
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (session.user.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  return null
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions)
  const authError = assertAdmin(session)
  if (authError) return authError

  const url = new URL(req.url)
  const projectId = url.searchParams.get("projectId")
  const from = url.searchParams.get("from")
  const to = url.searchParams.get("to")
  const ids = parseIds(url.searchParams.get("ids"))
  const includeRevenues = url.searchParams.get("includeRevenues") === "1"

  try {
    const { csv, filename } = await buildCsv({ projectId, from, to, ids, includeRevenues })
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`
      }
    })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : ""
    if (message === "INVALID_OBJECT_ID" || message === "INVALID_DATE") {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 })
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 })
  }
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  const authError = assertAdmin(session)
  if (authError) return authError

  const body = await req.json().catch(() => null)
  const parsed = ExportExpensesEmailSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  const { email, projectId, from, to, ids, includeRevenues } = parsed.data

  try {
    const { csv, filename } = await buildCsv({ projectId, from, to, ids, includeRevenues: includeRevenues === true })

    const subject = `Spences · Export CSV ${includeRevenues ? "(dépenses + recettes)" : "(dépenses)"}`
    const text = [
      "Bonjour,",
      "",
      "Vous trouverez en pièce jointe l'export CSV.",
      projectId ? `Projet: ${projectId}` : "Projet: Tous",
      from ? `Du: ${from}` : "",
      to ? `Au: ${to}` : "",
      includeRevenues ? "Inclut les recettes: Oui" : "Inclut les recettes: Non",
      "",
      "— Spences"
    ]
      .filter(Boolean)
      .join("\n")

    await sendEmail({
      to: email.toLowerCase().trim(),
      subject,
      text,
      attachments: [{ filename, content: Buffer.from(csv, "utf-8"), contentType: "text/csv; charset=utf-8" }]
    })

    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : ""
    if (message === "INVALID_OBJECT_ID" || message === "INVALID_DATE") {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 })
    }
    if (message === "MAIL_CONFIG_MISSING" || message === "MAIL_CONFIG_INVALID") {
      return NextResponse.json({ error: "Email not configured" }, { status: 500 })
    }
    return NextResponse.json({ error: "Email send failed" }, { status: 500 })
  }
}
