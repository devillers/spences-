"use client"

import { useEffect, useState } from "react"
import { useSession } from "next-auth/react"
import { useToast } from "@/components/shared/Toast"
import { ExpenseForm } from "@/components/expenses/ExpenseForm"
import { ReceiptAnalyzer } from "@/components/receipts/ReceiptAnalyzer"
import { ReceiptCapture } from "@/components/receipts/ReceiptCapture"
import { ReceiptResultForm } from "@/components/receipts/ReceiptResultForm"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Select } from "@/components/ui/Select"
import { Skeleton } from "@/components/ui/Skeleton"
import { PageHeader } from "@/components/layout/PageHeader"
import { EmptyState } from "@/components/ui/EmptyState"
import { Shield } from "lucide-react"

type Project = { _id: string; name: string; permissionLevel?: string | null }

export function NewExpense() {
  const toast = useToast()
  const { data } = useSession()
  const isAdmin = data?.user?.role === "admin"
  const [projects, setProjects] = useState<Project[]>([])
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [projectId, setProjectId] = useState("")
  const [uploaded, setUploaded] = useState<{ receiptId: string; fileUrl: string } | null>(null)
  const [extracted, setExtracted] = useState<{
    merchantName?: string
    transactionDate?: string
    subtotal?: number
    tax?: number
    total?: number
    currency?: string
  } | null>(null)

  useEffect(() => {
    setProjectsLoading(true)
    fetch("/api/projects", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("projects"))))
      .then((j: { projects: Project[] }) => {
        const editable = j.projects.filter((p) => isAdmin || p.permissionLevel === "editor" || p.permissionLevel == null)
        setProjects(editable)
        const stored = window.localStorage.getItem("spences.projectId") || ""
        const initial = stored && editable.some((x) => x._id === stored) ? stored : editable[0]?._id || ""
        setProjectId(initial)
      })
      .catch(() => toast.push("error", "Impossible de charger les projets"))
      .finally(() => setProjectsLoading(false))
  }, [toast, isAdmin])

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Nouvelle dépense" description="Créez une dépense, avec ou sans ticket OCR." />

      <Card>
        <CardHeader>
          <CardTitle>Projet</CardTitle>
        </CardHeader>
        <CardContent>
          {projectsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-4 w-40" />
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="Accès en lecture seule"
              description="Vous avez seulement la permission viewer sur vos projets. Demandez une permission editor pour créer des dépenses."
            />
          ) : (
            <Select
              label="Sélection"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value)
                window.localStorage.setItem("spences.projectId", e.target.value)
              }}
              required
            >
              <option value="">Sélectionner…</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </Select>
          )}
        </CardContent>
      </Card>

      {projectId ? <ReceiptCapture onUploaded={(d) => setUploaded(d)} /> : null}

      {uploaded && projectId ? (
        <Card>
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <CardTitle>OCR Azure</CardTitle>
              <div className="mt-1 text-sm text-muted-foreground">Analysez le ticket puis confirmez les champs.</div>
            </div>
            <ReceiptAnalyzer
              receiptId={uploaded.receiptId}
              onAnalyzed={(e) => {
                setExtracted(e)
              }}
            />
          </CardHeader>
          <CardContent>{extracted ? <ReceiptResultForm extracted={extracted} /> : null}</CardContent>
        </Card>
      ) : null}

      {projectId ? (
        <Card>
          <CardHeader>
            <CardTitle>Dépense</CardTitle>
          </CardHeader>
          <CardContent>
            <ExpenseForm
              mode="create"
              key={`${projectId}:${uploaded?.receiptId || ""}:${extracted?.total ?? ""}:${extracted?.transactionDate ?? ""}`}
              initialValues={{
                projectId,
                vendor: extracted?.merchantName,
                date: extracted?.transactionDate ? extracted.transactionDate.slice(0, 10) : undefined,
                currency: extracted?.currency,
                amountTTC: extracted?.total ?? 0,
                amountHT: extracted?.subtotal,
                amountVAT: extracted?.tax,
                receiptId: uploaded?.receiptId
              }}
              onSaved={() => {
                toast.push("success", "Redirection dashboard…")
                window.location.href = "/dashboard"
              }}
            />
          </CardContent>
        </Card>
      ) : null}
    </div>
  )
}
