"use client"

import type { HTMLAttributes } from "react"
import { cn } from "@/lib/utils/cn"

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-xl bg-muted",
        "before:absolute before:inset-0 before:-translate-x-full before:bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.55),transparent)]",
        "before:motion-safe:animate-[shimmer_1.25s_ease-in-out_infinite]",
        className
      )}
      {...props}
    />
  )
}
