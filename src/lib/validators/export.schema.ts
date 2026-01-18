import { z } from "zod"

export const ExportExpensesSchema = z.object({
  projectId: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  ids: z.array(z.string()).optional()
})

export type ExportExpensesInput = z.infer<typeof ExportExpensesSchema>

