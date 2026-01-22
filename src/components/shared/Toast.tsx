"use client"

import { AnimatePresence, motion } from "framer-motion"
import type { ReactNode } from "react"
import { createContext, useCallback, useContext, useMemo, useState } from "react"

type ToastKind = "success" | "error" | "info"
type ToastItem = { id: string; kind: ToastKind; message: string }

type ToastContextValue = {
  push: (kind: ToastKind, message: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

function randomId() {
  return Math.random().toString(16).slice(2) + Date.now().toString(16)
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])

  const push = useCallback((kind: ToastKind, message: string) => {
    const id = randomId()
    setItems((prev) => [...prev, { id, kind, message }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id))
    }, 3500)
  }, [])

  const value = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 left-1/2 z-50 flex w-[min(92vw,420px)] -translate-x-1/2 flex-col gap-2 sm:left-auto sm:bottom-auto sm:right-4 sm:top-4 sm:translate-x-0">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className={[
                "pointer-events-auto rounded-2xl border bg-card/95 px-4 py-3 text-sm shadow-xl shadow-black/10 backdrop-blur",
                t.kind === "success" && "border-success/25",
                t.kind === "error" && "border-danger/25",
                t.kind === "info" && "border-border"
              ]
                .filter(Boolean)
                .join(" ")}
              role="status"
              aria-live="polite"
            >
              <div className="flex items-start gap-3">
                <div
                  className={[
                    "mt-0.5 h-2 w-2 rounded-full",
                    t.kind === "success" && "bg-success",
                    t.kind === "error" && "bg-danger",
                    t.kind === "info" && "bg-primary"
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
                <div className="text-foreground">{t.message}</div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error("useToast must be used within ToastProvider")
  return ctx
}
