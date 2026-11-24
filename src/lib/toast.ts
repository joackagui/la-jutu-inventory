import { useSyncExternalStore } from 'react'

export type Toast = { id: number; text: string; kind: 'error' | 'success' | 'undo'; onUndo?: () => void }

let toasts: Toast[] = []
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
let next = 1

export function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

/** Shows a short message at the bottom. Errors and successes go after 4 s, undo after 8 s. */
export function toast(text: string, kind: Toast['kind'] = 'success', onUndo?: () => void) {
  const t = { id: next++, text, kind, onUndo }
  toasts = [...toasts.slice(-2), t]
  emit()
  setTimeout(() => dismiss(t.id), kind === 'undo' ? 8000 : 4000)
}

export function useToasts() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => toasts,
  )
}
