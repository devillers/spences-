import { z } from "zod"

export const AnalyzeReceiptSchema = z.object({
  receiptId: z.string().min(1)
})

export type AnalyzeReceiptInput = z.infer<typeof AnalyzeReceiptSchema>

