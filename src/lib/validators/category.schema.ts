import { z } from "zod"

export const CreateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80)
})

export const UpdateCategorySchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  isActive: z.boolean().optional()
})

export type CreateCategoryInput = z.infer<typeof CreateCategorySchema>
export type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>

