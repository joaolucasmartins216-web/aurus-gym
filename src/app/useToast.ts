import { useCallback, useState } from 'react';

export type ToastType = 'emerald' | 'rose' | 'gold';
export interface ToastState {
  message: string;
  type: ToastType;
}

/** Aviso flutuante que some sozinho após 4,5 s (a menos que outro aviso o substitua). */
export function useToast() {
  const [notification, setNotification] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, type: ToastType = 'gold') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  return { notification, showToast };
}
