"use client"

import { useEffect, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ExpenseForm } from "@/components/expenses/ExpenseForm"
import { ReceiptAnalyzer } from "@/components/receipts/ReceiptAnalyzer"
import { ReceiptCapture } from "@/components/receipts/ReceiptCapture"
import { ReceiptResultForm } from "@/components/receipts/ReceiptResultForm"

type Project = { _id: string; name: string }

export function NewExpense() {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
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
    fetch("/api/projects", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("projects"))))
      .then((j: { projects: Project[] }) => {
        setProjects(j.projects)
        const stored = window.localStorage.getItem("spences.projectId") || ""
        setProjectId(stored || j.projects[0]?._id || "")
      })
      .catch(() => toast.push("error", "Impossible de charger les projets"))
  }, [toast])

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-lg font-semibold">Nouvelle dépense</h1>
      <p className="mt-1 text-sm text-zinc-600">Créez une dépense, avec ou sans ticket OCR.</p>

      <div className="mt-6 flex flex-col gap-4">
        <div className="rounded-2xl border bg-white p-4">
          <div className="text-sm font-semibold">Projet</div>
          <select
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value)
              window.localStorage.setItem("spences.projectId", e.target.value)
            }}
            className="mt-2 w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-zinc-200"
          >
            <option value="">Sélectionner…</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <ReceiptCapture onUploaded={(d) => setUploaded(d)} />
        {uploaded ? (
          <div className="rounded-2xl border bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm font-semibold">OCR Azure</div>
              <ReceiptAnalyzer
                receiptId={uploaded.receiptId}
                onAnalyzed={(e) => {
                  setExtracted(e)
                }}
              />
            </div>
            {extracted ? (
              <div className="mt-4">
                <ReceiptResultForm extracted={extracted} />
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="rounded-2xl border bg-white p-4">
          <div className="text-sm font-semibold">Dépense</div>
          <div className="mt-4">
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
          </div>
        </div>
      </div>
    </div>
  )
}
