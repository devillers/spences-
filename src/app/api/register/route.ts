import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"
import { dbConnect } from "@/lib/db/mongoose"
import { User } from "@/lib/db/models/User"
import { RegisterSchema } from "@/lib/validators/register.schema"

export const runtime = "nodejs"

export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const parsed = RegisterSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid input" }, { status: 400 })
  }

  await dbConnect()
  const email = parsed.data.email.toLowerCase().trim()
  const existing = await User.findOne({ email }).lean()
  if (existing) return NextResponse.json({ error: "Email already exists" }, { status: 409 })

  const passwordHash = await bcrypt.hash(parsed.data.password, 10)

  const userCount = await User.countDocuments()
  const isBootstrap = userCount === 0

  const now = new Date()
  await User.create({
    name: parsed.data.name?.trim() || undefined,
    email,
    passwordHash,
    role: isBootstrap ? "admin" : "user",
    status: isBootstrap ? "approved" : "pending",
    isActive: true,
    projectPermissions: [],
    approvedAt: isBootstrap ? now : undefined,
    approvedBy: undefined
  })

  return NextResponse.json({ ok: true, bootstrapAdmin: isBootstrap })
}

