"use client"

import type { ReactNode } from "react"
import { Modal } from "@/components/ui/Modal"
import { Button } from "@/components/ui/Button"

export function ConfirmDialog(props: {
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  confirmVariant?: "primary" | "danger"
  onConfirm: () => void
  onClose: () => void
  children?: ReactNode
}) {
  const {
    open,
    title,
    description,
    confirmLabel = "Confirmer",
    cancelLabel = "Annuler",
    confirmVariant = "primary",
    onConfirm,
    onClose
  } = props

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={confirmVariant}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      {props.children}
    </Modal>
  )
}
