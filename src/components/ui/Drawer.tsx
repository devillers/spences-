"use client"

import type { ReactNode } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { X } from "lucide-react"
import { useEffect } from "react"
import { cn } from "@/lib/utils/cn"

export function Drawer({
  open,
  onClose,
  title,
  children,
  side = "left",
  footer
}: {
  open: boolean
  onClose: () => void
  title?: string
  children: ReactNode
  side?: "left" | "right" | "bottom"
  footer?: ReactNode
}) {
  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose])

  const panelClass =
    side === "bottom"
      ? "inset-x-0 bottom-0 w-full rounded-t-2xl"
      : side === "right"
        ? "right-0 top-0 h-full w-[min(92vw,420px)] rounded-l-2xl"
        : "left-0 top-0 h-full w-[min(92vw,360px)] rounded-r-2xl"

  const initial =
    side === "bottom" ? { y: 24, opacity: 0 } : side === "right" ? { x: 24, opacity: 0 } : { x: -24, opacity: 0 }
  const animate = side === "bottom" ? { y: 0, opacity: 1 } : { x: 0, opacity: 1 }
  const exit = initial

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button className="absolute inset-0 bg-black/30" aria-label="Fermer" onClick={onClose} />
          <motion.aside
            className={cn(
              "absolute flex flex-col border bg-card shadow-xl shadow-black/10 outline-none",
              panelClass
            )}
            role="dialog"
            aria-modal="true"
            initial={initial}
            animate={animate}
            exit={exit}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
              <div className="text-sm font-semibold text-foreground">{title ?? ""}</div>
              <button
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-lg border p-2 text-muted-foreground hover:bg-muted"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>

            {footer ? <div className="border-t p-4">{footer}</div> : null}
            <div className="pb-[env(safe-area-inset-bottom)]" />
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}

