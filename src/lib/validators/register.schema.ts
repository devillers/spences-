import { z } from "zod"

export const RegisterSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(200)
})

export type RegisterInput = z.infer<typeof RegisterSchema>

