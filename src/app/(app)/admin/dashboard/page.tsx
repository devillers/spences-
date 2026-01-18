import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { authOptions } from "@/lib/auth/nextauth"
import { PendingUsersTable } from "@/components/admin/PendingUsersTable"
import { AdminExports } from "@/components/admin/AdminExports"

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (session.user.role !== "admin") redirect("/dashboard")

  return (
    <MotionWrapper>
      <div className="flex flex-col gap-4">
        <div className="rounded-2xl border bg-white p-6">
          <h1 className="text-lg font-semibold">Admin dashboard</h1>
          <p className="mt-1 text-sm text-zinc-600">Validation des comptes + export CSV.</p>
        </div>
        <PendingUsersTable />
        <AdminExports />
      </div>
    </MotionWrapper>
  )
}

