"use client"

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
    <div className="rounded-2xl border bg-white p-4">
      <div className="text-sm font-semibold">Résultat OCR</div>
      <div className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-lg border bg-zinc-50 px-3 py-2">
          <div className="text-xs text-zinc-500">Fournisseur</div>
          <div className="font-medium">{extracted.merchantName || "-"}</div>
        </div>
        <div className="rounded-lg border bg-zinc-50 px-3 py-2">
          <div className="text-xs text-zinc-500">Date</div>
          <div className="font-medium">{extracted.transactionDate ? extracted.transactionDate.slice(0, 10) : "-"}</div>
        </div>
        <div className="rounded-lg border bg-zinc-50 px-3 py-2">
          <div className="text-xs text-zinc-500">Total TTC</div>
          <div className="font-medium">{extracted.total != null ? extracted.total.toFixed(2) : "-"}</div>
        </div>
        <div className="rounded-lg border bg-zinc-50 px-3 py-2">
          <div className="text-xs text-zinc-500">TVA</div>
          <div className="font-medium">{extracted.tax != null ? extracted.tax.toFixed(2) : "-"}</div>
        </div>
      </div>
    </div>
  )
}

