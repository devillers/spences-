import { z } from "zod"

export const CreateVendorSchema = z.object({
  name: z.string().trim().min(2).max(120)
})

export const UpdateVendorSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  isActive: z.boolean().optional()
})

export type CreateVendorInput = z.infer<typeof CreateVendorSchema>
export type UpdateVendorInput = z.infer<typeof UpdateVendorSchema>

