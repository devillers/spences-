"use client"

import { useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ReceiptPreview } from "@/components/receipts/ReceiptPreview"

export function ReceiptCapture({
  onUploaded
}: {
  onUploaded: (data: { receiptId: string; fileUrl: string }) => void
}) {
  const toast = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  async function upload() {
    if (!file) return
    setLoading(true)
    const form = new FormData()
    form.set("file", file)
    const res = await fetch("/api/uploads/receipt", { method: "POST", body: form })
    setLoading(false)
    if (!res.ok) {
      const j = (await res.json().catch(() => null)) as { error?: string; code?: string } | null
      if (j?.code === "ACCOUNT_PENDING") toast.push("error", "Compte non approuvé")
      else toast.push("error", j?.error || "Upload impossible")
      return
    }
    const j = (await res.json()) as { receiptId: string; fileUrl: string }
    toast.push("success", "Ticket uploadé")
    onUploaded(j)
  }

  return (
    <div className="rounded-2xl border bg-white p-4">
      <div className="text-sm font-semibold">Ticket de caisse</div>
      <div className="mt-3 flex flex-col gap-3">
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />
        {file ? <ReceiptPreview file={file} /> : null}
        <button
          onClick={upload}
          disabled={!file || loading}
          className="rounded-lg border px-3 py-2 text-sm hover:bg-zinc-50 disabled:opacity-60"
        >
          {loading ? "Upload..." : "Uploader"}
        </button>
      </div>
    </div>
  )
}

