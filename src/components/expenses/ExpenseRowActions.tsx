"use client"

import { useState } from "react"
import type { Expense } from "@/components/expenses/ExpenseTable"
import { ExpenseForm } from "@/components/expenses/ExpenseForm"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { useToast } from "@/components/shared/Toast"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Modal } from "@/components/ui/Modal"

export function ExpenseRowActions({
  expense,
  onChanged,
  canEdit
}: {
  expense: Expense
  onChanged: () => void
  canEdit: boolean
}) {
  const toast = useToast()
  const [openEdit, setOpenEdit] = useState(false)
  const [openDelete, setOpenDelete] = useState(false)
  if (!canEdit) return null

  async function doDelete() {
    const res = await fetch(`/api/expenses/${expense._id}`, { method: "DELETE" })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Suppression impossible")
      return
    }
    toast.push("success", "Dépense supprimée")
    onChanged()
  }

  return (
    <div className="inline-flex items-center gap-1">
      <Button
        variant="secondary"
        size="icon"
        onClick={() => setOpenEdit(true)}
        aria-label="Modifier"
        title="Modifier"
      >
        <Pencil className="h-4 w-4" />
      </Button>
      <Button
        variant="danger"
        size="icon"
        onClick={() => setOpenDelete(true)}
        aria-label="Supprimer"
        title="Supprimer"
      >
        <Trash2 className="h-4 w-4" />
      </Button>

      <ConfirmDialog
        open={openDelete}
        title="Supprimer la dépense ?"
        description="Cette action est irréversible."
        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={doDelete}
        onClose={() => setOpenDelete(false)}
      />

      <Modal open={openEdit} onClose={() => setOpenEdit(false)} title="Modifier la dépense" size="lg">
        <ExpenseForm
          mode="edit"
          expenseId={expense._id}
          initialValues={{
            projectId: expense.projectId,
            date: new Date(expense.date).toISOString().slice(0, 10),
            category: expense.category,
            vendor: expense.vendor,
            description: expense.description,
            currency: expense.currency,
            amountHT: expense.amountHT,
            vatRate: expense.vatRate,
            amountVAT: expense.amountVAT,
            amountTTC: expense.amountTTC,
            paymentMethod: expense.paymentMethod
          }}
          onSaved={() => {
            setOpenEdit(false)
            onChanged()
          }}
        />
      </Modal>
    </div>
  )
}
