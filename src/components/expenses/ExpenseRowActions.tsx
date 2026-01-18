"use client"

import { AnimatePresence, motion } from "framer-motion"
import { useState } from "react"
import type { Expense } from "@/components/expenses/ExpenseTable"
import { ExpenseForm } from "@/components/expenses/ExpenseForm"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { useToast } from "@/components/shared/Toast"
import { useSession } from "next-auth/react"

export function ExpenseRowActions({ expense, onChanged }: { expense: Expense; onChanged: () => void }) {
  const toast = useToast()
  const { data } = useSession()
  const [openEdit, setOpenEdit] = useState(false)
  const [openDelete, setOpenDelete] = useState(false)

  const canDelete = data?.user?.role === "admin" || data?.user?.id === expense.createdBy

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
    <div className="inline-flex items-center gap-2">
      <button onClick={() => setOpenEdit(true)} className="rounded-lg border px-2 py-1 text-xs hover:bg-zinc-50">
        Modifier
      </button>
      {canDelete ? (
        <button
          onClick={() => setOpenDelete(true)}
          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs text-rose-700 hover:bg-rose-100"
        >
          Supprimer
        </button>
      ) : null}

      <ConfirmDialog
        open={openDelete}
        title="Supprimer la dépense ?"
        description="Cette action est irréversible."
        confirmLabel="Supprimer"
        onConfirm={doDelete}
        onClose={() => setOpenDelete(false)}
      />

      <AnimatePresence>
        {openEdit ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={() => setOpenEdit(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.18 }}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl border bg-white p-5 shadow-lg"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="text-base font-semibold">Modifier</div>
                <button onClick={() => setOpenEdit(false)} className="rounded-lg border px-2 py-1 text-xs hover:bg-zinc-50">
                  Fermer
                </button>
              </div>
              <div className="mt-4">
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
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
