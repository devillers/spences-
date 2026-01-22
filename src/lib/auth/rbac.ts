import type { ProjectPermissionLevel, UserRole, UserStatus } from "@/lib/db/models/User"

export type SessionUser = {
  id: string
  role: UserRole
  status: UserStatus
}

export function isApprovedOrAdmin(user: SessionUser) {
  return user.role === "admin" || user.status === "approved"
}

export function getPermissionLevel(
  permissions: Array<{ projectId: string; level: string }>,
  projectId: string
) {
  const raw = permissions.find((p) => p.projectId === projectId)?.level
  if (raw === "editor") return "editor"
  if (raw === "viewer" || raw === "viewer_plus") return "viewer"
  return null
}

export function canViewAllExpenses(level: ProjectPermissionLevel | null) {
  return level === "viewer" || level === "editor"
}

export function canEditOthersExpenses(level: ProjectPermissionLevel | null) {
  return level === "editor"
}
