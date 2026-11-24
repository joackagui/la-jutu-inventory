import { dismiss, useToasts } from '../lib/toast'

const STYLE = {
  error: 'border-error text-error bg-white',
  success: 'border-leaf bg-cat-fruit-leather-pastel text-cat-fruit-leather-ink',
  undo: 'border-navy bg-cream text-navy',
}

/** Notices at the bottom, above the floating button. */
export function Toaster() {
  const toasts = useToasts()
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-md border-[3px] p-4 text-lg font-semibold shadow-raised ${STYLE[t.kind]}`}
        >
          <p className="flex-1">{t.text}</p>
          {t.onUndo && (
            <button
              className="btn btn-primary min-h-12 px-4"
              onClick={() => {
                t.onUndo?.()
                dismiss(t.id)
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
