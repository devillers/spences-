import { z } from "zod"

export const SetPermissionSchema = z.object({
  userId: z.string().min(1),
  projectId: z.string().min(1),
  level: z.enum(["none", "viewer", "viewer_plus", "editor"])
})

export type SetPermissionInput = z.infer<typeof SetPermissionSchema>

