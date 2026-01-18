import { z } from "zod"

export const ExpenseSchema = z.object({
  projectId: z.string().min(1),
  date: z.string().datetime().or(z.string().min(1)),
  category: z.string().trim().max(80).optional(),
  vendor: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
  currency: z.string().trim().min(3).max(3).default("EUR").optional(),
  amountHT: z.number().nonnegative().optional(),
  vatRate: z.number().nonnegative().max(100).optional(),
  amountVAT: z.number().nonnegative().optional(),
  amountTTC: z.number().positive(),
  paymentMethod: z.string().trim().max(80).optional(),
  receiptId: z.string().optional()
})

export const UpdateExpenseSchema = ExpenseSchema.partial().extend({
  id: z.string().optional()
})

export type ExpenseInput = z.infer<typeof ExpenseSchema>
export type UpdateExpenseInput = z.infer<typeof UpdateExpenseSchema>

