import { z } from "zod"

export const PasswordResetRequestSchema = z.object({
  email: z.string().trim().email().max(320)
})

export type PasswordResetRequestInput = z.infer<typeof PasswordResetRequestSchema>

export const PasswordResetConfirmSchema = z.object({
  email: z.string().trim().email().max(320),
  token: z.string().trim().min(20).max(300),
  password: z.string().min(8).max(200)
})

export type PasswordResetConfirmInput = z.infer<typeof PasswordResetConfirmSchema>

