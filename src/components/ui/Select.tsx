"use client"

import type { SelectHTMLAttributes } from "react"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils/cn"

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string
  description?: string
  error?: string
  containerClassName?: string
}

export function Select({ className, label, description, error, containerClassName, id, children, ...props }: SelectProps) {
  const selectId = id || props.name
  return (
    <label className={cn("block", containerClassName)}>
      {label ? (
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-foreground">{label}</span>
          {props.required ? <span className="text-xs text-muted-foreground">Requis</span> : null}
        </div>
      ) : null}

      <div
        className={cn(
          "relative rounded-xl border bg-card shadow-sm shadow-black/5 transition",
          "focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/15",
          error && "border-danger/40 ring-2 ring-danger/10"
        )}
      >
        <select
          id={selectId}
          className={cn(
            "h-10 w-full appearance-none bg-transparent px-3 pr-9 text-sm text-foreground outline-none",
            className
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      </div>

      {error ? <div className="mt-1 text-xs text-danger">{error}</div> : null}
      {!error && description ? <div className="mt-1 text-xs text-muted-foreground">{description}</div> : null}
    </label>
  )
}
