"use client"

import { useToast } from "@/components/shared/Toast"
import { useMemo, useState } from "react"

export type ExpenseFormValues = {
  projectId: string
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
  receiptId?: string
}

export function ExpenseForm({
  mode,
  expenseId,
  initialValues,
  onSaved
}: {
  mode: "create" | "edit"
  expenseId?: string
  initialValues: Partial<ExpenseFormValues>
  onSaved?: () => void
}) {
  const toast = useToast()
  const projectLocked = Boolean(initialValues.projectId)
  const [values, setValues] = useState<ExpenseFormValues>(() => ({
    projectId: initialValues.projectId || "",
    date: initialValues.date || new Date().toISOString().slice(0, 10),
    category: initialValues.category || "",
    vendor: initialValues.vendor || "",
    description: initialValues.description || "",
    currency: initialValues.currency || "EUR",
    amountHT: initialValues.amountHT,
    vatRate: initialValues.vatRate,
    amountVAT: initialValues.amountVAT,
    amountTTC: initialValues.amountTTC ?? 0,
    paymentMethod: initialValues.paymentMethod || "",
    receiptId: initialValues.receiptId
  }))
  const [loading, setLoading] = useState(false)

  const canSubmit = useMemo(() => Boolean(values.projectId) && values.amountTTC > 0, [values.projectId, values.amountTTC])

  async function submit() {
    if (!canSubmit) return
    setLoading(true)
    const payload = {
      ...values,
      date: values.date.includes("T") ? values.date : new Date(values.date).toISOString()
    }
    const res = await fetch(mode === "create" ? "/api/expenses" : `/api/expenses/${expenseId}`, {
      method: mode === "create" ? "POST" : "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    })
    setLoading(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string; code?: string } | null
      if (j?.code === "ACCOUNT_PENDING") toast.push("error", "Compte non approuvé")
      else toast.push("error", j?.error || "Erreur")
      return
    }
    toast.push("success", mode === "create" ? "Dépense créée" : "Dépense modifiée")
    onSaved?.()
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Projet (ID)</div>
          <input
            value={values.projectId}
            onChange={(e) => setValues((v) => ({ ...v, projectId: e.target.value }))}
            readOnly={projectLocked}
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
            placeholder="Sélectionnez un projet"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Date</div>
          <input
            value={values.date}
            onChange={(e) => setValues((v) => ({ ...v, date: e.target.value }))}
            type="date"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Fournisseur</div>
          <input
            value={values.vendor || ""}
            onChange={(e) => setValues((v) => ({ ...v, vendor: e.target.value }))}
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Catégorie</div>
          <input
            value={values.category || ""}
            onChange={(e) => setValues((v) => ({ ...v, category: e.target.value }))}
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
      </div>

      <label className="text-sm">
        <div className="mb-1 text-zinc-700">Description / Note</div>
        <input
          value={values.description || ""}
          onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
          className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
        />
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Devise</div>
          <input
            value={values.currency || "EUR"}
            onChange={(e) => setValues((v) => ({ ...v, currency: e.target.value.toUpperCase().slice(0, 3) }))}
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">HT</div>
          <input
            value={values.amountHT ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, amountHT: e.target.value === "" ? undefined : Number(e.target.value) }))}
            type="number"
            step="0.01"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">TVA %</div>
          <input
            value={values.vatRate ?? ""}
            onChange={(e) => setValues((v) => ({ ...v, vatRate: e.target.value === "" ? undefined : Number(e.target.value) }))}
            type="number"
            step="0.01"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">TTC</div>
          <input
            value={values.amountTTC}
            onChange={(e) => setValues((v) => ({ ...v, amountTTC: Number(e.target.value) }))}
            type="number"
            step="0.01"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
            required
          />
        </label>
      </div>

      <label className="text-sm">
        <div className="mb-1 text-zinc-700">Moyen de paiement</div>
        <input
          value={values.paymentMethod || ""}
          onChange={(e) => setValues((v) => ({ ...v, paymentMethod: e.target.value }))}
          className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
        />
      </label>

      <div className="flex justify-end gap-2">
        <button
          onClick={submit}
          disabled={loading || !canSubmit}
          className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {loading ? "Enregistrement..." : mode === "create" ? "Créer" : "Enregistrer"}
        </button>
      </div>
    </div>
  )
}
