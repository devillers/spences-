"use client"

import { useEffect, useMemo, useState } from "react"
import { motion } from "framer-motion"
import { useToast } from "@/components/shared/Toast"
import { Skeleton } from "@/components/ui/Skeleton"

type MonthTotals = {
  month: number
  expenses: number
  revenues: number
}

type FxState = { USD: number; GBP: number; date: string } | null

const CURRENCIES = [
  { code: "EUR", label: "EUR (€)" },
  { code: "USD", label: "USD ($)" },
  { code: "GBP", label: "GBP (£)" }
] as const

type CurrencyCode = (typeof CURRENCIES)[number]["code"]

const CURRENCY_STORAGE_KEY = "spences.dashboardCurrencies.v1"
const DEFAULT_CURRENCIES: CurrencyCode[] = ["EUR", "USD", "GBP"]

const MONTHS = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"] as const
const BAR_AREA_H = 160

function formatMoney(n: number) {
  return n.toFixed(2)
}

function formatSigned(n: number) {
  const s = formatMoney(n)
  return n > 0 ? `+${s}` : s
}

function normalizeCurrencies(values: string[]): CurrencyCode[] {
  const order = DEFAULT_CURRENCIES
  const set = new Set<CurrencyCode>()
  for (const v of values) {
    const upper = v.trim().toUpperCase()
    if (upper === "EUR" || upper === "USD" || upper === "GBP") set.add(upper)
  }
  const list = order.filter((c) => set.has(c))
  return list.length ? list : ["EUR"]
}

export function YearlyStackedHistogram({
  projectId,
  year,
  refreshKey
}: {
  projectId: string
  year: number
  refreshKey: number
}) {
  const toast = useToast()
  const [months, setMonths] = useState<MonthTotals[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fx, setFx] = useState<FxState>(null)
  const [fxLoading, setFxLoading] = useState(false)
  const [fxError, setFxError] = useState<string | null>(null)
  const [selectedCurrencies, setSelectedCurrencies] = useState<CurrencyCode[]>(DEFAULT_CURRENCIES)

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CURRENCY_STORAGE_KEY)
      if (!raw) return
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return
      setSelectedCurrencies(normalizeCurrencies(parsed.map((x) => String(x))))
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (!projectId) return
    setLoading(true)
    setError(null)
    fetch(`/api/analytics/monthly?projectId=${encodeURIComponent(projectId)}&year=${encodeURIComponent(String(year))}`, {
      cache: "no-store"
    })
      .then(async (r) => {
        if (!r.ok) {
          const j = (await r.json().catch(() => null)) as { error?: string } | null
          throw new Error(j?.error || "Erreur")
        }
        return (await r.json()) as { months: MonthTotals[] }
      })
      .then((j) => setMonths(j.months))
      .catch((e: unknown) => {
        const message = e instanceof Error ? e.message : "Erreur"
        setError(message)
        toast.push("error", message)
      })
      .finally(() => setLoading(false))
  }, [projectId, year, refreshKey, toast])

  const needsFx = useMemo(() => selectedCurrencies.some((c) => c !== "EUR"), [selectedCurrencies])

  useEffect(() => {
    if (!needsFx) {
      setFx(null)
      setFxLoading(false)
      setFxError(null)
      return
    }
    setFxLoading(true)
    setFxError(null)
    fetch("/api/fx/latest", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          const j = (await r.json().catch(() => null)) as { error?: string } | null
          throw new Error(j?.error || "FX unavailable")
        }
        return (await r.json()) as { date?: string; rates?: { USD?: number; GBP?: number } }
      })
      .then((j) => {
        const usd = Number(j.rates?.USD)
        const gbp = Number(j.rates?.GBP)
        if (!Number.isFinite(usd) || !Number.isFinite(gbp)) throw new Error("FX unavailable")
        setFx({ USD: usd, GBP: gbp, date: j.date || new Date().toISOString().slice(0, 10) })
      })
      .catch(() => {
        setFx(null)
        setFxError("Taux de change indisponibles")
      })
      .finally(() => setFxLoading(false))
  }, [refreshKey, needsFx])

  const totals = useMemo(() => {
    const totalExpenses = months.reduce((sum, m) => sum + (m.expenses || 0), 0)
    const totalRevenues = months.reduce((sum, m) => sum + (m.revenues || 0), 0)
    const diff = totalRevenues - totalExpenses
    return { totalExpenses, totalRevenues, diff }
  }, [months])

  const colsClass =
    selectedCurrencies.length === 1
      ? "grid-cols-1"
      : selectedCurrencies.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-3"

  const resultCardToneClass =
    totals.diff > 0
      ? "border-success/20 bg-success/10"
      : totals.diff < 0
        ? "border-danger/20 bg-danger/10"
        : "border-muted/30 bg-muted/20"

  function formatConverted(amountEUR: number, code: CurrencyCode, signed = false) {
    if (code === "EUR") return signed ? `${formatSigned(amountEUR)} EUR` : `${formatMoney(amountEUR)} EUR`
    if (!fx) return "—"
    const rate = code === "USD" ? fx.USD : fx.GBP
    const converted = amountEUR * rate
    return signed ? `${formatSigned(converted)} ${code}` : `${formatMoney(converted)} ${code}`
  }

  const maxTotal = useMemo(() => {
    const v = Math.max(...months.map((m) => (m.expenses || 0) + (m.revenues || 0)))
    return v > 0 ? v : 1
  }, [months])

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-3 overflow-x-auto pb-1 lg:overflow-visible">
        <div className="min-w-[260px] flex-1 rounded-2xl border border-brand-2/20 bg-brand-2/10 p-4 shadow-sm shadow-black/5 lg:min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-foreground">Dépenses</div>
            <div className="text-xs text-muted-foreground">Conversion depuis EUR</div>
          </div>
          <div className={["mt-3 grid gap-2 text-sm", colsClass].join(" ")}>
            {selectedCurrencies.map((code) => (
              <div key={code} className="rounded-xl border bg-card/60 px-3 py-2">
                <div className="text-xs text-muted-foreground">{code}</div>
                <div className="mt-1 font-semibold text-foreground">
                  {loading || (code !== "EUR" && fxLoading) ? <Skeleton className="h-5 w-24" /> : formatConverted(totals.totalExpenses, code)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-[260px] flex-1 rounded-2xl border border-brand-4/20 bg-brand-4/10 p-4 shadow-sm shadow-black/5 lg:min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-foreground">Recettes</div>
            <div className="text-xs text-muted-foreground">Conversion depuis EUR</div>
          </div>
          <div className={["mt-3 grid gap-2 text-sm", colsClass].join(" ")}>
            {selectedCurrencies.map((code) => (
              <div key={code} className="rounded-xl border bg-card/60 px-3 py-2">
                <div className="text-xs text-muted-foreground">{code}</div>
                <div className="mt-1 font-semibold text-foreground">
                  {loading || (code !== "EUR" && fxLoading) ? <Skeleton className="h-5 w-24" /> : formatConverted(totals.totalRevenues, code)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={["min-w-[260px] flex-1 rounded-2xl border p-4 shadow-sm shadow-black/5 lg:min-w-0", resultCardToneClass].join(" ")}>
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold text-foreground">Résultat</div>
            <div className="text-xs text-muted-foreground">Recettes − Dépenses</div>
          </div>
          <div className={["mt-3 grid gap-2 text-sm", colsClass].join(" ")}>
            {selectedCurrencies.map((code) => (
              <div key={code} className="rounded-xl border bg-card/60 px-3 py-2">
                <div className="text-xs text-muted-foreground">{code}</div>
                <div className="mt-1 font-semibold text-foreground">
                  {loading || (code !== "EUR" && fxLoading) ? <Skeleton className="h-5 w-24" /> : formatConverted(totals.diff, code, true)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <div className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-danger" />
            Dépenses
          </div>
          <div className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-success" />
            Recettes
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          {loading ? (
            <div className="h-5 w-64 rounded-xl bg-muted/60" />
          ) : (
            <div className="text-sm text-muted-foreground">
              Dépenses <span className="font-medium text-danger">{formatMoney(totals.totalExpenses)}</span> · Recettes{" "}
              <span className="font-medium text-success">{formatMoney(totals.totalRevenues)}</span> · Différence{" "}
              <span
                className={[
                  "font-medium",
                  totals.diff > 0 ? "text-success" : totals.diff < 0 ? "text-danger" : "text-muted-foreground"
                ].join(" ")}
              >
                {formatSigned(totals.diff)}
              </span>
            </div>
          )}

          <label className="w-full sm:w-56">
            <div className="mb-1 text-xs font-medium text-muted-foreground sm:text-right">Devises à afficher</div>
            <select
              multiple
              value={selectedCurrencies}
              onChange={(e) => {
                const next = normalizeCurrencies(Array.from(e.target.selectedOptions).map((o) => o.value))
                setSelectedCurrencies(next)
                try {
                  window.localStorage.setItem(CURRENCY_STORAGE_KEY, JSON.stringify(next))
                } catch {
                  // ignore
                }
              }}
              className="h-24 w-full rounded-xl border bg-card px-3 py-2 text-sm text-foreground shadow-sm shadow-black/5 outline-none focus:border-primary/40 focus:ring-2 focus:ring-primary/15"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
            <div className="mt-1 text-xs text-muted-foreground sm:text-right">
              {needsFx ? (fx ? `Taux ${fx.date}` : fxError || " ") : " "}
            </div>
          </label>
        </div>
      </div>

      {error ? (
        <div className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground">{error}</div>
      ) : (
        <div className="overflow-x-auto">
          <div className="flex min-w-[720px] items-end gap-3">
            {(loading ? Array.from({ length: 12 }, (_, i) => ({ month: i + 1, expenses: 0, revenues: 0 })) : months).map(
              (m, idx) => {
                const total = (m.expenses || 0) + (m.revenues || 0)
                const totalH = Math.round((total / maxTotal) * BAR_AREA_H)
                const expensePct = total > 0 ? (m.expenses / total) * 100 : 0
                const revenuePct = total > 0 ? (m.revenues / total) * 100 : 0
                const monthLabel = MONTHS[idx] ?? String(m.month)

                return (
                  <div key={m.month} className="flex flex-1 flex-col items-center gap-2">
                    <div className="flex h-[160px] w-full items-end justify-center">
                      {loading ? (
                        <Skeleton className="h-[120px] w-7 rounded-2xl" />
                      ) : (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: total === 0 ? 6 : totalH, opacity: 1 }}
                          transition={{ duration: 0.22, delay: idx * 0.01 }}
                          className="w-7 overflow-hidden rounded-2xl border bg-muted/30 shadow-sm shadow-black/5"
                          title={`${monthLabel} ${year} — Dépenses ${formatMoney(m.expenses)} · Recettes ${formatMoney(m.revenues)} · Total ${formatMoney(total)}`}
                        >
                          <div className="flex h-full flex-col justify-end">
                            <div className="w-full bg-success/75" style={{ height: `${revenuePct}%` }} />
                            <div className="w-full bg-danger/75" style={{ height: `${expensePct}%` }} />
                          </div>
                        </motion.div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{monthLabel}</div>
                  </div>
                )
              }
            )}
          </div>
        </div>
      )}
    </div>
  )
}
