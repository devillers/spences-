import { getServerSession } from "next-auth"
import Link from "next/link"
import { authOptions } from "@/lib/auth/nextauth"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { Dashboard } from "@/components/projects/ProjectSelect"

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const status = session?.user?.status

  if (!session?.user?.id) {
    return null
  }

  if (session.user.role !== "admin" && status !== "approved") {
    return (
      <MotionWrapper>
        <div className="rounded-2xl border bg-white p-6">
          <h1 className="text-lg font-semibold">Compte en attente</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Votre compte est actuellement <span className="font-medium">{status}</span>. Un administrateur doit valider
            votre accès avant de pouvoir créer des projets et des dépenses.
          </p>
          <div className="mt-4 text-sm text-zinc-600">
            Si vous êtes admin : <Link href="/admin/dashboard" className="underline">accéder au dashboard admin</Link>
          </div>
        </div>
      </MotionWrapper>
    )
  }

  return <Dashboard />
}

