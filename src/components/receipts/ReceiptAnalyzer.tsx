"use client"

import { useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { Button } from "@/components/ui/Button"
import { Sparkles } from "lucide-react"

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
    <Button onClick={analyze} loading={loading}>
      <Sparkles className="h-4 w-4" />
      Analyser (OCR Azure)
    </Button>
  )
}
