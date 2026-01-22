"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Plus, HandCoins, Shield } from "lucide-react"
import { useSession } from "next-auth/react"

function Item({
  href,
  label,
  icon: Icon,
  active
}: {
  href: string
  label: string
  icon: typeof LayoutDashboard
  active: boolean
}) {
  return (
    <Link
      href={href}
      className={[
        "flex flex-1 flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-xs font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        active ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      ].join(" ")}
      aria-current={active ? "page" : undefined}
    >
      <Icon className="h-4 w-4" />
      <span className="truncate">{label}</span>
    </Link>
  )
}

export function MobileBottomNav() {
  const pathname = usePathname()
  const { data } = useSession()
  const isAdmin = data?.user?.role === "admin"

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/85 px-3 py-2 backdrop-blur supports-[backdrop-filter]:bg-card/70 md:hidden">
      <nav className="mx-auto flex w-full max-w-lg items-center gap-2">
        <Item href="/dashboard" label="Dashboard" icon={LayoutDashboard} active={pathname === "/dashboard"} />
        <Item href="/depenses/new" label="Dépense" icon={Plus} active={pathname.startsWith("/depenses")} />
        <Item href="/recettes/guests" label="Recettes" icon={HandCoins} active={pathname.startsWith("/recettes")} />
        {isAdmin ? (
          <Item href="/admin/dashboard" label="Admin" icon={Shield} active={pathname.startsWith("/admin")} />
        ) : null}
      </nav>
      <div className="h-[env(safe-area-inset-bottom)]" />
    </div>
  )
}

