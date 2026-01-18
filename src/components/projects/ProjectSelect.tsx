"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
import { FiltersBar } from "@/components/expenses/FiltersBar"
import { ExpenseTable } from "@/components/expenses/ExpenseTable"
import Link from "next/link"
import { AnimatePresence, motion } from "framer-motion"
import { useEffect, useMemo, useState } from "react"

type Project = { _id: string; name: string; slug: string; permissionLevel?: string | null }

async function fetchProjects() {
  const res = await fetch("/api/projects", { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load projects")
  const j = (await res.json()) as { projects: Project[] }
  return j.projects
}

export function ProjectSelect({
  projects,
  value,
  onChange
}: {
  projects: Project[]
  value: string
  onChange: (projectId: string) => void
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200 sm:w-[420px]"
    >
      <option value="">Sélectionner un projet…</option>
      {projects.map((p) => (
        <option key={p._id} value={p._id}>
          {p.name}
        </option>
      ))}
    </select>
  )
}

export function Dashboard() {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [projectId, setProjectId] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)
  const [newProjectName, setNewProjectName] = useState("")
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    void reloadProjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast])

  async function reloadProjects() {
    try {
      const p = await fetchProjects()
      setProjects(p)
      const stored = window.localStorage.getItem("spences.projectId") || ""
      const initial = stored && p.some((x) => x._id === stored) ? stored : p[0]?._id || ""
      setProjectId((curr) => curr || initial)
    } catch {
      toast.push("error", "Impossible de charger les projets")
    }
  }

  const projectName = useMemo(() => projects.find((p) => p._id === projectId)?.name || "", [projects, projectId])

  function onChangeProject(next: string) {
    setProjectId(next)
    window.localStorage.setItem("spences.projectId", next)
    setRefreshKey((k) => k + 1)
  }

  async function createProject() {
    const name = newProjectName.trim()
    if (name.length < 2) {
      toast.push("error", "Nom de projet invalide")
      return
    }
    setCreating(true)
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name })
    })
    setCreating(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Création impossible")
      return
    }
    const j = (await res.json()) as { project: { _id: string } }
    toast.push("success", "Projet créé")
    setCreateOpen(false)
    setNewProjectName("")
    await reloadProjects()
    onChangeProject(j.project._id)
  }

  return (
    <MotionWrapper>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 rounded-2xl border bg-white p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <div className="text-base font-semibold">Dépenses</div>
              <div className="text-sm text-zinc-600">
                {projectName ? `Projet: ${projectName}` : "Sélectionnez un projet pour afficher vos dépenses."}
              </div>
            </div>
            <Link
              href="/depenses/new"
              className="inline-flex items-center justify-center rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Nouvelle dépense
            </Link>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <ProjectSelect projects={projects} value={projectId} onChange={onChangeProject} />
            <button
              onClick={() => setCreateOpen(true)}
              className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50"
            >
              Nouveau projet
            </button>
          </div>
          <FiltersBar from={from} to={to} onChangeFrom={setFrom} onChangeTo={setTo} onRefresh={() => setRefreshKey((k) => k + 1)} />
        </div>

        <div className="rounded-2xl border bg-white">
          <ExpenseTable projectId={projectId} from={from} to={to} refreshKey={refreshKey} />
        </div>
      </div>

      <AnimatePresence>
        {createOpen ? (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={() => setCreateOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.18 }}
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl border bg-white p-5 shadow-lg"
            >
              <div className="text-base font-semibold">Créer un projet</div>
              <div className="mt-1 text-sm text-zinc-600">Le créateur devient editor sur le projet.</div>
              <label className="mt-4 block text-sm">
                <div className="mb-1 text-zinc-700">Nom</div>
                <input
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
                  placeholder="Ex: Client ACME"
                />
              </label>
              <div className="mt-4 flex justify-end gap-2">
                <button onClick={() => setCreateOpen(false)} className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50">
                  Annuler
                </button>
                <button
                  disabled={creating}
                  onClick={createProject}
                  className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white hover:bg-zinc-800 disabled:opacity-60"
                >
                  {creating ? "Création..." : "Créer"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </MotionWrapper>
  )
}
