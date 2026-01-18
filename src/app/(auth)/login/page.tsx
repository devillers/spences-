"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await signIn("credentials", { email, password, redirect: false })
    setLoading(false)
    if (!res || res.error) {
      toast.push("error", "Email ou mot de passe invalide")
      return
    }
    router.push("/dashboard")
  }

  return (
    <MotionWrapper>
      <h1 className="text-lg font-semibold">Connexion</h1>
      <p className="mt-1 text-sm text-zinc-600">Accédez à votre espace de gestion de dépenses.</p>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Email</div>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
            required
          />
        </label>
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Mot de passe</div>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="current-password"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
            required
          />
        </label>
        <button
          disabled={loading}
          className="mt-2 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {loading ? "Connexion..." : "Se connecter"}
        </button>
      </form>

      <div className="mt-4 text-sm text-zinc-600">
        Pas de compte ?{" "}
        <Link className="text-zinc-900 underline" href="/register">
          Demander un compte
        </Link>
      </div>
    </MotionWrapper>
  )
}

