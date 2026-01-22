"use client"

import { useState } from "react"
import { useToast } from "@/components/shared/Toast"
import { ReceiptPreview } from "@/components/receipts/ReceiptPreview"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { UploadCloud } from "lucide-react"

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
    <Card>
      <CardHeader>
        <CardTitle>Ticket de caisse</CardTitle>
        <div className="mt-1 text-sm text-muted-foreground">
          Ajoutez une photo (mobile) pour déclencher l’OCR Azure.
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col gap-3">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full rounded-xl border bg-card px-3 py-2 text-sm text-foreground file:mr-4 file:rounded-xl file:border-0 file:bg-muted file:px-3 file:py-2 file:text-sm file:font-medium file:text-foreground hover:file:bg-muted/80"
          />

          {file ? <ReceiptPreview file={file} /> : null}

          <Button onClick={upload} loading={loading} disabled={!file}>
            <UploadCloud className="h-4 w-4" />
            Uploader
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
