"use client"

import { signOut, useSession } from "next-auth/react"

export function Topbar() {
  const { data } = useSession()
  const user = data?.user

  return (
    <header className="flex h-16 items-center justify-between gap-3 border-b bg-white px-4">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium">{user?.email ?? ""}</div>
        <div className="text-xs text-zinc-500">
          {user?.role === "admin" ? "admin" : "user"} · {user?.status ?? ""}
        </div>
      </div>
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50"
      >
        Se déconnecter
      </button>
    </header>
  )
}

