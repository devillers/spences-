import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import path from "path"
import fs from "fs/promises"
import { AzureKeyCredential, DocumentAnalysisClient } from "@azure/ai-form-recognizer"
import { authOptions } from "@/lib/auth/nextauth"
import { isApprovedOrAdmin } from "@/lib/auth/rbac"
import { dbConnect } from "@/lib/db/mongoose"
import { Receipt } from "@/lib/db/models/Receipt"
import { AnalyzeReceiptSchema } from "@/lib/validators/receipt.schema"

export const runtime = "nodejs"

function mustEnv(name: string) {
  const v = process.env[name]
  if (!v) throw new Error(`Missing ${name}`)
  return v
}

function toAbsPublicPath(fileUrl: string) {
  if (!fileUrl.startsWith("/")) return null
  return path.join(process.cwd(), "public", fileUrl)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = AnalyzeReceiptSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  await dbConnect()
  const receipt = await Receipt.findById(parsed.data.receiptId)
  if (!receipt) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const isOwner = receipt.createdBy.toString() === session.user.id
  if (session.user.role !== "admin" && !isOwner) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  const abs = toAbsPublicPath(receipt.fileUrl)
  if (!abs) return NextResponse.json({ error: "Unsupported fileUrl" }, { status: 400 })
  const bytes = await fs.readFile(abs)

  const endpoint = mustEnv("AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT")
  const key = mustEnv("AZURE_DOCUMENT_INTELLIGENCE_KEY")
  const modelId = process.env.AZURE_DOCUMENT_INTELLIGENCE_MODEL_ID || "prebuilt-receipt"

  const client = new DocumentAnalysisClient(endpoint, new AzureKeyCredential(key))
  const poller = await client.beginAnalyzeDocument(modelId, bytes)
  const result = await poller.pollUntilDone()

  const doc = result.documents?.[0]
  const fields = doc?.fields ?? {}

  const merchantName = fields["MerchantName"]?.content
  const totalField = fields["Total"]
  const subtotalField = fields["Subtotal"]
  const taxField = fields["TotalTax"]

  const currency =
    (totalField?.kind === "currency" ? totalField.value?.currencyCode : undefined) ??
    (subtotalField?.kind === "currency" ? subtotalField.value?.currencyCode : undefined)

  const total = totalField?.kind === "currency" ? totalField.value?.amount : undefined
  const subtotal = subtotalField?.kind === "currency" ? subtotalField.value?.amount : undefined
  const tax = taxField?.kind === "currency" ? taxField.value?.amount : undefined

  const transactionDateStr = fields["TransactionDate"]?.content
  const transactionDate = transactionDateStr ? new Date(transactionDateStr) : undefined

  receipt.ocrModelId = modelId
  receipt.analyzedAt = new Date()
  receipt.extracted = {
    merchantName: merchantName || undefined,
    transactionDate: transactionDate && !Number.isNaN(transactionDate.getTime()) ? transactionDate : undefined,
    subtotal: typeof subtotal === "number" ? subtotal : undefined,
    tax: typeof tax === "number" ? tax : undefined,
    total: typeof total === "number" ? total : undefined,
    currency: currency || undefined
  }
  receipt.raw = result as unknown
  await receipt.save()

  return NextResponse.json({ ok: true, receipt: receipt.toObject() })
}
