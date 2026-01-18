"use client"

import { AnimatePresence, motion } from "framer-motion"
import type { ReactNode } from "react"

export function ConfirmDialog(props: {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
  children?: ReactNode
}) {
  const {
    open,
    title,
    description,
    confirmLabel = "Confirmer",
    cancelLabel = "Annuler",
    onConfirm,
    onClose
  } = props

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ duration: 0.18 }}
            onMouseDown={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border bg-white p-5 shadow-lg"
            role="dialog"
            aria-modal="true"
          >
            <div className="text-base font-semibold">{title}</div>
            {description ? <div className="mt-1 text-sm text-zinc-600">{description}</div> : null}
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50">
                {cancelLabel}
              </button>
              <button
                onClick={() => {
                  onConfirm()
                  onClose()
                }}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-zinc-800"
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

