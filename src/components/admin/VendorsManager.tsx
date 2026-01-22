"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Pencil, Plus, RefreshCw, Store, Trash2 } from "lucide-react"
import { Modal } from "@/components/ui/Modal"
import { Input } from "@/components/ui/Input"
import { Checkbox } from "@/components/ui/Checkbox"
import { Button } from "@/components/ui/Button"
import { PageHeader } from "@/components/layout/PageHeader"
import { Badge } from "@/components/ui/Badge"
import { Card, CardContent } from "@/components/ui/Card"
import { Skeleton } from "@/components/ui/Skeleton"
import { Table, TableEmptyRow, Td, Th, THead, Tr } from "@/components/ui/Table"

type VendorRow = { _id: string; name: string; slug: string; isActive: boolean; createdAt: string }

async function fetchVendors() {
  const res = await fetch("/api/admin/vendors", { cache: "no-store" })
  if (!res.ok) throw new Error("Impossible de charger les fournisseurs")
  const j = (await res.json()) as { vendors: VendorRow[] }
  return j.vendors
}

function EditVendorModal({
  open,
  vendor,
  onClose,
  onSaved
}: {
  open: boolean
  vendor: VendorRow | null
  onClose: () => void
  onSaved: () => void
}) {
  const toast = useToast()
  const [name, setName] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setName(vendor?.name ?? "")
    setIsActive(vendor?.isActive ?? true)
  }, [vendor])

  async function save() {
    if (!vendor) return
    const nextName = name.trim()
    if (nextName.length < 2) {
      toast.push("error", "Nom invalide")
      return
    }
    setSaving(true)
    const res = await fetch(`/api/admin/vendors/${vendor._id}`, {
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
    toast.push("success", "Fournisseur modifié")
    onSaved()
    onClose()
  }

  const isOpen = open && Boolean(vendor)

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Modifier le fournisseur"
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
        <Checkbox label="Actif" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
      </div>
    </Modal>
  )
}

export function VendorsManager() {
  const toast = useToast()
  const [vendors, setVendors] = useState<VendorRow[]>([])
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [selected, setSelected] = useState<VendorRow | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<VendorRow | null>(null)

  async function reload() {
    setLoading(true)
    try {
      setVendors(await fetchVendors())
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

  const activeCount = useMemo(() => vendors.filter((v) => v.isActive).length, [vendors])

  async function create() {
    const n = name.trim()
    if (n.length < 2) {
      toast.push("error", "Nom invalide")
      return
    }
    setCreating(true)
    const res = await fetch("/api/admin/vendors", {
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
    toast.push("success", "Fournisseur créé")
    setName("")
    await reload()
  }

  async function doDelete() {
    if (!deleting) return
    const res = await fetch(`/api/admin/vendors/${deleting._id}`, { method: "DELETE" })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Suppression impossible")
      return
    }
    toast.push("success", "Fournisseur supprimé")
    setDeleting(null)
    await reload()
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Fournisseurs"
        description={loading ? "Chargement…" : `${vendors.length} total · ${activeCount} actifs`}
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
              placeholder="Ex: Uber"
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
                  vendors.map((v) => (
                    <Tr key={v._id}>
                      <Td className="font-light uppercase text-[12px] text-foreground leading-loose">{v.name}</Td>
                      <Td>
                        <Badge variant={v.isActive ? "success" : "muted"}>{v.isActive ? "actif" : "inactif"}</Badge>
                      </Td>
                      <Td className="text-muted-foreground">{new Date(v.createdAt).toISOString().slice(0, 10)}</Td>
                      <Td className="text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => {
                              setSelected(v)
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
                              setDeleting(v)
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

                {!loading && vendors.length === 0 ? (
                  <TableEmptyRow colSpan={4}>
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-muted text-muted-foreground">
                        <Store className="h-5 w-5" />
                      </div>
                      <div className="text-sm font-semibold text-foreground">Aucun fournisseur</div>
                      <div className="text-sm text-muted-foreground">Ajoutez un fournisseur pour faciliter la saisie.</div>
                    </div>
                  </TableEmptyRow>
                ) : null}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <EditVendorModal open={editOpen} vendor={selected} onClose={() => setEditOpen(false)} onSaved={reload} />

      <ConfirmDialog
        open={deleteOpen}
        title="Supprimer le fournisseur ?"
        description={deleting ? `“${deleting.name}” sera supprimé.` : undefined}
        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={() => void doDelete()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  )
}
