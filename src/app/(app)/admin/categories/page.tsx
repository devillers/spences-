import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { authOptions } from "@/lib/auth/nextauth"
import { CategoriesManager } from "@/components/admin/CategoriesManager"

export default async function AdminCategoriesPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (session.user.role !== "admin") redirect("/dashboard")

  return (
    <MotionWrapper>
      <CategoriesManager />
    </MotionWrapper>
  )
}

