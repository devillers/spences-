"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"
import type { LucideIcon } from "lucide-react"
import { NAV_GROUPS } from "@/components/layout/nav"

function NavItem({ href, label, icon: Icon }: { href: string; label: string; icon: LucideIcon }) {
  const pathname = usePathname()
  const active = pathname === href || pathname.startsWith(href + "/")
  return (
    <Link
      href={href}
      className={[
        "flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      ].join(" ")}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </Link>
  )
}

export function Sidebar() {
  const { data } = useSession()
  const role = data?.user?.role

  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    items: g.items.filter((i) => !i.adminOnly || role === "admin")
  })).filter((g) => g.items.length > 0)

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-card/70 backdrop-blur supports-[backdrop-filter]:bg-card/60 md:flex md:flex-col">
      <div className="flex h-14 items-center gap-2 px-4">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-xs font-semibold text-primary">
          S
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold tracking-tight text-foreground">Expenses</div>
          <div className="truncate text-xs text-muted-foreground">Gestion de dépenses</div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-3 px-3 pb-4">
        {groups.map((g, idx) => (
          <div key={g.label || `g-${idx}`} className="flex flex-col gap-1">
            {g.label ? (
              <div className="mt-2 px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {g.label}
              </div>
            ) : null}
            {g.items.map((i) => (
              <NavItem key={i.href} href={i.href} label={i.label} icon={i.icon} />
            ))}
          </div>
        ))}
      </nav>

      <div className="border-t px-4 py-3">
        <div className="text-xs text-muted-foreground">v0.1 · thème clair</div>
      </div>
    </aside>
  )
}
