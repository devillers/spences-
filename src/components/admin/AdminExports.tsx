"use client"

import { useEffect, useMemo, useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Checkbox } from "@/components/ui/Checkbox"
import { Input } from "@/components/ui/Input"
import { Select } from "@/components/ui/Select"
import { Download, Mail } from "lucide-react"

type Project = { _id: string; name: string }

export function AdminExports() {
  const toast = useToast()
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [projectId, setProjectId] = useState("")
  const [from, setFrom] = useState("")
  const [to, setTo] = useState("")
  const [includeRevenues, setIncludeRevenues] = useState(false)
  const [email, setEmail] = useState("")
  const [sending, setSending] = useState(false)

  useEffect(() => {
    setIncludeRevenues(window.localStorage.getItem("spences.includeRevenues") === "1")
  }, [])

  useEffect(() => {
    setEmail(window.localStorage.getItem("spences.exportEmail") || "")
  }, [])

  useEffect(() => {
    setLoading(true)
    fetch("/api/projects", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("projects"))))
      .then((j: { projects: Project[] }) => setProjects(j.projects))
      .catch(() => toast.push("error", "Impossible de charger les projets"))
      .finally(() => setLoading(false))
  }, [toast])

  const href = useMemo(() => {
    const params = new URLSearchParams()
    if (projectId) params.set("projectId", projectId)
    if (from) params.set("from", from)
    if (to) params.set("to", to)
    if (includeRevenues) params.set("includeRevenues", "1")
    return `/api/admin/exports/expenses.csv?${params.toString()}`
  }, [projectId, from, to, includeRevenues])

  async function handleSendEmail() {
    const toEmail = email.trim()
    if (!toEmail) {
      toast.push("error", "Email requis")
      return
    }

    setSending(true)
    try {
      const res = await fetch("/api/admin/exports/expenses.csv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: toEmail,
          projectId: projectId || undefined,
          from: from || undefined,
          to: to || undefined,
          includeRevenues
        })
      })
      const json = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(json?.error || "Erreur lors de l'envoi")
      window.localStorage.setItem("spences.exportEmail", toEmail)
      toast.push("success", "Email envoyé")
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "Erreur lors de l'envoi"
      toast.push("error", message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="uppercase font-thin text-xl text-orange-500">Export CSV (admin)</CardTitle>
        <div className="mt-1 text-sm text-muted-foreground uppercase">Export clair HT/TVA/TTC (sans comptes comptables).</div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <Select
            label="Projet (optionnel)"
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            containerClassName="sm:col-span-2"
          >
            <option value="">{loading ? "Chargement…" : "Tous"}</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </Select>
          <Input label="Du" value={from} onChange={(e) => setFrom(e.target.value)} type="date" />
          <Input label="Au" value={to} onChange={(e) => setTo(e.target.value)} type="date" />
          <Input
            label="Email (envoi)"
            description="Envoie le CSV en pièce jointe."
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            placeholder="nom@domaine.com"
            containerClassName="sm:col-span-2"
          />
        </div>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Checkbox
            label="Inclure les recettes"
            description="Ajoute les recettes dans le CSV (dépenses + recettes)."
            checked={includeRevenues}
            onChange={(e) => {
              setIncludeRevenues(e.target.checked)
              window.localStorage.setItem("spences.includeRevenues", e.target.checked ? "1" : "0")
            }}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border bg-card px-4 text-sm font-medium text-foreground shadow-sm shadow-black/5 transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50"
              onClick={handleSendEmail}
              disabled={sending || !email.trim()}
            >
              <Mail className="h-4 w-4" />
              {sending ? "Envoi…" : "Envoyer par email"}
            </button>
            <a
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm shadow-primary/10 transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              href={href}
            >
              <Download className="h-4 w-4" />
              Télécharger CSV
            </a>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
