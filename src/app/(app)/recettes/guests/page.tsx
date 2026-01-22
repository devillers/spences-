import { getServerSession } from "next-auth"
import { redirect } from "next/navigation"
import { authOptions } from "@/lib/auth/nextauth"
import { isApprovedOrAdmin } from "@/lib/auth/rbac"
import { MotionWrapper } from "@/components/motion/MotionWrapper"
import { GuestsRevenues } from "@/components/revenues/GuestsRevenues"

export default async function RecettesGuestsPage() {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return null
  if (!isApprovedOrAdmin(session.user)) redirect("/dashboard")

  return (
    <MotionWrapper>
      <GuestsRevenues />
    </MotionWrapper>
  )
}

