import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { authOptions } from "@/lib/auth/nextauth"
import { PendingUsersTable } from "@/components/admin/PendingUsersTable"
import { AdminExports } from "@/components/admin/AdminExports"
import { PageHeader } from "@/components/layout/PageHeader"
import { PermissionsManager } from "@/components/admin/PermissionsManager"


export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (session.user.role !== "admin") redirect("/dashboard")

  return (
    <MotionWrapper>
      <div className="flex flex-col gap-4">
        <PageHeader title="Admin dashboard" description="Validation des comptes + export CSV." />
        <PendingUsersTable />
        <PermissionsManager />
        <AdminExports />
      </div>
    </MotionWrapper>
  )
}
