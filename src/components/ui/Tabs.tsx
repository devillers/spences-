"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils/cn"

export function Tabs({
  value,
  onChange,
  items
}: {
  value: string
  onChange: (v: string) => void
  items: Array<{ value: string; label: string; content: ReactNode }>
}) {
  const active = items.find((i) => i.value === value) ?? items[0]

  return (
    <div>
      <div className="flex flex-wrap gap-2 rounded-2xl border bg-card p-2 shadow-sm shadow-black/5">
        {items.map((i) => {
          const isActive = i.value === active?.value
          return (
            <button
              key={i.value}
              onClick={() => onChange(i.value)}
              className={cn(
                "rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"
              )}
              type="button"
            >
              {i.label}
            </button>
          )
        })}
      </div>

      <div className="mt-4">{active?.content}</div>
    </div>
  )
}

