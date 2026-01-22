import { z } from "zod"

export const CreateProjectSchema = z.object({
  name: z.string().trim().min(2).max(80)
})

export type CreateProjectInput = z.infer<typeof CreateProjectSchema>

export const UpdateProjectSchema = z.object({
  name: z.string().trim().min(2).max(80)
})

export type UpdateProjectInput = z.infer<typeof UpdateProjectSchema>
