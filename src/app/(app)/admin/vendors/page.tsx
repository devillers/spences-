import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { authOptions } from "@/lib/auth/nextauth"
import { VendorsManager } from "@/components/admin/VendorsManager"

export default async function AdminVendorsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (session.user.role !== "admin") redirect("/dashboard")

  return (
    <MotionWrapper>
      <VendorsManager />
    </MotionWrapper>
  )
}

