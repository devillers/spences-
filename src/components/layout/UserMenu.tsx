"use client"

import { AnimatePresence, motion } from "framer-motion"
import { LogOut, ChevronDown } from "lucide-react"
import { signOut, useSession } from "next-auth/react"
import { useEffect, useMemo, useRef, useState } from "react"

function initials(email?: string | null, name?: string | null) {
  const s = (name || email || "").trim()
  if (!s) return "?"
  const parts = s.split(/[\s.@_-]+/).filter(Boolean)
  const a = parts[0]?.[0] || "?"
  const b = parts[1]?.[0] || parts[0]?.[1] || ""
  return (a + b).toUpperCase()
}

export function UserMenu() {
  const { data } = useSession()
  const user = data?.user
  const [open, setOpen] = useState(false)
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const label = useMemo(() => initials(user?.email, user?.name), [user?.email, user?.name])

  useEffect(() => {
    if (!open) return
    function onDocMouseDown(e: MouseEvent) {
      const t = e.target as Node
      if (menuRef.current?.contains(t)) return
      if (btnRef.current?.contains(t)) return
      setOpen(false)
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    document.addEventListener("mousedown", onDocMouseDown)
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.removeEventListener("mousedown", onDocMouseDown)
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open])

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-xl border bg-card px-2 py-1.5 text-sm shadow-sm shadow-black/5 transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-muted text-xs font-semibold text-foreground">
          {label}
        </span>
        <span className="hidden max-w-[220px] truncate text-sm font-medium text-foreground sm:inline">
          {user?.email ?? ""}
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            ref={menuRef}
            role="menu"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-[min(92vw,320px)] rounded-2xl border bg-card p-2 shadow-xl shadow-black/10"
          >
            <div className="px-3 py-2">
              <div className="text-sm font-semibold text-foreground">{user?.name ?? "Compte"}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {user?.role === "admin" ? "admin" : "user"} · {user?.status ?? ""}
              </div>
            </div>
            <div className="my-1 h-px bg-border" />
            <button
              role="menuitem"
              onClick={() => void signOut({ callbackUrl: "/login" })}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <LogOut className="h-4 w-4 text-muted-foreground" />
              Se déconnecter
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}

