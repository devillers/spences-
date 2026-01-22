"use client"

import { AnimatePresence, motion } from "framer-motion"
import type { LucideIcon } from "lucide-react"
import { LogOut, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { signOut, useSession } from "next-auth/react"
import { useEffect } from "react"
import { NAV_GROUPS } from "@/components/layout/nav"

function DrawerLink({
  href,
  label,
  icon: Icon,
  active,
  onClick
}: {
  href: string
  label: string
  icon: LucideIcon
  active: boolean
  onClick: () => void
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={[
        "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      ].join(" ")}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  )
}

export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const { data } = useSession()
  const role = data?.user?.role

  useEffect(() => {
    if (!open) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [open, onClose])

  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.adminOnly || role === "admin")
  })).filter((g) => g.items.length > 0)

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-50 md:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.button
            aria-label="Fermer le menu"
            className="absolute inset-0 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute left-0 top-0 flex h-full w-[min(86vw,360px)] flex-col gap-4 border-r bg-card p-4 shadow-xl shadow-black/10"
            initial={{ x: -24, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -24, opacity: 0 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold tracking-tight text-foreground">Spences</div>
                <div className="truncate text-xs text-muted-foreground">{data?.user?.email ?? ""}</div>
              </div>
              <button
                onClick={onClose}
                className="inline-flex items-center justify-center rounded-xl border bg-card p-2 text-muted-foreground shadow-sm shadow-black/5 hover:bg-muted"
                aria-label="Fermer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <nav className="flex flex-col gap-1">
              {groups.map((g, idx) => (
                <div key={g.label || `g-${idx}`}>
                  {g.label ? (
                    <div className="mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {g.label}
                    </div>
                  ) : null}
                  {g.items.map((i) => (
                    <DrawerLink
                      key={i.href}
                      href={i.href}
                      label={i.label}
                      icon={i.icon}
                      active={pathname === i.href || pathname.startsWith(i.href + "/")}
                      onClick={onClose}
                    />
                  ))}
                </div>
              ))}
            </nav>

            <div className="mt-auto border-t pt-3">
              <button
                onClick={() => void signOut({ callbackUrl: "/login" })}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted-foreground hover:bg-muted"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Se déconnecter
              </button>
            </div>
            <div className="pb-[env(safe-area-inset-bottom)]" />
          </motion.aside>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
