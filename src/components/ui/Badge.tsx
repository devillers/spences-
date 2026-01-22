"use client"

import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils/cn"

type BadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "muted"
  | "brand-1"
  | "brand-2"
  | "brand-3"
  | "brand-4"
  | "brand-5"

export function Badge({
  className,
  variant = "default",
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  const variants: Record<BadgeVariant, string> = {
    default: "border-border bg-card text-foreground",
    muted: "border-border bg-muted text-muted-foreground",
    success: "border-success/25 bg-success/10 text-foreground",
    warning: "border-warning/30 bg-warning/12 text-foreground",
    danger: "border-danger/25 bg-danger/10 text-foreground",
    "brand-1": "border-brand-1/30 bg-brand-1/12 text-foreground",
    "brand-2": "border-brand-2/30 bg-brand-2/12 text-foreground",
    "brand-3": "border-brand-3/25 bg-brand-3/12 text-foreground",
    "brand-4": "border-brand-4/25 bg-brand-4/12 text-foreground",
    "brand-5": "border-brand-5/25 bg-brand-5/12 text-foreground"
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium",
        variants[variant],
        className
      )}
      {...props}
    />
  )
}
