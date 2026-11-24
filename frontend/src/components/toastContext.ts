import { createContext, useContext } from 'react'

export type Kind = 'success' | 'info'

export const ToastContext = createContext<(text: string, kind?: Kind) => void>(() => {})

export const useToast = () => useContext(ToastContext)
