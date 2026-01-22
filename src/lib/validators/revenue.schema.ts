import { z } from "zod"

export const RevenueSchema = z.object({
  projectId: z.string().min(1),
  date: z.string().datetime().or(z.string().min(1)),
  label: z.string().trim().min(2).max(200),
  description: z.string().trim().max(500).optional(),
  currency: z.enum(["EUR", "USD", "GBP"]).default("EUR"),
  amountHT: z.number().nonnegative().optional(),
  vatRate: z.number().nonnegative().max(100).optional(),
  amountVAT: z.number().nonnegative().optional(),
  amountTTC: z.number().positive(),
  paymentMethod: z.string().trim().max(80).optional()
})

export const UpdateRevenueSchema = RevenueSchema.partial().extend({
  id: z.string().optional()
})

export type RevenueInput = z.infer<typeof RevenueSchema>
export type UpdateRevenueInput = z.infer<typeof UpdateRevenueSchema>
