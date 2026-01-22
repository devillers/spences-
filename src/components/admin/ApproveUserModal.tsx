"use client"

import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/Button"

export function ApproveUserModal({
  open,
  user,
  onClose,
  onApprove,
  onReject
}: {
  open: boolean
  user: { _id: string; name?: string; email: string } | null
  onClose: () => void
  onApprove: () => void
  onReject: () => void
}) {
  const isOpen = open && Boolean(user)
  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title="Valider un compte"
      description={user ? `${user.name ? `${user.name} · ` : ""}${user.email}` : undefined}
      size="sm"
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onReject()
              onClose()
            }}
          >
            Refuser
          </Button>
          <Button
            onClick={() => {
              onApprove()
              onClose()
            }}
          >
            Approuver
          </Button>
        </div>
      }
    >
      <div className="rounded-2xl border bg-muted/40 p-4 text-sm text-muted-foreground">
        MVP: approuvez le compte maintenant, puis allez sur <span className="font-medium text-foreground">Permissions</span>{" "}
        pour attribuer des droits par projet.
      </div>
    </Modal>
  )
}
