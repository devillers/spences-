"use client"

import { AnimatePresence, motion } from "framer-motion"

export function ApproveUserModal({
  open,
  user,
  onClose,
  onApprove,
  onReject
}: {
  open: boolean
  user: { _id: string; name?: string; email: string } | null
  onClose: () => void
  onApprove: () => void
  onReject: () => void
}) {
  return (
    <AnimatePresence>
      {open && user ? (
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
            className="w-full max-w-lg rounded-2xl border bg-white p-5 shadow-lg"
          >
            <div className="text-base font-semibold">Valider un compte</div>
            <div className="mt-1 text-sm text-zinc-600">
              {user.name ? `${user.name} · ` : ""}
              {user.email}
            </div>

            <div className="mt-4 rounded-lg border bg-zinc-50 px-3 py-2 text-sm text-zinc-700">
              MVP: approuvez le compte maintenant, puis allez sur <span className="font-medium">Permissions</span> pour
              attribuer des droits par projet.
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button onClick={onClose} className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50">
                Fermer
              </button>
              <button
                onClick={() => {
                  onReject()
                  onClose()
                }}
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700 hover:bg-rose-100"
              >
                Refuser
              </button>
              <button
                onClick={() => {
                  onApprove()
                  onClose()
                }}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-zinc-800"
              >
                Approuver
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

