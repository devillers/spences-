import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { timingSafeEqual } from "crypto"
import { dbConnect } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import { PasswordResetConfirmSchema } from "@/lib/validators/password-reset.schema"
import { sha256Hex } from "@/lib/utils/sha256"

export const runtime = "nodejs"

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  return timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const parsed = PasswordResetConfirmSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  const email = parsed.data.email.toLowerCase().trim()
  const tokenHash = sha256Hex(parsed.data.token.trim())

  await dbConnect()
  const user = await User.findOne({ email })
    .select({ _id: 1, passwordHash: 1, isActive: 1, passwordReset: 1 })
    .lean()

  const reset = user?.passwordReset as { tokenHash?: string; expiresAt?: Date } | undefined
  if (!user || !user.isActive || !reset?.tokenHash || !reset.expiresAt) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 })
  }

  if (!(reset.expiresAt instanceof Date) || Number.isNaN(reset.expiresAt.getTime()) || reset.expiresAt.getTime() < Date.now()) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 })
  }

  if (!safeEqual(reset.tokenHash, tokenHash)) {
    return NextResponse.json({ error: "Invalid token" }, { status: 400 })
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10)

  await User.updateOne(
    { _id: user._id },
    { $set: { passwordHash }, $unset: { passwordReset: "" } }
  )

  return NextResponse.json({ ok: true })
}

