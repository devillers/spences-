"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSession } from "next-auth/react"

function NavItem({ href, label }: { href: string; label: string }) {
  const pathname = usePathname()
  const active = pathname === href || pathname.startsWith(href + "/")
  return (
    <Link
      href={href}
      className={[
        "rounded-lg px-3 py-2 text-sm transition",
        active ? "bg-zinc-900 text-white" : "text-zinc-700 hover:bg-zinc-100"
      ].join(" ")}
    >
      {label}
    </Link>
  )
}

export function Sidebar() {
  const { data } = useSession()
  const role = data?.user?.role

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-white md:block">
      <div className="flex h-16 items-center px-4">
        <div className="text-sm font-semibold tracking-wide">Spences</div>
      </div>
      <nav className="flex flex-col gap-1 px-3 pb-4">
        <NavItem href="/dashboard" label="Dashboard" />
        <NavItem href="/depenses/new" label="Nouvelle dépense" />
        {role === "admin" ? (
          <>
            <div className="mt-3 px-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">Admin</div>
            <NavItem href="/admin/dashboard" label="Admin dashboard" />
            <NavItem href="/admin/permissions" label="Permissions" />
          </>
        ) : null}
      </nav>
    </aside>
  )
}

