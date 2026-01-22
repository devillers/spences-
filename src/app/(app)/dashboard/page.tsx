import { getServerSession } from "next-auth"
import Link from "next/link"
import { authOptions } from "@/lib/auth/nextauth"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { Dashboard } from "@/components/projects/ProjectSelect"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  const status = session?.user?.status

  if (!session?.user?.id) {
    return null
  }

  if (session.user.role !== "admin" && status !== "approved") {
    return (
      <MotionWrapper>
        <Card>
          <CardHeader>
            <CardTitle>Compte en attente</CardTitle>
            <div className="mt-1 text-sm text-muted-foreground">
              Votre compte est actuellement <span className="font-medium text-foreground">{status}</span>. Un administrateur
              doit valider votre accès avant de pouvoir créer des projets et des dépenses.
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              Si vous êtes admin :{" "}
              <Link
                href="/admin/dashboard"
                className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              >
                accéder au dashboard admin
              </Link>
            </div>
          </CardContent>
        </Card>
      </MotionWrapper>
    )
  }

  return <Dashboard />
}
