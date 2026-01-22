"use client"

import { useToast } from "@/components/shared/Toast"
import { useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"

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

type CategoryOption = { _id: string; name: string }
type VendorOption = { _id: string; name: string }

const PAYMENT_METHODS = ["CB", "Espèces", "Virement", "Chèque", "Prélèvement", "PayPal", "Ticket restaurant"] as const
const OTHER_VALUE = "__other__"
const CURRENCIES = ["EUR", "USD", "GBP"] as const

type CurrencyCode = (typeof CURRENCIES)[number]

function normalizeCurrency(value: string | undefined): CurrencyCode {
  const upper = (value || "EUR").trim().toUpperCase()
  if (upper === "USD" || upper === "GBP") return upper
  return "EUR"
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
    currency: normalizeCurrency(initialValues.currency),
    amountHT: initialValues.amountHT,
    vatRate: initialValues.vatRate,
    amountVAT: initialValues.amountVAT,
    amountTTC: initialValues.amountTTC ?? 0,
    paymentMethod: initialValues.paymentMethod || "",
    receiptId: initialValues.receiptId
  }))
  const [loading, setLoading] = useState(false)

  const canSubmit = useMemo(() => Boolean(values.projectId) && values.amountTTC > 0, [values.projectId, values.amountTTC])

  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [vendors, setVendors] = useState<VendorOption[]>([])
  const [categorySelect, setCategorySelect] = useState<string>("")
  const [vendorSelect, setVendorSelect] = useState<string>("")
  const [paymentSelect, setPaymentSelect] = useState<string>(() => {
    const m = (initialValues.paymentMethod || "").trim()
    if (!m) return ""
    return (PAYMENT_METHODS as readonly string[]).includes(m) ? m : OTHER_VALUE
  })

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("categories"))))
      .then((j: { categories: CategoryOption[] }) => {
        const list = j.categories || []
        setCategories(list)
        setCategorySelect((curr) => {
          if (curr) return curr
          const current = (initialValues.category || "").trim()
          if (!current) return ""
          return list.some((c) => c.name === current) ? current : OTHER_VALUE
        })
      })
      .catch(() => {
        setCategories([])
        toast.push("error", "Impossible de charger les catégories")
      })

    fetch("/api/vendors", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("vendors"))))
      .then((j: { vendors: VendorOption[] }) => {
        const list = j.vendors || []
        setVendors(list)
        setVendorSelect((curr) => {
          if (curr) return curr
          const current = (initialValues.vendor || "").trim()
          if (!current) return ""
          return list.some((v) => v.name === current) ? current : OTHER_VALUE
        })
      })
      .catch(() => {
        setVendors([])
        toast.push("error", "Impossible de charger les fournisseurs")
      })
  }, [toast])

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
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          label="Projet (ID)"
          value={values.projectId}
          onChange={(e) => setValues((v) => ({ ...v, projectId: e.target.value }))}
          readOnly={projectLocked}
          description={projectLocked ? "Sélectionné dans l’écran précédent." : undefined}
          placeholder="Sélectionnez un projet"
          required
        />
        <Input
          label="Date"
          value={values.date}
          onChange={(e) => setValues((v) => ({ ...v, date: e.target.value }))}
          type="date"
          required
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Select
            label="Fournisseur"
            value={vendorSelect}
            onChange={(e) => {
              const next = e.target.value
              setVendorSelect(next)
              if (next !== OTHER_VALUE) setValues((v) => ({ ...v, vendor: next || "" }))
            }}
          >
            <option value="">Sélectionner…</option>
            {vendors.map((v) => (
              <option key={v._id} value={v.name}>
                {v.name}
              </option>
            ))}
            <option value={OTHER_VALUE}>Autre…</option>
          </Select>
          {vendorSelect === OTHER_VALUE ? (
            <Input
              label="Fournisseur (autre)"
              value={values.vendor || ""}
              onChange={(e) => setValues((v) => ({ ...v, vendor: e.target.value }))}
              placeholder="Saisir un fournisseur"
            />
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Select
            label="Catégorie"
            value={categorySelect}
            onChange={(e) => {
              const next = e.target.value
              setCategorySelect(next)
              if (next !== OTHER_VALUE) setValues((v) => ({ ...v, category: next || "" }))
            }}
          >
            <option value="">Sélectionner…</option>
            {categories.map((c) => (
              <option key={c._id} value={c.name}>
                {c.name}
              </option>
            ))}
            <option value={OTHER_VALUE}>Autre…</option>
          </Select>
          {categorySelect === OTHER_VALUE ? (
            <Input
              label="Catégorie (autre)"
              value={values.category || ""}
              onChange={(e) => setValues((v) => ({ ...v, category: e.target.value }))}
              placeholder="Saisir une catégorie"
            />
          ) : null}
        </div>
      </div>

      <Input
        label="Description / Note"
        value={values.description || ""}
        onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
        placeholder="Ex: Dîner équipe"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Select label="Devise" value={values.currency || "EUR"} onChange={(e) => setValues((v) => ({ ...v, currency: e.target.value }))}>
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Input
          label="HT"
          value={values.amountHT ?? ""}
          onChange={(e) =>
            setValues((v) => ({ ...v, amountHT: e.target.value === "" ? undefined : Number(e.target.value) }))
          }
          type="number"
          step="0.01"
          inputMode="decimal"
        />
        <Input
          label="TVA %"
          value={values.vatRate ?? ""}
          onChange={(e) =>
            setValues((v) => ({ ...v, vatRate: e.target.value === "" ? undefined : Number(e.target.value) }))
          }
          type="number"
          step="0.01"
          inputMode="decimal"
        />
        <Input
          label="TTC"
          value={values.amountTTC}
          onChange={(e) => setValues((v) => ({ ...v, amountTTC: Number(e.target.value) }))}
          type="number"
          step="0.01"
          inputMode="decimal"
          required
        />
      </div>

      <div className="flex flex-col gap-2">
        <Select
          label="Moyen de paiement"
          value={paymentSelect}
          onChange={(e) => {
            const next = e.target.value
            setPaymentSelect(next)
            if (next !== OTHER_VALUE) setValues((v) => ({ ...v, paymentMethod: next || "" }))
          }}
        >
          <option value="">Sélectionner…</option>
          {PAYMENT_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
          <option value={OTHER_VALUE}>Autre…</option>
        </Select>

        {paymentSelect === OTHER_VALUE ? (
          <Input
            label="Moyen de paiement (autre)"
            value={values.paymentMethod || ""}
            onChange={(e) => setValues((v) => ({ ...v, paymentMethod: e.target.value }))}
            placeholder="Saisir un moyen de paiement"
          />
        ) : null}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button onClick={submit} loading={loading} disabled={!canSubmit}>
          {mode === "create" ? "Créer" : "Enregistrer"}
        </Button>
      </div>
    </div>
  )
}
