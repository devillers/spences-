"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ExpenseRowActions } from "@/components/expenses/ExpenseRowActions"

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

export function ExpenseTable({
  projectId,
  from,
  to,
  refreshKey
}: {
  projectId: string
  from: string
  to: string
  refreshKey: number
}) {
  const toast = useToast()
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(false)

  const reload = useCallback(() => {
    if (!projectId) {
      setExpenses([])
      return Promise.resolve()
    }
    setLoading(true)
    return fetchExpenses(projectId, from || undefined, to || undefined)
      .then(setExpenses)
      .catch((e) => toast.push("error", e.message))
      .finally(() => setLoading(false))
  }, [projectId, from, to, toast])

  useEffect(() => {
    void reload()
  }, [reload, refreshKey])

  const total = useMemo(() => expenses.reduce((sum, e) => sum + (e.amountTTC || 0), 0), [expenses])

  return (
    <div className="overflow-x-auto">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <div className="text-sm text-zinc-600">
          {loading ? "Chargement..." : `${expenses.length} dépense(s)`} · Total TTC:{" "}
          <span className="font-medium">{total.toFixed(2)}</span>
        </div>
      </div>
      <table className="w-full text-left text-sm">
        <thead className="border-b bg-zinc-50 text-xs text-zinc-600">
          <tr>
            <th className="px-4 py-2">Date</th>
            <th className="px-4 py-2">Fournisseur</th>
            <th className="px-4 py-2">Description</th>
            <th className="px-4 py-2">TTC</th>
            <th className="px-4 py-2"></th>
          </tr>
        </thead>
        <tbody>
          {expenses.map((e) => (
            <tr key={e._id} className="border-b last:border-b-0">
              <td className="px-4 py-2">{new Date(e.date).toISOString().slice(0, 10)}</td>
              <td className="px-4 py-2">{e.vendor || "-"}</td>
              <td className="px-4 py-2">{e.description || "-"}</td>
              <td className="px-4 py-2">{(e.amountTTC ?? 0).toFixed(2)} {e.currency || "EUR"}</td>
              <td className="px-4 py-2 text-right">
                <ExpenseRowActions expense={e} onChanged={reload} />
              </td>
            </tr>
          ))}
          {!projectId ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-500">
                Sélectionnez un projet.
              </td>
            </tr>
          ) : !loading && expenses.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-4 py-10 text-center text-sm text-zinc-500">
                Aucune dépense.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}
