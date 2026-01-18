import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import path from "path"
import fs from "fs/promises"
import { authOptions } from "@/lib/auth/nextauth"
import { isApprovedOrAdmin } from "@/lib/auth/rbac"
import { dbConnect } from "@/lib/db/mongoose"
import { Receipt } from "@/lib/db/models/Receipt"
import { sha256Hex } from "@/lib/utils/sha256"

export const runtime = "nodejs"

function getUploadsDir() {
  const dir = process.env.UPLOADS_DIR || "public/uploads"
  return path.isAbsolute(dir) ? dir : path.join(process.cwd(), dir)
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  const form = await req.formData().catch(() => null)
  if (!form) return NextResponse.json({ error: "Invalid form" }, { status: 400 })

  const file = form.get("file")
  if (!(file instanceof File)) return NextResponse.json({ error: "Missing file" }, { status: 400 })

  const buf = Buffer.from(await file.arrayBuffer())
  const ext = path.extname(file.name || "").toLowerCase() || ".jpg"
  const base = sha256Hex(buf).slice(0, 20)
  const filename = `${base}-${Date.now()}${ext}`

  const uploadsDir = getUploadsDir()
  await fs.mkdir(uploadsDir, { recursive: true })
  const abs = path.join(uploadsDir, filename)
  await fs.writeFile(abs, buf)

  const fileUrl = uploadsDir.includes(path.join(process.cwd(), "public"))
    ? abs.replace(path.join(process.cwd(), "public"), "").replace(/\\/g, "/")
    : `/uploads/${filename}`

  await dbConnect()
  const receipt = await Receipt.create({
    createdBy: session.user.id,
    fileUrl,
    originalFileName: file.name || filename,
    mimeType: file.type || "application/octet-stream",
    size: buf.length
  })

  return NextResponse.json({ receiptId: receipt._id.toString(), fileUrl })
}
