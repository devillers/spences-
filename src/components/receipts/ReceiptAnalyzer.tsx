"use client"

import { useState } from "react"
import { useToast } from "@/components/shared/Toast"

type ReceiptExtracted = {
  merchantName?: string
  transactionDate?: string
  subtotal?: number
  tax?: number
  total?: number
  currency?: string
}

export function ReceiptAnalyzer({
  receiptId,
  onAnalyzed
}: {
  receiptId: string
  onAnalyzed: (data: ReceiptExtracted) => void
}) {
  const toast = useToast()
  const [loading, setLoading] = useState(false)

  async function analyze() {
    setLoading(true)
    const res = await fetch("/api/receipts/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiptId })
    })
    setLoading(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string } | null
      toast.push("error", j?.error || "Analyse impossible")
      return
    }
    const j = (await res.json()) as { receipt: { extracted?: ReceiptExtracted } }
    toast.push("success", "Ticket analysé")
    onAnalyzed(j.receipt.extracted || {})
  }

  return (
    <button
      onClick={analyze}
      disabled={loading}
      className="rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
    >
      {loading ? "Analyse..." : "Analyser (OCR Azure)"}
    </button>
  )
}

