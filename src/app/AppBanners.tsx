import React from 'react';
import type { ToastState } from './useToast';

/** Aviso curto no rodapé da tela (acima das abas). */
export function ToastBanner({ notification }: { notification: ToastState | null }) {
  if (!notification) return null;
  return (
    <div className="fixed inset-x-0 bottom-24 z-50 px-5 pointer-events-none" role="status" aria-live="polite">
      <div
        className={`max-w-md mx-auto px-4 py-3.5 rounded-2xl border bg-raised text-[15px] font-semibold text-fg shadow-lg ${
          notification.type === 'rose' ? 'border-bad/60' : 'border-[#2E2A24]'
        }`}
      >
        {notification.message}
      </div>
    </div>
  );
}

/** Faixa no topo avisando que o descanso terminou. */
export function RestFinishedBanner({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-50 pt-safe bg-gold text-[#12100D]">
      <div className="max-w-md mx-auto px-5 py-3 flex items-center justify-between gap-3">
        <span className="text-[16px] font-extrabold">Descanso acabou. Hora da próxima série.</span>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] px-4 rounded-xl bg-[#12100D] text-gold text-[15px] font-bold cursor-pointer"
        >
          Ok
        </button>
      </div>
    </div>
  );
}
