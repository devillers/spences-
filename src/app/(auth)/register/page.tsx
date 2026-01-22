"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Lock, Mail, User } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

export default function RegisterPage() {
  const router = useRouter()
  const toast = useToast()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name || undefined, email, password })
    })
    setLoading(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      setError(j?.error || "Inscription impossible")
      toast.push("error", j?.error || "Inscription impossible")
      return
    }
    const j = (await res.json().catch(() => null)) as { bootstrapAdmin?: boolean } | null
    if (j?.bootstrapAdmin) toast.push("success", "Compte admin initial créé (bootstrap)")
    else toast.push("success", "Demande envoyée. Un admin doit approuver votre compte.")
    router.push("/login")
  }

  return (
    <MotionWrapper>
      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold tracking-wide text-muted-foreground">Spences</div>
        <h1 className="text-xl font-semibold tracking-tight">Demande de compte</h1>
        <p className="text-sm text-muted-foreground">Les nouveaux comptes doivent être approuvés par un admin.</p>
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
        <Input
          label="Nom (optionnel)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          type="text"
          autoComplete="name"
          left={<User className="h-4 w-4" />}
        />
        <Input
          label="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
          autoComplete="email"
          required
          left={<Mail className="h-4 w-4" />}
        />
        <Input
          label="Mot de passe"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          description="Minimum 8 caractères."
          left={<Lock className="h-4 w-4" />}
          error={error || undefined}
        />
        <Button type="submit" loading={loading} className="mt-2 w-full">
          Envoyer la demande
        </Button>
      </form>

      <div className="mt-5 text-sm text-muted-foreground">
        Déjà un compte ?{" "}
        <Link className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground" href="/login">
          Se connecter
        </Link>
      </div>
    </MotionWrapper>
  )
}
