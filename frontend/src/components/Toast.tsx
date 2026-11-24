import { CheckCircle2, Info } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'
import { ToastContext, type Kind } from './toastContext'

interface ToastItem {
  id: number
  text: string
  kind: Kind
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const show = useCallback((text: string, kind: Kind = 'success') => {
    const id = Date.now() + Math.random()
    setItems((xs) => [...xs, { id, text, kind }])
    setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== id)), 3200)
  }, [])
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6">
        {items.map((t) => (
          <div
            key={t.id}
            role="status"
            className="pointer-events-auto flex items-center gap-2 rounded-xl border border-brand-800 bg-surface-2/95 px-4 py-2.5 text-sm shadow-xl shadow-black/60"
          >
            {t.kind === 'success' ? (
              <CheckCircle2 className="size-4 text-brand-400" />
            ) : (
              <Info className="size-4 text-brand-300" />
            )}
            {t.text}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
