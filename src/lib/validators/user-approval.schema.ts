import { z } from "zod"

export const UserApprovalSchema = z.object({
  status: z.enum(["approved", "rejected"])
})

export type UserApprovalInput = z.infer<typeof UserApprovalSchema>

