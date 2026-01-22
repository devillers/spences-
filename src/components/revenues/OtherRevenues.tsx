"use client"

import { AnimatePresence, motion } from "framer-motion"
import { Pencil, Plus, Trash2, Wallet } from "lucide-react"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useSession } from "next-auth/react"
import { useToast } from "@/components/shared/Toast"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { ConfirmDialog } from "@/components/shared/ConfirmDialog"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Modal } from "@/components/ui/Modal"
import { Select } from "@/components/ui/Select"
import { Table, TableEmptyRow, Td, Th, THead } from "@/components/ui/Table"
import { EmptyState } from "@/components/ui/EmptyState"

type Project = { _id: string; name: string; permissionLevel?: string | null }

type OtherRevenue = {
  _id: string
  projectId: string
  createdBy: string
  label: string
  date: string
  paymentMethod?: string
  amountTTC: number
  createdAt: string
}

type LegacyOtherRevenue = {
  id: string
  label: string
  date: string
  paymentMethod: string
  amountTTC: number
}

const LEGACY_STORAGE_KEY = "spences.otherRevenues.v1"
const STORAGE_PROJECT_ID_KEY = "spences.projectId"
const VAT_RATE = 0.2
const VAT_RATE_PERCENT = 20
const PAYMENT_METHODS = ["CB", "Espèces", "Virement", "Chèque", "Prélèvement", "PayPal"] as const

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null
}

function parseLegacyRevenues(raw: string): LegacyOtherRevenue[] {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter(isRecord)
      .map((x) => ({
        id: typeof x.id === "string" ? x.id : "",
        label: typeof x.label === "string" ? x.label : "",
        date: typeof x.date === "string" ? x.date : "",
        paymentMethod: typeof x.paymentMethod === "string" ? x.paymentMethod : "",
        amountTTC: typeof x.amountTTC === "number" ? x.amountTTC : Number.NaN
      }))
      .filter((x) => x.id && x.label && x.date && x.paymentMethod && !Number.isNaN(x.amountTTC) && x.amountTTC > 0)
  } catch {
    return []
  }
}

function computeParts(amountTTC: number) {
  const ttc = round2(amountTTC)
  const ht = round2(ttc / (1 + VAT_RATE))
  const vat = round2(ttc - ht)
  return { ht, vat, ttc }
}

function formatDate(value: string) {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toISOString().slice(0, 10)
}

async function fetchProjects() {
  const res = await fetch("/api/projects", { cache: "no-store" })
  if (!res.ok) throw new Error("Failed to load projects")
  const j = (await res.json()) as { projects: Project[] }
  return j.projects
}

async function fetchRevenues(projectId: string) {
  const params = new URLSearchParams()
  params.set("projectId", projectId)
  const res = await fetch(`/api/revenues?${params.toString()}`, { cache: "no-store" })
  if (!res.ok) {
    const j = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(j?.error || "Failed to load revenues")
  }
  const j = (await res.json()) as { revenues: OtherRevenue[] }
  return j.revenues
}

export function OtherRevenues() {
  const toast = useToast()
  const { data } = useSession()
  const isAdmin = data?.user?.role === "admin"
  const [items, setItems] = useState<OtherRevenue[]>([])
  const [itemsLoading, setItemsLoading] = useState(false)

  const [projects, setProjects] = useState<Project[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [projectId, setProjectId] = useState("")
  const [migrationChecked, setMigrationChecked] = useState(false)

  const [label, setLabel] = useState("")
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0])
  const [amountTTC, setAmountTTC] = useState<number>(0)
  const [saving, setSaving] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<OtherRevenue | null>(null)

  const [editOpen, setEditOpen] = useState(false)
  const [editing, setEditing] = useState<OtherRevenue | null>(null)
  const [editLabel, setEditLabel] = useState("")
  const [editDate, setEditDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [editPaymentMethod, setEditPaymentMethod] = useState<string>(PAYMENT_METHODS[0])
  const [editAmountTTC, setEditAmountTTC] = useState<number>(0)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    try {
      setProjectId(window.localStorage.getItem(STORAGE_PROJECT_ID_KEY) || "")
    } catch {
      // ignore
    }
  }, [])

  const canWrite = useMemo(() => {
    if (isAdmin) return true
    const level = projects.find((p) => p._id === projectId)?.permissionLevel ?? null
    return level === "editor"
  }, [isAdmin, projects, projectId])

  useEffect(() => {
    if (canWrite) return
    setEditOpen(false)
    setEditing(null)
    setDeleteOpen(false)
    setDeleting(null)
  }, [canWrite])

  useEffect(() => {
    void (async () => {
      try {
        setProjectsLoading(true)
        const p = await fetchProjects()
        setProjects(p)
        setProjectId((curr) => {
          const stored = window.localStorage.getItem(STORAGE_PROJECT_ID_KEY) || ""
          const initial = stored && p.some((x) => x._id === stored) ? stored : p[0]?._id || ""
          return curr || initial
        })
      } catch {
        toast.push("error", "Impossible de charger les projets")
      } finally {
        setProjectsLoading(false)
      }
    })()
  }, [toast])

  const reload = useCallback(() => {
    if (!projectId) {
      setItems([])
      return Promise.resolve()
    }
    setItemsLoading(true)
    return fetchRevenues(projectId)
      .then(setItems)
      .catch((e: unknown) => {
        const message = e instanceof Error ? e.message : "Erreur"
        toast.push("error", message)
      })
      .finally(() => setItemsLoading(false))
  }, [projectId, toast])

  useEffect(() => {
    void reload()
  }, [reload])

  useEffect(() => {
    if (!projectId || migrationChecked) return
    setMigrationChecked(true)
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return

    const legacy = parseLegacyRevenues(raw)
    if (legacy.length === 0) return

    void (async () => {
      try {
        let imported = 0
        const failed: LegacyOtherRevenue[] = []
        for (const x of legacy) {
          const res = await fetch("/api/revenues", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              projectId,
              date: x.date,
              label: x.label,
              paymentMethod: x.paymentMethod,
              amountTTC: round2(x.amountTTC),
              vatRate: VAT_RATE_PERCENT
            })
          })
          if (res.ok) imported += 1
          else failed.push(x)
        }

        if (failed.length === 0) window.localStorage.removeItem(LEGACY_STORAGE_KEY)
        else window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(failed))

        if (imported > 0) {
          const rest = failed.length ? ` (${failed.length} restante(s))` : ""
          toast.push("success", `${imported} recette(s) importée(s)${rest}`)
        }
        void reload()
      } catch {
        toast.push("error", "Import des anciennes recettes impossible")
      }
    })()
  }, [projectId, migrationChecked, toast, reload])

  const canSubmit = useMemo(
    () => Boolean(projectId) && canWrite && label.trim().length >= 2 && amountTTC > 0,
    [projectId, label, amountTTC, canWrite]
  )
  const preview = useMemo(() => computeParts(amountTTC || 0), [amountTTC])

  const canUpdate = useMemo(() => canWrite && editLabel.trim().length >= 2 && editAmountTTC > 0, [editLabel, editAmountTTC, canWrite])
  const editPreview = useMemo(() => computeParts(editAmountTTC || 0), [editAmountTTC])

  async function add() {
    if (!canSubmit) return
    setSaving(true)
    const res = await fetch("/api/revenues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        projectId,
        date,
        label: label.trim(),
        paymentMethod,
        amountTTC: round2(amountTTC),
        vatRate: VAT_RATE_PERCENT
      })
    })
    setSaving(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Ajout impossible")
      return
    }

    const j = (await res.json()) as { revenue: OtherRevenue }
    setItems((prev) => [j.revenue, ...prev])
    setLabel("")
    setAmountTTC(0)
    toast.push("success", "Recette ajoutée")
  }

  function openEdit(item: OtherRevenue) {
    if (!canWrite) return
    setEditing(item)
    setEditLabel(item.label)
    setEditDate(formatDate(item.date))
    setEditPaymentMethod(item.paymentMethod || PAYMENT_METHODS[0])
    setEditAmountTTC(item.amountTTC)
    setEditOpen(true)
  }

  function closeEdit(force = false) {
    if (updating && !force) return
    setEditOpen(false)
    setEditing(null)
  }

  async function update() {
    if (!editing || !canUpdate) return
    setUpdating(true)
    const res = await fetch(`/api/revenues/${editing._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        date: editDate,
        label: editLabel.trim(),
        paymentMethod: editPaymentMethod,
        amountTTC: round2(editAmountTTC),
        vatRate: VAT_RATE_PERCENT
      })
    })
    setUpdating(false)

    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Modification impossible")
      return
    }

    const j = (await res.json()) as { revenue: OtherRevenue }
    setItems((prev) => {
      const next = prev.map((x) => (x._id === j.revenue._id ? j.revenue : x))
      next.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      return next
    })
    toast.push("success", "Recette modifiée")
    closeEdit(true)
  }

  async function doDelete() {
    if (!deleting) return
    const res = await fetch(`/api/revenues/${deleting._id}`, { method: "DELETE" })
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Suppression impossible")
      return
    }
    setItems((prev) => prev.filter((x) => x._id !== deleting._id))
    toast.push("success", "Recette supprimée")
    setDeleting(null)
  }

  const totalTTC = useMemo(() => items.reduce((sum, x) => sum + x.amountTTC, 0), [items])

  function onChangeProject(next: string) {
    setProjectId(next)
    window.localStorage.setItem(STORAGE_PROJECT_ID_KEY, next)
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Recettes · Autre"
        description="Ajoutez des recettes diverses (TVA 20% calculée automatiquement)."
        actions={
          <div className="flex items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-sm text-muted-foreground shadow-sm shadow-black/5">
            <Wallet className="h-4 w-4" />
            <span className="font-semibold text-foreground">{round2(totalTTC).toFixed(2)} EUR</span>
          </div>
        }
      />

	      <Card>
	        <CardContent className="flex flex-col gap-4">
            {projectId && !canWrite ? (
              <div className="rounded-2xl border border-warning/30 bg-warning/10 p-4 text-sm text-muted-foreground">
                Mode lecture seule : passez en <span className="font-medium text-foreground">editor</span> pour ajouter/modifier des recettes.
              </div>
            ) : null}
	          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
	            <Select
	              label="Projet"
	              value={projectId}
              onChange={(e) => onChangeProject(e.target.value)}
              required
	              containerClassName="sm:col-span-2 lg:col-span-2"
	            >
	              <option value="">{projectsLoading ? "Chargement…" : "Sélectionner…"}</option>
	              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
	            </Select>
	            <Input
	              label="Nom de la recette"
	              value={label}
	              onChange={(e) => setLabel(e.target.value)}
	              placeholder="Ex: Acompte séjour"
                disabled={Boolean(projectId) && !canWrite}
	              containerClassName="sm:col-span-2 lg:col-span-2"
	            />
	            <Input
	              label="Date"
	              type="date"
	              value={date}
	              onChange={(e) => setDate(e.target.value)}
                disabled={Boolean(projectId) && !canWrite}
	              containerClassName="lg:col-span-1"
	            />
	            <Select
	              label="Mode de règlement"
	              value={paymentMethod}
	              onChange={(e) => setPaymentMethod(e.target.value)}
                disabled={Boolean(projectId) && !canWrite}
	              containerClassName="lg:col-span-1"
	            >
	              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>
          </div>

	          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
	            <Input
	              label="Montant TTC"
	              type="number"
	              step="0.01"
	              inputMode="decimal"
	              value={amountTTC || ""}
	              onChange={(e) => setAmountTTC(e.target.value === "" ? 0 : Number(e.target.value))}
                disabled={Boolean(projectId) && !canWrite}
	            />

            <div className="grid grid-cols-2 gap-3 sm:col-span-2">
              <div className="rounded-2xl border bg-muted/40 p-4">
                <div className="text-xs font-medium text-muted-foreground">HT</div>
                <div className="mt-1 text-sm font-semibold text-foreground">{preview.ht.toFixed(2)} EUR</div>
              </div>
              <div className="rounded-2xl border bg-muted/40 p-4">
                <div className="text-xs font-medium text-muted-foreground">TVA (20%)</div>
                <div className="mt-1 text-sm font-semibold text-foreground">{preview.vat.toFixed(2)} EUR</div>
              </div>
            </div>

	            <div className="sm:flex sm:items-end">
	              <Button onClick={() => void add()} loading={saving} disabled={!canSubmit} className="w-full">
	                <Plus className="h-4 w-4" />
	                Ajouter
	              </Button>
	            </div>
	          </div>
	        </CardContent>
	      </Card>

      <Card>
        <CardContent>
          <div className="flex items-center justify-between gap-3">
            <div className="text-sm font-semibold text-foreground">Liste</div>
            <Badge variant="muted">{itemsLoading ? "…" : items.length} recette(s)</Badge>
          </div>

          <div className="mt-4 sm:hidden">
            <div className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {items.map((x) => {
                  const parts = computeParts(x.amountTTC)
                  return (
                    <motion.div
                      key={x._id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      transition={{ duration: 0.18 }}
                      className="rounded-2xl border bg-card p-4 shadow-sm shadow-black/5"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
	                          <div className="truncate text-sm font-semibold text-foreground">{x.label}</div>
	                          <div className="mt-1 flex flex-wrap items-center gap-2">
	                            <Badge variant="muted">{formatDate(x.date)}</Badge>
	                            <Badge variant="muted">{x.paymentMethod || "—"}</Badge>
	                          </div>
	                        </div>
		                        {canWrite ? (
                              <div className="flex items-center gap-1">
                                <Button
                                  variant="secondary"
                                  size="icon"
                                  onClick={() => openEdit(x)}
                                  aria-label="Modifier"
                                  title="Modifier"
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="danger"
                                  size="icon"
                                  onClick={() => {
                                    setDeleting(x)
                                    setDeleteOpen(true)
                                  }}
                                  aria-label="Supprimer"
                                  title="Supprimer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ) : null}
		                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-2xl border bg-muted/40 px-3 py-2">
                          <div className="text-muted-foreground">HT</div>
                          <div className="font-semibold text-foreground">{parts.ht.toFixed(2)}</div>
                        </div>
                        <div className="rounded-2xl border bg-muted/40 px-3 py-2">
                          <div className="text-muted-foreground">TVA</div>
                          <div className="font-semibold text-foreground">{parts.vat.toFixed(2)}</div>
                        </div>
                        <div className="rounded-2xl border bg-muted/40 px-3 py-2">
                          <div className="text-muted-foreground">TTC</div>
                          <div className="font-semibold text-foreground">{parts.ttc.toFixed(2)}</div>
                        </div>
                      </div>
                    </motion.div>
                  )
                })}
              </AnimatePresence>

              {items.length === 0 ? (
                <EmptyState
                  title={projects.length === 0 ? "Aucun projet" : "Aucune recette"}
                  description={
                    projects.length === 0
                      ? "Créez un projet depuis le Dashboard pour commencer."
                      : projectId
                        ? "Ajoutez-en une via le formulaire ci-dessus."
                        : "Sélectionnez un projet pour afficher les recettes."
                  }
                />
              ) : null}
            </div>
          </div>

          <div className="mt-4 hidden overflow-x-auto sm:block">
            <Table>
              <THead sticky className="border-b">
                <tr>
                  <Th>Nom</Th>
                  <Th>Date</Th>
                  <Th>Règlement</Th>
                  <Th className="text-right">HT</Th>
                  <Th className="text-right">TVA</Th>
                  <Th className="text-right">TTC</Th>
                  <Th className="text-right"></Th>
                </tr>
              </THead>
              <tbody>
                <AnimatePresence initial={false}>
                  {items.map((x) => {
                    const parts = computeParts(x.amountTTC)
                    return (
                      <motion.tr
                        key={x._id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.16 }}
                        className="border-b transition-colors hover:bg-muted/40 last:border-b-0"
	                      >
	                        <Td className="font-medium text-foreground">{x.label}</Td>
	                        <Td className="text-muted-foreground">{formatDate(x.date)}</Td>
	                        <Td className="text-muted-foreground">{x.paymentMethod || "—"}</Td>
	                        <Td className="text-right">{parts.ht.toFixed(2)}</Td>
	                        <Td className="text-right">{parts.vat.toFixed(2)}</Td>
	                        <Td className="text-right font-semibold text-foreground">{parts.ttc.toFixed(2)}</Td>
		                        <Td className="text-right">
		                          {canWrite ? (
                                  <div className="inline-flex items-center gap-1">
                                    <Button
                                      variant="secondary"
                                      size="icon"
                                      onClick={() => openEdit(x)}
                                      aria-label="Modifier"
                                      title="Modifier"
                                    >
                                      <Pencil className="h-4 w-4" />
                                    </Button>
                                    <Button
                                      variant="danger"
                                      size="icon"
                                      onClick={() => {
                                        setDeleting(x)
                                        setDeleteOpen(true)
                                      }}
                                      aria-label="Supprimer"
                                      title="Supprimer"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                ) : null}
		                        </Td>
		                      </motion.tr>
	                    )
	                  })}
                </AnimatePresence>

                {items.length === 0 ? <TableEmptyRow colSpan={7}>Aucune recette.</TableEmptyRow> : null}
              </tbody>
            </Table>
          </div>
	        </CardContent>
	      </Card>

	      <Modal
	        open={editOpen}
	        onClose={closeEdit}
	        title="Modifier la recette"
	        description={editing ? `“${editing.label}”` : "Mettre à jour les informations de la recette."}
	        size="md"
	        footer={
	          <div className="flex items-center justify-end gap-2">
	            <Button variant="secondary" onClick={() => closeEdit()} disabled={updating}>
	              Annuler
	            </Button>
	            <Button loading={updating} onClick={() => void update()} disabled={!editing || !canUpdate}>
	              Enregistrer
	            </Button>
	          </div>
	        }
	      >
	        <form
	          onSubmit={(e) => {
	            e.preventDefault()
	            void update()
	          }}
	          className="flex flex-col gap-4"
	        >
	          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
	            <Input
	              label="Nom de la recette"
	              value={editLabel}
	              onChange={(e) => setEditLabel(e.target.value)}
	              placeholder="Ex: Acompte séjour"
	              required
	            />
	            <Input
	              label="Date"
	              type="date"
	              value={editDate}
	              onChange={(e) => setEditDate(e.target.value)}
	              required
	            />
	            <Select
	              label="Mode de règlement"
	              value={editPaymentMethod}
	              onChange={(e) => setEditPaymentMethod(e.target.value)}
	              containerClassName="sm:col-span-2"
	            >
	              {PAYMENT_METHODS.map((m) => (
	                <option key={m} value={m}>
	                  {m}
	                </option>
	              ))}
	            </Select>
	          </div>

	          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
	            <Input
	              label="Montant TTC"
	              type="number"
	              step="0.01"
	              inputMode="decimal"
	              value={editAmountTTC || ""}
	              onChange={(e) => setEditAmountTTC(e.target.value === "" ? 0 : Number(e.target.value))}
	              required
	            />
	            <div className="rounded-2xl border bg-muted/40 p-4 sm:col-span-2">
	              <div className="grid grid-cols-2 gap-3 text-sm">
	                <div>
	                  <div className="text-xs font-medium text-muted-foreground">HT</div>
	                  <div className="mt-1 font-semibold text-foreground">{editPreview.ht.toFixed(2)} EUR</div>
	                </div>
	                <div>
	                  <div className="text-xs font-medium text-muted-foreground">TVA (20%)</div>
	                  <div className="mt-1 font-semibold text-foreground">{editPreview.vat.toFixed(2)} EUR</div>
	                </div>
	              </div>
	            </div>
	          </div>
	        </form>
	      </Modal>

	      <ConfirmDialog
	        open={deleteOpen}
	        title="Supprimer la recette ?"
	        description={deleting ? `“${deleting.label}” sera supprimée.` : "Cette action est irréversible."}
	        confirmLabel="Supprimer"
        confirmVariant="danger"
        onConfirm={() => void doDelete()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  )
}
