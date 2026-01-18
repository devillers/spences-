"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"

type Project = { _id: string; name: string; slug: string }
type User = {
  _id: string
  name?: string
  email: string
  status: string
  role: string
  projectPermissions: Array<{ projectId: string; level: "viewer" | "viewer_plus" | "editor" }>
}

export function PermissionsManager() {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [selectedUserId, setSelectedUserId] = useState<string>("")
  const [loading, setLoading] = useState(false)

  async function reload() {
    setLoading(true)
    const res = await fetch("/api/admin/permissions", { cache: "no-store" })
    setLoading(false)
    if (!res.ok) {
      toast.push("error", "Impossible de charger les permissions")
      return
    }
    const j = (await res.json()) as { projects: Project[]; users: User[] }
    setProjects(j.projects)
    setUsers(j.users)
    if (!selectedUserId) setSelectedUserId(j.users[0]?._id || "")
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selected = useMemo(() => users.find((u) => u._id === selectedUserId) || null, [users, selectedUserId])

  function levelFor(projectId: string) {
    return selected?.projectPermissions.find((p) => p.projectId.toString() === projectId)?.level ?? "none"
  }

  async function setLevel(projectId: string, level: string) {
    if (!selected) return
    const res = await fetch("/api/admin/permissions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: selected._id, projectId, level })
    })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Update impossible")
      return
    }
    toast.push("success", "Permission mise à jour")
    await reload()
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="rounded-2xl border bg-white p-6">
        <h1 className="text-lg font-semibold">Permissions par projet</h1>
        <p className="mt-1 text-sm text-zinc-600">Attribuez viewer / viewer_plus / editor.</p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200 sm:w-[420px]"
          >
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {(u.name ? `${u.name} · ` : "") + u.email} ({u.status})
              </option>
            ))}
          </select>
          <button onClick={reload} className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50">
            {loading ? "Chargement..." : "Rafraîchir"}
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-zinc-50 text-xs text-zinc-600">
              <tr>
                <th className="px-3 py-2">Projet</th>
                <th className="px-3 py-2">Niveau</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p._id} className="border-b last:border-b-0">
                  <td className="px-3 py-2">{p.name}</td>
                  <td className="px-3 py-2">
                    <select
                      value={levelFor(p._id)}
                      onChange={(e) => setLevel(p._id, e.target.value)}
                      className="rounded-lg border bg-white px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
                    >
                      <option value="none">none</option>
                      <option value="viewer">viewer</option>
                      <option value="viewer_plus">viewer_plus</option>
                      <option value="editor">editor</option>
                    </select>
                  </td>
                </tr>
              ))}
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={2} className="px-3 py-8 text-center text-sm text-zinc-500">
                    Aucun projet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

