"use client"

import { useSession } from "next-auth/react"
import { Menu, Search } from "lucide-react"
import { UserMenu } from "@/components/layout/UserMenu"

export function Topbar({ onOpenMenu }: { onOpenMenu?: () => void }) {
  const { data } = useSession()
  const user = data?.user

  return (
    <header className="sticky top-0 z-40 flex py-5 items-center justify-between gap-3 border-b bg-card/80 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/70 sm:px-4">
      <div className="flex min-w-0 items-center gap-2 ">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex items-center justify-center rounded-xl border bg-card p-2 text-muted-foreground shadow-sm shadow-black/5 hover:bg-muted md:hidden"
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="min-w-0 ml-5">
          <div className="truncate text-3xl uppercase font-thin tracking-tight">Expenses</div>
          <div className="truncate text-xs text-white text-center max-w-14 font-bold bg-red-400 uppercase rounded-lg">{user?.role === "admin" ? "admin" : "user"}</div>
        </div>
      </div>

      <div className="hidden max-w-lg flex-1 px-4 md:block">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            className="h-10 w-full rounded-xl border bg-card pl-9 pr-3 text-sm text-foreground shadow-sm shadow-black/5 outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary/15"
            placeholder="Rechercher…"
            aria-label="Rechercher"
          />
        </div>
      </div>

      <UserMenu />
    </header>
  )
}
