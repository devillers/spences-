import nodemailer, { type SendMailOptions, type Transporter } from "nodemailer"

type MailConfig = {
  host: string
  port: number
  secure: boolean
  user?: string
  pass?: string
  from: string
}

function parseBooleanEnv(v: string | undefined) {
  if (!v) return false
  const s = v.trim().toLowerCase()
  return s === "1" || s === "true" || s === "yes"
}

function getMailConfig(): MailConfig {
  const host = process.env.MAIL_HOST?.trim()
  const port = Number(process.env.MAIL_PORT ?? "587")
  const secure = parseBooleanEnv(process.env.MAIL_SECURE)
  const user = process.env.MAIL_USER?.trim()
  const pass = process.env.MAIL_PASS
  const from = (process.env.MAIL_FROM?.trim() || user) ?? ""

  if (!host) throw new Error("MAIL_CONFIG_MISSING")
  if (!Number.isFinite(port) || port <= 0) throw new Error("MAIL_CONFIG_INVALID")
  if (!from) throw new Error("MAIL_CONFIG_MISSING")
  if ((user && !pass) || (!user && pass)) throw new Error("MAIL_CONFIG_INVALID")

  return { host, port, secure, user, pass, from }
}

let cachedTransporter: Transporter | null = null

function getTransporter() {
  if (cachedTransporter) return cachedTransporter
  const cfg = getMailConfig()
  cachedTransporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: cfg.user && cfg.pass ? { user: cfg.user, pass: cfg.pass } : undefined
  })
  return cachedTransporter
}

export async function sendEmail({
  to,
  subject,
  text,
  html,
  attachments
}: {
  to: string
  subject: string
  text: string
  html?: string
  attachments?: SendMailOptions["attachments"]
}) {
  const cfg = getMailConfig()
  const transporter = getTransporter()

  await transporter.sendMail({
    from: cfg.from,
    to,
    subject,
    text,
    html,
    attachments
  })
}
