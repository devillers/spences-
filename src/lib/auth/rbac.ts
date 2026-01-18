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
  permissions: Array<{ projectId: string; level: ProjectPermissionLevel }>,
  projectId: string
) {
  return permissions.find((p) => p.projectId === projectId)?.level ?? null
}

export function canViewAllExpenses(level: ProjectPermissionLevel | null) {
  return level === "viewer_plus" || level === "editor"
}

export function canEditOthersExpenses(level: ProjectPermissionLevel | null) {
  return level === "editor"
}
