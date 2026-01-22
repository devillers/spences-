import type { ReactNode } from "react"
import { Card } from "@/components/ui/Card"

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(900px_circle_at_20%_0%,hsl(var(--primary)/0.12),transparent_40%),radial-gradient(700px_circle_at_90%_30%,hsl(var(--success)/0.10),transparent_45%)]" />
      <div className="w-full max-w-md">
        <Card className="p-6 sm:p-7">{children}</Card>
        <div className="mt-6 text-center text-xs text-muted-foreground">
          Spences · Gestion de dépenses
        </div>
      </div>
    </div>
  )
}
