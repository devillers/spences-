"use client"

import { useEffect, useState } from "react"

export function ReceiptPreview({ file }: { file: File }) {
  const [url, setUrl] = useState<string>("")
  useEffect(() => {
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  return url ? (
    <img src={url} alt="Ticket" className="max-h-64 w-full rounded-2xl border bg-muted/20 object-contain" />
  ) : null
}
