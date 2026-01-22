import { Suspense } from "react"
import { ResetPasswordClient } from "@/app/(auth)/reset-password/reset-password-client"

function normalizeParam(v: string | string[] | undefined) {
  if (!v) return ""
  return Array.isArray(v) ? v[0] || "" : v
}

export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams?: Promise<{ token?: string | string[]; email?: string | string[] }>
}) {
  const sp = searchParams ? await searchParams : {}
  const token = normalizeParam(sp.token)
  const email = normalizeParam(sp.email)

  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Chargement…</div>}>
      <ResetPasswordClient token={token} emailFromLink={email} />
    </Suspense>
  )
}
