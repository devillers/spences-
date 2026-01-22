import type { ReactNode } from "react"
import "./globals.css"
import Providers from "./providers"

export const metadata = {
  title: "Spences",
  description: "Gestion de dépenses"
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
