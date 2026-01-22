"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ExpenseRowActions } from "@/components/expenses/ExpenseRowActions"
import { motion } from "framer-motion"
import { Badge } from "@/components/ui/Badge"
import { Table, TableEmptyRow, Td, Th, THead, Tr } from "@/components/ui/Table"
import { Skeleton } from "@/components/ui/Skeleton"
import { EmptyState } from "@/components/ui/EmptyState"
import { Button } from "@/components/ui/Button"
import { RefreshCw, ReceiptText } from "lucide-react"

const FORCE_EUR_STORAGE_KEY = "spences.forceEurDisplay"

export type Expense = {
  _id: string
  projectId: string
  createdBy: string
  date: string
  category?: string
  vendor?: string
  description?: string
  currency?: string
  amountHT?: number
  vatRate?: number
  amountVAT?: number
  amountTTC: number
  amountBaseEUR?: number
  fxRate?: number
  fxDate?: string
  paymentMethod?: string
  createdAt: string
}

export type Revenue = {
  _id: string
  projectId: string
  createdBy: string
  date: string
  label: string
  description?: string
  currency?: string
  amountHT?: number
  vatRate?: number
  amountVAT?: number
  amountTTC: number
  amountBaseEUR?: number
  fxRate?: number
  fxDate?: string
  paymentMethod?: string
  createdAt: string
}

async function fetchExpenses(projectId: string, from?: string, to?: string) {
  const params = new URLSearchParams()
  params.set("projectId", projectId)
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  const res = await fetch(`/api/expenses?${params.toString()}`, { cache: "no-store" })
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(j?.error || "Failed to load expenses")
  }
  const j = (await res.json()) as { expenses: Expense[] }
  return j.expenses
}

async function fetchRevenues(projectId: string, from?: string, to?: string) {
  const params = new URLSearchParams()
  params.set("projectId", projectId)
  if (from) params.set("from", from)
  if (to) params.set("to", to)
  const res = await fetch(`/api/revenues?${params.toString()}`, { cache: "no-store" })
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(j?.error || "Failed to load revenues")
  }
  const j = (await res.json()) as { revenues: Revenue[] }
  return j.revenues
}

type Transaction =
  | { kind: "expense"; id: string; date: string; label: string; description: string; amountTTC: number; currency: string; raw: Expense }
  | { kind: "revenue"; id: string; date: string; label: string; description: string; amountTTC: number; currency: string; raw: Revenue }

function amountAsEUR(input: { amountTTC: number; amountBaseEUR?: number; currency?: string }) {
  if (typeof input.amountBaseEUR === "number") return input.amountBaseEUR
  const currency = (input.currency || "EUR").toUpperCase()
  return currency === "EUR" ? input.amountTTC : 0
}

export function ExpenseTable({
  projectId,
  from,
  to,
  refreshKey,
  includeRevenues,
  canEdit
}: {
  projectId: string
  from: string
  to: string
  refreshKey: number
  includeRevenues: boolean
  canEdit: boolean
}) {
  const toast = useToast()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [revenues, setRevenues] = useState<Revenue[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [forceEurDisplay, setForceEurDisplay] = useState(false)

  useEffect(() => {
    try {
      setForceEurDisplay(window.localStorage.getItem(FORCE_EUR_STORAGE_KEY) === "1")
    } catch {
      // ignore
    }
  }, [])

  const reload = useCallback(() => {
    if (!projectId) {
      setExpenses([])
      setRevenues([])
      return Promise.resolve()
    }
    setLoading(true)
    setError(null)
    const expensesPromise = fetchExpenses(projectId, from || undefined, to || undefined)
    const revenuesPromise = includeRevenues ? fetchRevenues(projectId, from || undefined, to || undefined) : Promise.resolve([])
    return Promise.all([expensesPromise, revenuesPromise])
      .then(([nextExpenses, nextRevenues]) => {
        setExpenses(nextExpenses)
        setRevenues(nextRevenues)
      })
      .catch((e: unknown) => {
        const message = e instanceof Error ? e.message : "Erreur"
        setError(message)
        toast.push("error", message)
      })
      .finally(() => setLoading(false))
  }, [projectId, from, to, toast, includeRevenues])

  useEffect(() => {
    void reload()
  }, [reload, refreshKey])

  const totalExpenses = useMemo(() => expenses.reduce((sum, e) => sum + amountAsEUR(e), 0), [expenses])
  const totalRevenues = useMemo(() => revenues.reduce((sum, r) => sum + amountAsEUR(r), 0), [revenues])
  const diff = useMemo(() => totalRevenues - totalExpenses, [totalRevenues, totalExpenses])

  const transactions = useMemo(() => {
    if (!includeRevenues) {
      return expenses.map(
        (e): Transaction => ({
          kind: "expense",
          id: e._id,
          date: e.date,
          label: e.vendor || "—",
          description: e.description || "—",
          amountTTC: e.amountTTC ?? 0,
          currency: e.currency || "EUR",
          raw: e
        })
      )
    }

    const mappedExpenses: Transaction[] = expenses.map((e) => ({
      kind: "expense",
      id: e._id,
      date: e.date,
      label: e.vendor || "—",
      description: e.description || "—",
      amountTTC: e.amountTTC ?? 0,
      currency: e.currency || "EUR",
      raw: e
    }))
    const mappedRevenues: Transaction[] = revenues.map((r) => ({
      kind: "revenue",
      id: r._id,
      date: r.date,
      label: r.label || "—",
      description: r.description || "—",
      amountTTC: r.amountTTC ?? 0,
      currency: r.currency || "EUR",
      raw: r
    }))
    const all = [...mappedExpenses, ...mappedRevenues]
    all.sort((a, b) => {
      const da = new Date(a.date).getTime()
      const db = new Date(b.date).getTime()
      if (da !== db) return db - da
      return a.kind === b.kind ? 0 : a.kind === "revenue" ? -1 : 1
    })
    return all
  }, [expenses, revenues, includeRevenues])

  function getAmountDisplay(t: Transaction) {
    const currency = (t.currency || "EUR").toUpperCase()
    const original = `${(t.amountTTC ?? 0).toFixed(2)} ${currency}`

    if (!forceEurDisplay || currency === "EUR") return { main: original, secondary: null, title: undefined as string | undefined }

    const base = amountAsEUR(t.raw)
    if (base <= 0) return { main: original, secondary: null, title: undefined as string | undefined }

    const title = t.raw.fxDate ? `Taux ${t.raw.fxDate}` : undefined
    return { main: `${base.toFixed(2)} EUR`, secondary: original, title }
  }

  return (
    <div>
      <div className="flex flex-col gap-2 border-b px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="text-sm text-muted-foreground">
          {includeRevenues ? (
            <>
              {loading ? "Chargement…" : `${expenses.length} dépense(s) · ${revenues.length} recette(s)`} · Total dépenses{" "}
              <span className="font-medium text-danger">{totalExpenses.toFixed(2)} EUR</span> · Total recettes{" "}
              <span className="font-medium text-success">{totalRevenues.toFixed(2)} EUR</span>
              {" · "}
              Différence{" "}
              <span
                className={[
                  "font-medium",
                  diff > 0 ? "text-success" : diff < 0 ? "text-danger" : "text-muted-foreground"
                ].join(" ")}
              >
                {diff > 0 ? `+${diff.toFixed(2)} EUR` : `${diff.toFixed(2)} EUR`}
              </span>
            </>
          ) : (
            <>
              {loading ? "Chargement…" : `${expenses.length} dépense(s)`} · Total TTC{" "}
              <span className="font-medium text-danger">{totalExpenses.toFixed(2)} EUR</span>
            </>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 sm:shrink-0">
          <label
            className="inline-flex h-9 items-center gap-2 rounded-xl border bg-card px-3 text-sm text-muted-foreground shadow-sm shadow-black/5"
            title="Convertir et afficher les montants non-EUR en EUR"
          >
            <input
              type="checkbox"
              checked={forceEurDisplay}
              onChange={(e) => {
                const next = e.target.checked
                setForceEurDisplay(next)
                try {
                  window.localStorage.setItem(FORCE_EUR_STORAGE_KEY, next ? "1" : "0")
                } catch {
                  // ignore
                }
              }}
              className="h-4 w-4 rounded border-input text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            />
            <span className="hidden sm:inline">Afficher en EUR</span>
            <span className="sm:hidden">EUR</span>
          </label>

          <Button variant="secondary" size="sm" onClick={() => void reload()} className="sm:shrink-0">
            <RefreshCw className="h-4 w-4" />
            Rafraîchir
          </Button>
        </div>
      </div>

      {!projectId ? (
        <div className="p-5 sm:p-6">
          <EmptyState
            icon={ReceiptText}
            title="Sélectionnez un projet"
            description={
              includeRevenues
                ? "Choisissez un projet pour afficher la liste des dépenses et recettes."
                : "Choisissez un projet pour afficher la liste des dépenses."
            }
          />
        </div>
      ) : error ? (
        <div className="p-5 sm:p-6">
          <EmptyState
            title={includeRevenues ? "Impossible de charger les données" : "Impossible de charger les dépenses"}
            description={error}
            action={
              <Button onClick={() => void reload()}>
                <RefreshCw className="h-4 w-4" />
                Réessayer
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="sm:hidden">
            <div className="divide-y">
              {loading ? (
                <div className="space-y-3 p-5">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : transactions.length === 0 ? (
                <div className="p-5 sm:p-6">
                  <EmptyState
                    title={includeRevenues ? "Aucune dépense ou recette" : "Aucune dépense"}
                    description={
                      includeRevenues
                        ? "Ajoutez des dépenses ou des recettes pour les afficher ici."
                        : "Créez une dépense depuis le bouton “Nouvelle dépense”."
                    }
                  />
                </div>
              ) : (
                transactions.map((t, idx) => (
                  <motion.div
                    key={`${t.kind}:${t.id}`}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, delay: idx * 0.02 }}
                    className="p-5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {includeRevenues ? (
                            <Badge variant={t.kind === "revenue" ? "success" : "muted"}>
                              {t.kind === "revenue" ? "Recette" : "Dépense"}
                            </Badge>
                          ) : null}
                          <div className="text-xs font-medium text-muted-foreground">
                            {new Date(t.date).toISOString().slice(0, 10)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        {(() => {
                          const amount = getAmountDisplay(t)
                          return (
                            <div className="flex flex-col items-end">
                              <div
                                className={[
                                  "text-sm font-semibold",
                                  t.kind === "revenue" ? "text-success" : "text-danger"
                                ].join(" ")}
                                title={amount.title}
                              >
                                {amount.main}
                              </div>
                              {amount.secondary ? <div className="mt-0.5 text-xs text-muted-foreground">{amount.secondary}</div> : null}
                            </div>
                          )
                        })()}
                        {t.kind === "expense" ? <ExpenseRowActions expense={t.raw} onChanged={reload} canEdit={canEdit} /> : null}
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <Table>
              <THead sticky className="border-b">
                <tr>
                  <Th>Date</Th>
                  <Th className="hidden lg:table-cell">{includeRevenues ? "Libellé" : "Fournisseur"}</Th>
                  <Th className="hidden lg:table-cell">Description</Th>
                  <Th className="text-right">{forceEurDisplay ? "TTC (EUR)" : "TTC"}</Th>
                  <Th className="text-right"></Th>
                </tr>
              </THead>
              <tbody>
                {loading ? (
                  <>
                    {[0, 1, 2, 3, 4].map((k) => (
                      <Tr key={k}>
                        <Td><Skeleton className="h-4 w-24" /></Td>
                        <Td><Skeleton className="h-4 w-40" /></Td>
                        <Td><Skeleton className="h-4 w-[min(360px,40vw)]" /></Td>
                        <Td className="text-right"><Skeleton className="ml-auto h-4 w-20" /></Td>
                        <Td className="text-right"><Skeleton className="ml-auto h-8 w-24" /></Td>
                      </Tr>
                    ))}
                  </>
                ) : (
                  transactions.map((t, idx) => (
                    <motion.tr
                      key={`${t.kind}:${t.id}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16, delay: idx * 0.01 }}
                      className="border-b transition-colors hover:bg-muted/40 last:border-b-0"
                    >
                      <Td className="whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {includeRevenues ? (
                            <Badge variant={t.kind === "revenue" ? "success" : "muted"} className="lg:hidden">
                              {t.kind === "revenue" ? "Recette" : "Dépense"}
                            </Badge>
                          ) : null}
                          <span>{new Date(t.date).toISOString().slice(0, 10)}</span>
                        </div>
                      </Td>
                      <Td className="hidden whitespace-nowrap lg:table-cell">
                        <div className="flex items-center gap-2">
                          {includeRevenues ? (
                            <Badge variant={t.kind === "revenue" ? "success" : "muted"}>
                              {t.kind === "revenue" ? "Recette" : "Dépense"}
                            </Badge>
                          ) : null}
                          <span>{t.label}</span>
                        </div>
                      </Td>
                      <Td className="hidden min-w-[240px] lg:table-cell">{t.description}</Td>
                      <Td className="text-right">
                        {(() => {
                          const amount = getAmountDisplay(t)
                          return (
                            <div className="flex flex-col items-end">
                              <div
                                className={[
                                  "whitespace-nowrap font-medium",
                                  t.kind === "revenue" ? "text-success" : "text-danger"
                                ].join(" ")}
                                title={amount.title}
                              >
                                {amount.main}
                              </div>
                              {amount.secondary ? <div className="whitespace-nowrap text-xs text-muted-foreground">{amount.secondary}</div> : null}
                            </div>
                          )
                        })()}
                      </Td>
                      <Td className="whitespace-nowrap text-right">
                        {t.kind === "expense" ? <ExpenseRowActions expense={t.raw} onChanged={reload} canEdit={canEdit} /> : null}
                      </Td>
                    </motion.tr>
                  ))
                )}

                {!loading && transactions.length === 0 ? (
                  <TableEmptyRow colSpan={5}>
                    {includeRevenues ? "Aucune dépense ou recette." : "Aucune dépense."}
                  </TableEmptyRow>
                ) : null}
              </tbody>
            </Table>
          </div>
        </>
      )}
    </div>
  )
}
