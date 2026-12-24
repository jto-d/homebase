import { toast } from 'sonner'

const ERROR = 'error'

export function showError(message: string) {
  toast.error(message, { id: ERROR, duration: Infinity, closeButton: true })
}

export function clearError() {
  toast.dismiss(ERROR)
}

export function showDone(message: string, undo?: () => void) {
  toast(message, undo && { duration: 20_000, action: { label: 'Undo', onClick: undo } })
}
