"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { KeyRound, Lock, Mail } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"

type ResetRequestResponse = { ok?: boolean; devResetUrl?: string; warning?: string; error?: string }

export function ResetPasswordClient({ token, emailFromLink }: { token: string; emailFromLink: string }) {
  const router = useRouter()
  const toast = useToast()

  const mode = useMemo(() => (token && emailFromLink ? "confirm" : "request"), [token, emailFromLink])

  const [email, setEmail] = useState(emailFromLink)
  const [password, setPassword] = useState("")
  const [password2, setPassword2] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function requestReset(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const res = await fetch("/api/auth/reset/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    })
    setLoading(false)

    const j = (await res.json().catch(() => null)) as ResetRequestResponse | null
    if (!res.ok) {
      const msg = j?.error || "Demande impossible"
      setError(msg)
      toast.push("error", msg)
      return
    }

    setSent(true)
    setDevResetUrl(j?.devResetUrl || null)
    toast.push("success", "Si un compte existe, un email a été envoyé")
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!emailFromLink || !token) return

    if (password.length < 8) {
      const msg = "Mot de passe trop court (min 8)"
      setError(msg)
      toast.push("error", msg)
      return
    }
    if (password !== password2) {
      const msg = "Les mots de passe ne correspondent pas"
      setError(msg)
      toast.push("error", msg)
      return
    }

    setLoading(true)
    const res = await fetch("/api/auth/reset/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: emailFromLink, token, password })
    })
    setLoading(false)

    const j = (await res.json().catch(() => null)) as { error?: string } | null
    if (!res.ok) {
      const msg = j?.error || "Reset impossible"
      setError(msg)
      toast.push("error", msg)
      return
    }

    toast.push("success", "Mot de passe mis à jour")
    router.push("/login")
  }

  return (
    <MotionWrapper>
      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold tracking-wide text-muted-foreground">Spences</div>
        <h1 className="text-xl font-semibold tracking-tight">Réinitialiser le mot de passe</h1>
        <p className="text-sm text-muted-foreground">
          {mode === "confirm"
            ? "Choisissez un nouveau mot de passe."
            : "Entrez votre email pour recevoir un lien de réinitialisation."}
        </p>
      </div>

      {mode === "request" ? (
        <form onSubmit={requestReset} className="mt-6 flex flex-col gap-3">
          <Input
            label="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            required
            left={<Mail className="h-4 w-4" />}
            error={error || undefined}
          />

          <Button type="submit" loading={loading} className="mt-2 w-full">
            Envoyer le lien
          </Button>

          {sent ? (
            <div className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground">
              Vérifiez votre boîte mail.
              {devResetUrl ? (
                <div className="mt-2 break-all text-xs">
                  Lien dev :{" "}
                  <Link className="font-medium text-foreground underline underline-offset-4" href={devResetUrl}>
                    ouvrir
                  </Link>
                </div>
              ) : null}
            </div>
          ) : null}
        </form>
      ) : (
        <form onSubmit={confirmReset} className="mt-6 flex flex-col gap-3">
          <Input label="Email" value={emailFromLink} type="email" readOnly left={<Mail className="h-4 w-4" />} />
          <Input
            label="Nouveau mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="new-password"
            required
            left={<Lock className="h-4 w-4" />}
            error={error || undefined}
          />
          <Input
            label="Confirmer"
            value={password2}
            onChange={(e) => setPassword2(e.target.value)}
            type="password"
            autoComplete="new-password"
            required
            left={<KeyRound className="h-4 w-4" />}
          />

          <Button type="submit" loading={loading} className="mt-2 w-full">
            Mettre à jour
          </Button>
        </form>
      )}

      <div className="mt-5 text-sm text-muted-foreground">
        <Link
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          href="/login"
        >
          Retour à la connexion
        </Link>
      </div>
    </MotionWrapper>
  )
}

