"use client"

import { useEffect, useMemo, useState } from "react"
import { useSession } from "next-auth/react"
import { Folder, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react"
import { useToast } from "@/components/shared/Toast"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { PageHeader } from "@/components/layout/PageHeader"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Card, CardContent } from "@/components/ui/Card"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import { Skeleton } from "@/components/ui/Skeleton"
import { Table, TableEmptyRow, Td, Th, THead, Tr } from "@/components/ui/Table"

type ProjectRow = {
  _id: string
  name: string
  slug: string
  createdAt: string
  createdBy: string
  permissionLevel?: string | null
}

async function fetchProjects() {
  const res = await fetch("/api/projects", { cache: "no-store" })
  if (!res.ok) throw new Error("Impossible de charger les projets")
  const j = (await res.json()) as { projects: ProjectRow[] }
  return j.projects
}

function EditProjectModal({
  open,
  project,
  onClose,
  onSaved
}: {
  open: boolean
  project: ProjectRow | null
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(project?.name ?? "")
  }, [project])

  async function save() {
    if (!project) return
    const nextName = name.trim()
    if (nextName.length < 2) {
      toast.push("error", "Nom invalide")
      return
    }
    setSaving(true)
    const res = await fetch(`/api/projects/${project._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nextName })
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Modification impossible")
      return
    }
    toast.push("success", "Projet modifié")
    onSaved()
    onClose()
  }

  const isOpen = open && Boolean(project)

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Modifier le projet"
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button loading={saving} onClick={() => void save()}>
            Enregistrer
          </Button>
        </div>
      }
    >
      <Input label="Nom" value={name} onChange={(e) => setName(e.target.value)} required />
    </Modal>
  )
}

function CreateProjectModal({
  open,
  onClose,
  onCreated
}: {
  open: boolean
  onClose: () => void
  onCreated: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)

  async function create() {
    const nextName = name.trim()
    if (nextName.length < 2) {
      toast.push("error", "Nom invalide")
      return
    }
    setCreating(true)
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nextName })
    })
    setCreating(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Création impossible")
      return
    }
    toast.push("success", "Projet créé")
    setName("")
    onCreated()
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Créer un projet"
      description="Le créateur devient editor sur le projet."
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button loading={creating} onClick={() => void create()}>
            Créer
          </Button>
        </div>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void create()
        }}
        className="flex flex-col gap-3"
      >
        <Input label="Nom" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex: Client ACME" autoFocus required />
      </form>
    </Modal>
  )
}

function getPermissionBadge(level: string | null | undefined, isAdmin: boolean) {
  if (isAdmin) return { label: "admin", variant: "brand-3" as const }
  if (!level) return { label: "—", variant: "muted" as const }
  if (level === "viewer") return { label: "viewer", variant: "muted" as const }
  return { label: "editor", variant: "brand-4" as const }
}

export function ProjectsManager() {
  const toast = useToast()
  const { data } = useSession()
  const role = data?.user?.role
  const userId = data?.user?.id
  const isAdmin = role === "admin"

  const [projects, setProjects] = useState<ProjectRow[]>([])
  const [loading, setLoading] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [selected, setSelected] = useState<ProjectRow | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<ProjectRow | null>(null)

  async function reload() {
    setLoading(true)
    try {
      setProjects(await fetchProjects())
    } catch (e) {
      toast.push("error", e instanceof Error ? e.message : "Erreur")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const canEditProject = useMemo(() => {
    return (p: ProjectRow) => isAdmin || p.permissionLevel === "editor" || p.createdBy === userId
  }, [isAdmin, userId])

  const canDeleteProject = useMemo(() => {
    return (p: ProjectRow) => isAdmin || p.createdBy === userId
  }, [isAdmin, userId])

  async function doDelete() {
    if (!deleting) return
    const res = await fetch(`/api/projects/${deleting._id}`, { method: "DELETE" })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string; code?: string } | null
      const msg =
        j?.code === "PROJECT_NOT_EMPTY"
          ? "Projet non vide : supprimez d’abord les dépenses/recettes."
          : j?.error || "Suppression impossible"
      toast.push("error", msg)
      return
    }
    toast.push("success", "Projet supprimé")
    setDeleting(null)
    await reload()
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Projet"
        description={loading ? "Chargement…" : `${projects.length} projet(s)`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => void reload()} loading={loading}>
              <RefreshCw className="h-4 w-4" />
              Rafraîchir
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Nouveau
            </Button>
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="overflow-x-auto">
            <Table>
              <THead sticky className="border-b">
                <tr>
                  <Th>Nom</Th>
                  <Th className="hidden lg:table-cell">Slug</Th>
                  <Th>Permission</Th>
                  <Th className="hidden sm:table-cell">Créé le</Th>
                  <Th className="text-right"></Th>
                </tr>
              </THead>
              <tbody>
                {loading ? (
                  <>
                    {[0, 1, 2, 3].map((k) => (
                      <Tr key={k}>
                        <Td>
                          <Skeleton className="h-4 w-56" />
                        </Td>
                        <Td className="hidden lg:table-cell">
                          <Skeleton className="h-4 w-40" />
                        </Td>
                        <Td>
                          <Skeleton className="h-5 w-20 rounded-full" />
                        </Td>
                        <Td className="hidden sm:table-cell">
                          <Skeleton className="h-4 w-24" />
                        </Td>
                        <Td className="text-right">
                          <div className="inline-flex items-center gap-2">
                            <Skeleton className="h-10 w-10" />
                            <Skeleton className="h-10 w-10" />
                          </div>
                        </Td>
                      </Tr>
                    ))}
                  </>
                ) : (
                  projects.map((p) => {
                    const badge = getPermissionBadge(p.permissionLevel, isAdmin)
                    const canEdit = canEditProject(p)
                    const canDelete = canDeleteProject(p)
                    return (
                      <Tr key={p._id}>
                        <Td className="font-medium text-foreground">{p.name}</Td>
                        <Td className="hidden font-mono text-xs text-muted-foreground lg:table-cell">{p.slug}</Td>
                        <Td>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </Td>
                        <Td className="hidden text-muted-foreground sm:table-cell">
                          {new Date(p.createdAt).toISOString().slice(0, 10)}
                        </Td>
                        <Td className="text-right">
                          <div className="inline-flex items-center gap-2">
                            {canEdit ? (
                              <Button
                                variant="secondary"
                                size="icon"
                                onClick={() => {
                                  setSelected(p)
                                  setEditOpen(true)
                                }}
                                aria-label="Modifier"
                                title="Modifier"
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                            ) : null}
                            {canDelete ? (
                              <Button
                                variant="danger"
                                size="icon"
                                onClick={() => {
                                  setDeleting(p)
                                  setDeleteOpen(true)
                                }}
                                aria-label="Supprimer"
                                title="Supprimer"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            ) : null}
                          </div>
                        </Td>
                      </Tr>
                    )
                  })
                )}

                {!loading && projects.length === 0 ? (
                  <TableEmptyRow colSpan={5}>
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-muted text-muted-foreground">
                        <Folder className="h-5 w-5" />
                      </div>
                      <div className="text-sm font-semibold text-foreground">Aucun projet</div>
                      <div className="text-sm text-muted-foreground">Créez un projet pour commencer.</div>
                    </div>
                  </TableEmptyRow>
                ) : null}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => void reload()}
      />

      <EditProjectModal
        open={editOpen}
        project={selected}
        onClose={() => setEditOpen(false)}
        onSaved={() => void reload()}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Supprimer le projet ?"
        description={deleting ? `“${deleting.name}” sera supprimé.` : undefined}
        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={() => void doDelete()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  )
}
