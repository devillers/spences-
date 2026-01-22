"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Pencil, Plus, RefreshCw, Tags, Trash2 } from "lucide-react"
import { Modal } from "@/components/ui/Modal"
import { Input } from "@/components/ui/Input"
import { Checkbox } from "@/components/ui/Checkbox"
import { Button } from "@/components/ui/Button"
import { PageHeader } from "@/components/layout/PageHeader"
import { Badge } from "@/components/ui/Badge"
import { Card, CardContent } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import { Table, TableEmptyRow, Td, Th, THead, Tr } from "@/components/ui/Table"

type CategoryRow = { _id: string; name: string; slug: string; isActive: boolean; createdAt: string }

async function fetchCategories() {
  const res = await fetch("/api/admin/categories", { cache: "no-store" })
  if (!res.ok) throw new Error("Impossible de charger les catégories")
  const j = (await res.json()) as { categories: CategoryRow[] }
  return j.categories
}

function EditCategoryModal({
  open,
  category,
  onClose,
  onSaved
}: {
  open: boolean
  category: CategoryRow | null
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(category?.name ?? "")
    setIsActive(category?.isActive ?? true)
  }, [category])

  async function save() {
    if (!category) return
    const nextName = name.trim()
    if (nextName.length < 2) {
      toast.push("error", "Nom invalide")
      return
    }
    setSaving(true)
    const res = await fetch(`/api/admin/categories/${category._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nextName, isActive })
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Modification impossible")
      return
    }
    toast.push("success", "Catégorie modifiée")
    onSaved()
    onClose()
  }

  const isOpen = open && Boolean(category)

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Modifier la catégorie"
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
      <div className="flex flex-col gap-3">
        <Input label="Nom" value={name} onChange={(e) => setName(e.target.value)} required />
        <Checkbox label="Active" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
      </div>
    </Modal>
  )
}

export function CategoriesManager() {
  const toast = useToast()
  const [categories, setCategories] = useState<CategoryRow[]>([])
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [selected, setSelected] = useState<CategoryRow | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<CategoryRow | null>(null)

  async function reload() {
    setLoading(true)
    try {
      setCategories(await fetchCategories())
    } catch (e) {
      toast.push("error", e instanceof Error ? e.message : "Erreur")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const activeCount = useMemo(() => categories.filter((c) => c.isActive).length, [categories])

  async function create() {
    const n = name.trim()
    if (n.length < 2) {
      toast.push("error", "Nom invalide")
      return
    }
    setCreating(true)
    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: n })
    })
    setCreating(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Création impossible")
      return
    }
    toast.push("success", "Catégorie créée")
    setName("")
    await reload()
  }

  async function doDelete() {
    if (!deleting) return
    const res = await fetch(`/api/admin/categories/${deleting._id}`, { method: "DELETE" })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Suppression impossible")
      return
    }
    toast.push("success", "Catégorie supprimée")
    setDeleting(null)
    await reload()
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Catégories"
        description={loading ? "Chargement…" : `${categories.length} total · ${activeCount} actives`}
        actions={
          <Button variant="secondary" onClick={() => void reload()} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            Rafraîchir
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4 py-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Input
              label=""
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Déjeuner"
            />
            <Button loading={creating} onClick={() => void create()}>
              <Plus className="h-4 w-4" />
              Ajouter
            </Button>
          </div>

          <div className="overflow-x-auto">
            <Table>
              <THead sticky className="border-b">
                <tr>
                  <Th>Nom</Th>
                  <Th>Statut</Th>
                  <Th>Créé le</Th>
                  <Th className="text-right"></Th>
                </tr>
              </THead>
              <tbody>
                {loading ? (
                  <>
                    {[0, 1, 2, 3].map((k) => (
                      <Tr key={k}>
                        <Td><Skeleton className="h-4 w-44" /></Td>
                        <Td><Skeleton className="h-5 w-20 rounded-full" /></Td>
                        <Td><Skeleton className="h-4 w-24" /></Td>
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
                  categories.map((c) => (
                    <Tr key={c._id}>
                      <Td className="font-light uppercase text-[12px] text-foreground leading-loose">{c.name}</Td>
                      <Td>
                        <Badge variant={c.isActive ? "success" : "muted"}>{c.isActive ? "active" : "inactive"}</Badge>
                      </Td>
                      <Td className="text-muted-foreground">{new Date(c.createdAt).toISOString().slice(0, 10)}</Td>
                      <Td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => {
                              setSelected(c)
                              setEditOpen(true)
                            }}
                            aria-label="Modifier"
                            title="Modifier"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="danger"
                            size="icon"
                            onClick={() => {
                              setDeleting(c)
                              setDeleteOpen(true)
                            }}
                            aria-label="Supprimer"
                            title="Supprimer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </Td>
                    </Tr>
                  ))
                )}

                {!loading && categories.length === 0 ? (
                  <TableEmptyRow colSpan={4}>
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-muted text-muted-foreground">
                        <Tags className="h-5 w-5" />
                      </div>
                      <div className="text-sm font-semibold text-foreground">Aucune catégorie</div>
                      <div className="text-sm text-muted-foreground">Ajoutez une catégorie pour faciliter la saisie.</div>
                    </div>
                  </TableEmptyRow>
                ) : null}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <EditCategoryModal
        open={editOpen}
        category={selected}
        onClose={() => setEditOpen(false)}
        onSaved={reload}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Supprimer la catégorie ?"
        description={deleting ? `“${deleting.name}” sera supprimée.` : undefined}
        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={() => void doDelete()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  )
}
