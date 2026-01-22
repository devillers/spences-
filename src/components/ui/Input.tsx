"use client"

import type { InputHTMLAttributes, ReactNode } from "react"
import { cn } from "@/lib/utils/cn"

export type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label?: string
  description?: string
  error?: string
  left?: ReactNode
  right?: ReactNode
  containerClassName?: string
}

export function Input({ className, label, description, error, left, right, containerClassName, id, ...props }: InputProps) {
  const inputId = id || props.name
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
          "flex items-center gap-2 rounded-xl border bg-card px-3 py-2 shadow-sm shadow-black/5 transition",
          "focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/15",
          error && "border-danger/40 ring-2 ring-danger/10"
        )}
      >
        {left ? <div className="text-muted-foreground">{left}</div> : null}
        <input
          id={inputId}
          className={cn(
            "w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground",
            className
          )}
          {...props}
        />
        {right ? <div className="text-muted-foreground">{right}</div> : null}
      </div>

      {error ? <div className="mt-1 text-xs text-danger">{error}</div> : null}
      {!error && description ? <div className="mt-1 text-xs text-muted-foreground">{description}</div> : null}
    </label>
  )
}
