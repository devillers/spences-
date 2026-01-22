"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Lock, Mail } from "lucide-react"
import { signIn } from "next-auth/react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

export default function LoginPage() {
  const router = useRouter()
  const toast = useToast()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const res = await signIn("credentials", { email, password, redirect: false })
    setLoading(false)
    if (!res || res.error) {
      setError("Email ou mot de passe invalide")
      toast.push("error", "Email ou mot de passe invalide")
      return
    }
    router.push("/dashboard")
  }

  return (
    <MotionWrapper>
      <div className="flex flex-col gap-2">
        <div className="text-xs font-semibold tracking-wide text-muted-foreground">Spences</div>
        <h1 className="text-xl font-semibold tracking-tight">Connexion</h1>
        <p className="text-sm text-muted-foreground">Accédez à votre espace de gestion de dépenses.</p>
      </div>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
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
          autoComplete="current-password"
          required
          left={<Lock className="h-4 w-4" />}
          error={error || undefined}
        />
        <Button type="submit" loading={loading} className="mt-2 w-full">
          Se connecter
        </Button>
      </form>

      <div className="mt-4 text-sm text-muted-foreground">
        <Link
          className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          href="/reset-password"
        >
          Mot de passe oublié ?
        </Link>
      </div>

      <div className="mt-5 text-sm text-muted-foreground">
        Pas de compte ?{" "}
        <Link className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground" href="/register">
          Demander un compte
        </Link>
      </div>
    </MotionWrapper>
  )
}
