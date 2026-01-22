"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ApproveUserModal } from "@/components/admin/ApproveUserModal"
import { Eye, RefreshCw, XCircle, Users } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { Skeleton } from "@/components/ui/Skeleton"
import { Table, TableEmptyRow, Td, Th, THead, Tr } from "@/components/ui/Table"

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
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="uppercase font-thin text-xl text-orange-500 mb-6">Demandes de comptes </CardTitle>
         
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="warning">{loading ? "…" : pendingCount} pending</Badge>
            <Badge variant="success">{loading ? "…" : approvedCount} approved</Badge>
          </div>
        </div>
        <Button variant="secondary" onClick={reload} className="sm:shrink-0">
          <RefreshCw className="h-4 w-4" />
          Rafraîchir
        </Button>
      </CardHeader>

      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <THead sticky className="border-b">
              <tr>
                <Th>Nom</Th>
                <Th>Email</Th>
                <Th>Créé le</Th>
                <Th className="text-right"></Th>
              </tr>
            </THead>
            <tbody>
              {loading ? (
                <>
                  {[0, 1, 2].map((k) => (
                    <Tr key={k}>
                      <Td><Skeleton className="h-4 w-32" /></Td>
                      <Td><Skeleton className="h-4 w-56" /></Td>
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
                pending.map((u) => (
                  <Tr key={u._id}>
                    <Td className="font-medium text-foreground">{u.name || "—"}</Td>
                    <Td className="text-muted-foreground">{u.email}</Td>
                    <Td className="text-muted-foreground">{new Date(u.createdAt).toISOString().slice(0, 10)}</Td>
                    <Td className="text-right">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="icon"
                          onClick={() => {
                            setSelected(u)
                            setModalOpen(true)
                          }}
                          aria-label="Ouvrir"
                          title="Ouvrir"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="danger"
                          size="icon"
                          onClick={() => void setApproval(u._id, "rejected")}
                          aria-label="Refuser"
                          title="Refuser"
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    </Td>
                  </Tr>
                ))
              )}

              {!loading && pending.length === 0 ? (
                <TableEmptyRow colSpan={4}>
                  <div className="mx-auto flex max-w-md flex-col items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-muted text-muted-foreground">
                      <Users className="h-5 w-5" />
                    </div>
                    <div className="text-sm font-semibold text-foreground">Aucune demande en attente</div>
                    <div className="text-sm text-muted-foreground">Les nouvelles inscriptions apparaîtront ici.</div>
                  </div>
                </TableEmptyRow>
              ) : null}
            </tbody>
          </Table>
        </div>
      </CardContent>

      <ApproveUserModal
        open={modalOpen}
        user={selected}
        onClose={() => setModalOpen(false)}
        onApprove={() => selected && setApproval(selected._id, "approved")}
        onReject={() => selected && setApproval(selected._id, "rejected")}
      />
    </Card>
  )
}
