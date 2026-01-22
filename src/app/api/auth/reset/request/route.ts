import { NextResponse } from "next/server"
import { randomBytes } from "crypto"
import { dbConnect } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import { PasswordResetRequestSchema } from "@/lib/validators/password-reset.schema"
import { sha256Hex } from "@/lib/utils/sha256"
import { sendEmail } from "@/lib/email/mailer"

export const runtime = "nodejs"

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000
const RESET_THROTTLE_MS = 2 * 60 * 1000

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const parsed = PasswordResetRequestSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 })

  const email = parsed.data.email.toLowerCase().trim()

  await dbConnect()
  const user = await User.findOne({ email }).select({ _id: 1, email: 1, isActive: 1, passwordReset: 1 }).lean()
  if (!user || !user.isActive) {
    return NextResponse.json({ ok: true })
  }

  const now = new Date()
  const requestedAt =
    user.passwordReset && user.passwordReset.requestedAt instanceof Date ? user.passwordReset.requestedAt : null
  if (requestedAt && now.getTime() - requestedAt.getTime() < RESET_THROTTLE_MS) {
    return NextResponse.json({ ok: true })
  }

  const token = randomBytes(32).toString("hex")
  const tokenHash = sha256Hex(token)
  const expiresAt = new Date(now.getTime() + RESET_TOKEN_TTL_MS)

  await User.updateOne(
    { _id: user._id },
    { $set: { passwordReset: { tokenHash, expiresAt, requestedAt: now } } }
  )

  const origin = new URL(req.url).origin
  const resetUrl = `${origin}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(email)}`

  const subject = "Spences · Réinitialisation du mot de passe"
  const text = `Bonjour,\n\nPour réinitialiser votre mot de passe, ouvrez ce lien :\n${resetUrl}\n\nCe lien expire dans 60 minutes.\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\n— Spences`

  try {
    await sendEmail({ to: email, subject, text })
    return NextResponse.json({ ok: true })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : ""
    if (process.env.NODE_ENV !== "production") {
      return NextResponse.json({
        ok: true,
        devResetUrl: resetUrl,
        warning: message === "MAIL_CONFIG_MISSING" || message === "MAIL_CONFIG_INVALID" ? "Email not configured" : "Email send failed"
      })
    }
    return NextResponse.json({ error: "Email not configured" }, { status: 500 })
  }
}

