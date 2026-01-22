import { z } from "zod"

export const MonthlyAnalyticsSchema = z.object({
  projectId: z.string().min(1),
  year: z.coerce.number().int().min(2000).max(2100).optional()
})

export type MonthlyAnalyticsInput = z.infer<typeof MonthlyAnalyticsSchema>

