"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ApproveUserModal } from "@/components/admin/ApproveUserModal"

type UserRow = { _id: string; name?: string; email: string; status: string; role: string; createdAt: string }

export function PendingUsersTable() {
  const toast = useToast()
  const [pending, setPending] = useState<UserRow[]>([])
  const [all, setAll] = useState<UserRow[]>([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<UserRow | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  async function reload() {
    setLoading(true)
    const res = await fetch("/api/admin/users", { cache: "no-store" })
    setLoading(false)
    if (!res.ok) {
      toast.push("error", "Impossible de charger les users")
      return
    }
    const j = (await res.json()) as { pendingUsers: UserRow[]; allUsers: UserRow[] }
    setPending(j.pendingUsers)
    setAll(j.allUsers)
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const pendingCount = pending.length
  const approvedCount = useMemo(() => all.filter((u) => u.status === "approved").length, [all])

  async function setApproval(userId: string, status: "approved" | "rejected") {
    const res = await fetch(`/api/admin/users/${userId}/approve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status })
    })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Action impossible")
      return
    }
    toast.push("success", status === "approved" ? "Compte approuvé" : "Compte refusé")
    await reload()
  }

  return (
    <div className="rounded-2xl border bg-white p-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <div className="text-sm font-semibold">Demandes de comptes</div>
          <div className="text-sm text-zinc-600">
            {loading ? "Chargement..." : `${pendingCount} pending · ${approvedCount} approved`}
          </div>
        </div>
        <button onClick={reload} className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50">
          Rafraîchir
        </button>
      </div>

      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-zinc-50 text-xs text-zinc-600">
            <tr>
              <th className="px-3 py-2">Nom</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Créé le</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {pending.map((u) => (
              <tr key={u._id} className="border-b last:border-b-0">
                <td className="px-3 py-2">{u.name || "-"}</td>
                <td className="px-3 py-2">{u.email}</td>
                <td className="px-3 py-2">{new Date(u.createdAt).toISOString().slice(0, 10)}</td>
                <td className="px-3 py-2 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => {
                        setSelected(u)
                        setModalOpen(true)
                      }}
                      className="rounded-lg border px-2 py-1 text-xs hover:bg-zinc-50"
                    >
                      Ouvrir
                    </button>
                    <button
                      onClick={() => setApproval(u._id, "rejected")}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs text-rose-700 hover:bg-rose-100"
                    >
                      Refuser
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!loading && pending.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-sm text-zinc-500">
                  Aucune demande en attente.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <ApproveUserModal
        open={modalOpen}
        user={selected}
        onClose={() => setModalOpen(false)}
        onApprove={() => selected && setApproval(selected._id, "approved")}
        onReject={() => selected && setApproval(selected._id, "rejected")}
      />
    </div>
  )
}

