"use client"

import { Button } from "@/components/ui/Button"
import { Checkbox } from "@/components/ui/Checkbox"
import { Input } from "@/components/ui/Input"
import { RefreshCw } from "lucide-react"

export function FiltersBar({
  from,
  to,
  includeRevenues,
  onChangeFrom,
  onChangeTo,
  onChangeIncludeRevenues,
  onRefresh
}: {
  from: string
  to: string
  includeRevenues: boolean
  onChangeFrom: (v: string) => void
  onChangeTo: (v: string) => void
  onChangeIncludeRevenues: (v: boolean) => void
  onRefresh: () => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(240px,1.2fr)] sm:items-end">
        <Input label="Du" type="date" value={from} onChange={(e) => onChangeFrom(e.target.value)} />
        <Input label="Au" type="date" value={to} onChange={(e) => onChangeTo(e.target.value)} />
        <div className="pb-1">
          <Checkbox
            label="Afficher les recettes"
            description="Inclut les recettes dans le tableau et l’export CSV."
            checked={includeRevenues}
            onChange={(e) => onChangeIncludeRevenues(e.target.checked)}
          />
        </div>
      </div>
      <Button variant="secondary" onClick={onRefresh} className="sm:shrink-0">
        <RefreshCw className="h-4 w-4" />
        Rafraîchir
      </Button>
    </div>
  )
}
