"use client"

import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { useToast } from "@/components/shared/Toast"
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

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name || undefined, email, password })
    })
    setLoading(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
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
      <h1 className="text-lg font-semibold">Demande de compte</h1>
      <p className="mt-1 text-sm text-zinc-600">Les nouveaux comptes doivent être approuvés par un admin.</p>

      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3">
        <label className="text-sm">
          <div className="mb-1 text-zinc-700">Nom (optionnel)</div>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            type="text"
            autoComplete="name"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
          />
        </label>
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
            autoComplete="new-password"
            className="w-full rounded-lg border px-3 py-2 outline-none focus:ring-2 focus:ring-zinc-200"
            required
            minLength={8}
          />
        </label>
        <button
          disabled={loading}
          className="mt-2 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {loading ? "Envoi..." : "Envoyer la demande"}
        </button>
      </form>

      <div className="mt-4 text-sm text-zinc-600">
        Déjà un compte ?{" "}
        <Link className="text-zinc-900 underline" href="/login">
          Se connecter
        </Link>
      </div>
    </MotionWrapper>
  )
}

