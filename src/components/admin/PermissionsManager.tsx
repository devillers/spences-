"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent, CardTitle, CardHeader } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Select } from "@/components/ui/Select"
import { Table, TableEmptyRow, Td, Th, THead, Tr } from "@/components/ui/Table"
import { RefreshCw, Shield } from "lucide-react"
import { Skeleton } from "@/components/ui/Skeleton"

type Project = { _id: string; name: string; slug: string }
type User = {
  _id: string
  name?: string
  email: string
  status: string
  role: string
  projectPermissions: Array<{ projectId: string; level: "viewer" | "editor" }>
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
    <div className="flex flex-col gap-4">
    

      <Card>
        <CardContent className="flex flex-col gap-4 py-5">
      
           <CardTitle className="uppercase font-thin text-xl text-orange-500">Roles utilisateurs </CardTitle>
            <PageHeader
                title=""
                className="uppercase font-thin "
                description="Déterminez le niveau d'accès de chaque utilisateur par projet."
                actions={
                      <Button variant="secondary" onClick={() => void reload()} loading={loading}>
                         <RefreshCw className="h-4 w-4" />
                          Rafraîchir
                      </Button>
                       }
          />
          <Select
            label=""
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
            disabled={loading}
          >
            {users.length === 0 ? <option value="">{loading ? "Chargement…" : "Aucun utilisateur"}</option> : null}
            {users.map((u) => (
              <option key={u._id} value={u._id}>
                {(u.name ? `${u.name} · ` : "") + u.email} ({u.status})
              </option>
            ))}
          </Select>

          <div className="overflow-x-auto">
            <Table>
              <THead sticky className="border-b">
                <tr>
                  <Th>Projet</Th>
                  <Th>Niveau</Th>
                </tr>
              </THead>
              <tbody>
                {loading ? (
                  <>
                    {[0, 1, 2, 3].map((k) => (
                      <Tr key={k}>
                        <Td><Skeleton className="h-4 w-48" /></Td>
                        <Td><Skeleton className="h-10 w-40" /></Td>
                      </Tr>
                    ))}
                  </>
                ) : (
                  projects.map((p) => (
                    <Tr key={p._id}>
                      <Td className="font-medium text-foreground">{p.name}</Td>
                      <Td>
                        <Select
                          value={levelFor(p._id)}
                          onChange={(e) => void setLevel(p._id, e.target.value)}
                          className="h-9"
                        >
                          <option value="none">none</option>
                          <option value="viewer">viewer</option>
                          <option value="editor">editor</option>
                        </Select>
                      </Td>
                    </Tr>
                  ))
                )}

                {!loading && projects.length === 0 ? (
                  <TableEmptyRow colSpan={2}>
                    <div className="mx-auto flex max-w-md flex-col items-center gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl border bg-muted text-muted-foreground">
                        <Shield className="h-5 w-5" />
                      </div>
                      <div className="text-sm font-semibold text-foreground">Aucun projet</div>
                      <div className="text-sm text-muted-foreground">
                        Créez un projet depuis le dashboard pour attribuer des permissions.
                      </div>
                    </div>
                  </TableEmptyRow>
                ) : null}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
