import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth/nextauth"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { NewExpense } from "@/components/expenses/NewExpense"

export default async function NewExpensePage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (session.user.role !== "admin" && session.user.status !== "approved") redirect("/dashboard")

  return (
    <MotionWrapper>
      <NewExpense />
    </MotionWrapper>
  )
}

