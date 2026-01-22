"use client"

import { motion } from "framer-motion"
import { Users } from "lucide-react"
import { PageHeader } from "@/components/layout/PageHeader"
import { Card, CardContent } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Table, Td, Th, THead } from "@/components/ui/Table"

type GuestRevenue = {
  id: string
  lastName: string
  firstName: string
  stayName: string
  startDate: string
  endDate: string
  amountTTC: number
}

const FAKE_GUESTS: GuestRevenue[] = [
  {
    id: "g1",
    lastName: "Martin",
    firstName: "Camille",
    stayName: "Chalet Hiver",
    startDate: "2026-01-05",
    endDate: "2026-01-12",
    amountTTC: 420
  },
  {
    id: "g2",
    lastName: "Dubois",
    firstName: "Lucas",
    stayName: "Chalet Hiver",
    startDate: "2026-01-05",
    endDate: "2026-01-12",
    amountTTC: 380
  },
  {
    id: "g3",
    lastName: "Bernard",
    firstName: "Inès",
    stayName: "Week-end Ski",
    startDate: "2026-02-08",
    endDate: "2026-02-10",
    amountTTC: 210
  },
  {
    id: "g4",
    lastName: "Petit",
    firstName: "Nolan",
    stayName: "Week-end Ski",
    startDate: "2026-02-08",
    endDate: "2026-02-10",
    amountTTC: 190
  }
]

function formatDate(d: string) {
  return d
}

export function GuestsRevenues() {
  const total = FAKE_GUESTS.reduce((sum, g) => sum + g.amountTTC, 0)

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Recettes · Guests"
        description="Liste des participants ayant payé (fake data pour l’instant)."
        actions={
          <div className="inline-flex items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-sm text-muted-foreground shadow-sm shadow-black/5">
            <Users className="h-4 w-4" />
            <span className="font-medium text-foreground">{FAKE_GUESTS.length}</span>
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-muted/40 p-4 text-sm">
            <div className="text-muted-foreground">
              Total TTC{" "}
              <span className="font-semibold text-foreground">{total.toFixed(2)} EUR</span>
            </div>
            <Badge variant="muted">{FAKE_GUESTS.length} guests</Badge>
          </div>

          <div className="sm:hidden">
            <div className="flex flex-col gap-3">
              {FAKE_GUESTS.map((g, idx) => (
                <motion.div
                  key={g.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: idx * 0.03 }}
                  className="rounded-2xl border bg-card p-4 shadow-sm shadow-black/5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-foreground">
                        {g.firstName} {g.lastName}
                      </div>
                      <div className="mt-1">
                        <Badge variant="muted">{g.stayName}</Badge>
                      </div>
                    </div>
                    <div className="text-sm font-semibold text-foreground">{g.amountTTC.toFixed(2)} EUR</div>
                  </div>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {formatDate(g.startDate)} → {formatDate(g.endDate)}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <Table>
              <THead sticky className="border-b">
                <tr>
                  <Th>Nom</Th>
                  <Th>Prénom</Th>
                  <Th>Séjour</Th>
                  <Th>Début</Th>
                  <Th>Fin</Th>
                  <Th className="text-right">Montant TTC</Th>
                </tr>
              </THead>
              <tbody>
                {FAKE_GUESTS.map((g, idx) => (
                  <motion.tr
                    key={g.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.16, delay: idx * 0.02 }}
                    className="border-b transition-colors hover:bg-muted/40 last:border-b-0"
                  >
                    <Td className="font-medium text-foreground">{g.lastName}</Td>
                    <Td>{g.firstName}</Td>
                    <Td><Badge variant="muted">{g.stayName}</Badge></Td>
                    <Td className="text-muted-foreground">{formatDate(g.startDate)}</Td>
                    <Td className="text-muted-foreground">{formatDate(g.endDate)}</Td>
                    <Td className="text-right font-semibold text-foreground">{g.amountTTC.toFixed(2)} EUR</Td>
                  </motion.tr>
                ))}
              </tbody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
