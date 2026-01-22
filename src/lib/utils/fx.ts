import { round2 } from "@/lib/utils/money"

export type SupportedCurrency = "EUR" | "USD" | "GBP"

type EurRates = { date: string; USD: number; GBP: number }

const cache = new Map<string, EurRates>()

function toDateKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

async function fetchEurRates(dateKey: string): Promise<EurRates> {
  const cached = cache.get(dateKey)
  if (cached) return cached

  const res = await fetch(`https://api.frankfurter.app/${dateKey}?from=EUR&to=USD,GBP`, { cache: "no-store" })
  if (!res.ok) throw new Error("FX_UNAVAILABLE")
  const json = (await res.json()) as { date?: unknown; rates?: Record<string, unknown> }

  const usd = Number(json.rates?.USD)
  const gbp = Number(json.rates?.GBP)
  if (!Number.isFinite(usd) || !Number.isFinite(gbp)) throw new Error("FX_UNAVAILABLE")

  const date = typeof json.date === "string" ? json.date : dateKey
  const value: EurRates = { date, USD: usd, GBP: gbp }
  cache.set(dateKey, value)
  return value
}

export async function computeBaseEUR(input: {
  amount: number
  currency: SupportedCurrency
  date: Date
}): Promise<{ amountBaseEUR: number; fxRate: number; fxDate: string }> {
  const amount = round2(input.amount)
  const dateKey = toDateKey(input.date)

  if (input.currency === "EUR") {
    return { amountBaseEUR: amount, fxRate: 1, fxDate: dateKey }
  }

  const eurRates = await fetchEurRates(dateKey)
  const eurToCurrency = input.currency === "USD" ? eurRates.USD : eurRates.GBP
  const fxRate = 1 / eurToCurrency
  return {
    amountBaseEUR: round2(amount * fxRate),
    fxRate,
    fxDate: eurRates.date
  }
}

