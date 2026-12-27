import { toast } from 'sonner'

const ERROR = 'error'

export function showError(message: string) {
  toast.error(message, { id: ERROR, duration: Infinity, closeButton: true })
}

export function clearError() {
  toast.dismiss(ERROR)
}

export function showDone(message: string, undo?: () => void) {
  let undone = false
  function undoOnce() {
    if (undone) return
    undone = true
    undo?.()
  }
  toast(message, undo && { duration: 20_000, action: { label: 'Undo', onClick: undoOnce } })
}
