"use client"

import { Badge } from "@/components/ui/Badge"

export function ReceiptResultForm({
  extracted
}: {
  extracted: {
    merchantName?: string
    transactionDate?: string
    subtotal?: number
    tax?: number
    total?: number
    currency?: string
  }
}) {
  return (
    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
      <div className="rounded-2xl border bg-muted/40 p-4">
        <div className="text-xs font-medium text-muted-foreground">Fournisseur</div>
        <div className="mt-1 font-semibold text-foreground">{extracted.merchantName || "—"}</div>
      </div>
      <div className="rounded-2xl border bg-muted/40 p-4">
        <div className="text-xs font-medium text-muted-foreground">Date</div>
        <div className="mt-1 font-semibold text-foreground">
          {extracted.transactionDate ? extracted.transactionDate.slice(0, 10) : "—"}
        </div>
      </div>
      <div className="rounded-2xl border bg-muted/40 p-4">
        <div className="text-xs font-medium text-muted-foreground">Total TTC</div>
        <div className="mt-1 flex items-center gap-2">
          <div className="font-semibold text-foreground">{extracted.total != null ? extracted.total.toFixed(2) : "—"}</div>
          <Badge variant="muted">{extracted.currency || "EUR"}</Badge>
        </div>
      </div>
      <div className="rounded-2xl border bg-muted/40 p-4">
        <div className="text-xs font-medium text-muted-foreground">TVA</div>
        <div className="mt-1 font-semibold text-foreground">{extracted.tax != null ? extracted.tax.toFixed(2) : "—"}</div>
      </div>
    </div>
  )
}
