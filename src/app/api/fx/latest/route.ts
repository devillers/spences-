import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth/nextauth"
import { isApprovedOrAdmin } from "@/lib/auth/rbac"

export const runtime = "nodejs"

type FxRates = { USD: number; GBP: number; date: string }

let cache: { fetchedAt: number; value: FxRates } | null = null
const CACHE_TTL_MS = 12 * 60 * 60 * 1000

async function getFxRates(): Promise<FxRates> {
  const now = Date.now()
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) return cache.value

  const res = await fetch("https://api.frankfurter.app/latest?from=EUR&to=USD,GBP", { cache: "no-store" })
  if (!res.ok) throw new Error("FX_PROVIDER_ERROR")
  const json = (await res.json()) as { date?: unknown; rates?: Record<string, unknown> }

  const usd = Number(json.rates?.USD)
  const gbp = Number(json.rates?.GBP)
  if (!Number.isFinite(usd) || !Number.isFinite(gbp)) throw new Error("FX_PROVIDER_PARSE_ERROR")

  const date = typeof json.date === "string" ? json.date : new Date().toISOString().slice(0, 10)
  const value: FxRates = { USD: usd, GBP: gbp, date }
  cache = { fetchedAt: now, value }
  return value
}

export async function GET() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  if (!isApprovedOrAdmin(session.user)) {
    return NextResponse.json({ error: "Account not approved", code: "ACCOUNT_PENDING" }, { status: 403 })
  }

  try {
    const rates = await getFxRates()
    return NextResponse.json({ base: "EUR", date: rates.date, rates: { USD: rates.USD, GBP: rates.GBP } })
  } catch {
    return NextResponse.json({ error: "FX unavailable" }, { status: 502 })
  }
}

