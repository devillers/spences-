"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"

type Project = { _id: string; name: string }

export function AdminExports() {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")

  useEffect(() => {
    fetch("/api/projects", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("projects"))))
      .then((j: { projects: Project[] }) => setProjects(j.projects))
      .catch(() => toast.push("error", "Impossible de charger les projets"))
  }, [toast])

  const href = useMemo(() => {
    const params = new URLSearchParams()
    if (projectId) params.set("projectId", projectId)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    return `/api/admin/exports/expenses.csv?${params.toString()}`
  }, [projectId, from, to])

  return (
    <div className="rounded-2xl border bg-white p-4">
      <div className="text-sm font-semibold">Export CSV (admin)</div>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-4">
        <label className="text-sm sm:col-span-2">
          <div className="mb-1 text-zinc-700">Projet (optionnel)</div>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          >
            <option value="">Tous</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Du</div>
          <input
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            type="date"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Au</div>
          <input
            value={to}
            onChange={(e) => setTo(e.target.value)}
            type="date"
            className="w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
      </div>
      <div className="mt-3 flex justify-end">
        <a
          className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
          href={href}
        >
          Télécharger CSV
        </a>
      </div>
    </div>
  )
}

