"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
import { FiltersBar } from "@/components/expenses/FiltersBar"
import { ExpenseTable } from "@/components/expenses/ExpenseTable"
import { YearlyStackedHistogram } from "@/components/charts/YearlyStackedHistogram"
import Link from "next/link"
import { Plus, RefreshCw } from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import { Select } from "@/components/ui/Select"
import { EmptyState } from "@/components/ui/EmptyState"
import { PageHeader } from "@/components/layout/PageHeader"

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
    <Select value={value} onChange={(e) => onChange(e.target.value)} label="Projet">
      <option value="">Sélectionner…</option>
      {projects.map((p) => (
        <option key={p._id} value={p._id}>
          {p.name}
        </option>
      ))}
    </Select>
  )
}

export function Dashboard() {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [projectId, setProjectId] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [refreshKey, setRefreshKey] = useState(0)
  const [includeRevenues, setIncludeRevenues] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [newProjectName, setNewProjectName] = useState("")
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    setIncludeRevenues(window.localStorage.getItem("spences.includeRevenues") === "1")
  }, [])

  useEffect(() => {
    void reloadProjects()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast])

  async function reloadProjects() {
    try {
      setProjectsLoading(true)
      const p = await fetchProjects()
      setProjects(p)
      const stored = window.localStorage.getItem("spences.projectId") || ""
      const initial = stored && p.some((x) => x._id === stored) ? stored : p[0]?._id || ""
      setProjectId((curr) => curr || initial)
    } catch {
      toast.push("error", "Impossible de charger les projets")
    } finally {
      setProjectsLoading(false)
    }
  }

  const projectName = useMemo(() => projects.find((p) => p._id === projectId)?.name || "", [projects, projectId])
  const canEditSelectedProject = useMemo(() => {
    if (!projectId) return false
    const level = projects.find((p) => p._id === projectId)?.permissionLevel ?? null
    return level === "editor" || level === null
  }, [projects, projectId])
  const year = useMemo(() => {
    const base = from || to
    if (!base) return new Date().getFullYear()
    const n = Number(base.slice(0, 4))
    return Number.isFinite(n) && n >= 2000 ? n : new Date().getFullYear()
  }, [from, to])

  function onChangeProject(next: string) {
    setProjectId(next)
    window.localStorage.setItem("spences.projectId", next)
    setRefreshKey((k) => k + 1)
  }

  function onChangeIncludeRevenues(next: boolean) {
    setIncludeRevenues(next)
    window.localStorage.setItem("spences.includeRevenues", next ? "1" : "0")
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
        <PageHeader
          title="Dashboard"
          description={projectName ? `Projet sélectionné : ${projectName}` : "Sélectionnez un projet pour afficher vos dépenses."}
          actions={
            <>
              {canEditSelectedProject ? (
                <Link
                  href="/depenses/new"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/10 transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Plus className="h-4 w-4" />
                  Nouvelle dépense
                </Link>
              ) : (
                <span
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground opacity-60"
                  title="Permission editor requise"
                >
                  <Plus className="h-4 w-4" />
                  Nouvelle dépense
                </span>
              )}
              <Button variant="secondary" onClick={() => void reloadProjects()}>
                <RefreshCw className="h-4 w-4" />
                Recharger
              </Button>
            </>
          }
        />

        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <CardTitle>{includeRevenues ? "Dépenses et recettes" : "Dépenses"}</CardTitle>
              <div className="mt-1 text-sm text-muted-foreground">
                Filtrez par période et gérez les projets.
              </div>
            </div>
            <Button variant="secondary" onClick={() => setCreateOpen(true)}>
              Nouveau projet
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {projectsLoading ? (
              <div className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground">Chargement des projets…</div>
            ) : projects.length === 0 ? (
              <EmptyState
                title="Aucun projet"
                description="Créez votre premier projet pour commencer à saisir des dépenses."
                action={
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus className="h-4 w-4" />
                    Créer un projet
                  </Button>
                }
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(320px,420px)_1fr] lg:items-end">
                <ProjectSelect projects={projects} value={projectId} onChange={onChangeProject} />
                <FiltersBar
                  from={from}
                  to={to}
                  includeRevenues={includeRevenues}
                  onChangeFrom={setFrom}
                  onChangeTo={setTo}
                  onChangeIncludeRevenues={onChangeIncludeRevenues}
                  onRefresh={() => setRefreshKey((k) => k + 1)}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {includeRevenues && projectId ? (
          <Card>
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <CardTitle>Résultats mensuels</CardTitle>
                <div className="mt-1 text-sm text-muted-foreground">Recettes et dépenses cumulées par mois.</div>
              </div>
              <div className="shrink-0 text-5xl font-semibold leading-none text-muted-foreground/70 sm:text-6xl">
                {year}
              </div>
            </CardHeader>
            <CardContent>
              <YearlyStackedHistogram projectId={projectId} year={year} refreshKey={refreshKey} />
            </CardContent>
          </Card>
        ) : null}

        <Card>
          <ExpenseTable
            projectId={projectId}
            from={from}
            to={to}
            refreshKey={refreshKey}
            includeRevenues={includeRevenues}
            canEdit={canEditSelectedProject}
          />
        </Card>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Créer un projet"
        description="Le créateur devient editor sur le projet."
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Annuler
            </Button>
            <Button loading={creating} onClick={() => void createProject()}>
              Créer
            </Button>
          </div>
        }
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void createProject()
          }}
          className="flex flex-col gap-3"
        >
          <Input
            label="Nom"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            placeholder="Ex: Client ACME"
            autoFocus
            required
          />
        </form>
      </Modal>
    </MotionWrapper>
  )
}
