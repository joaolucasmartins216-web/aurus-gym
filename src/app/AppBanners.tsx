import React from 'react';
import { Flame, Sparkles } from 'lucide-react';
import type { ToastState } from './useToast';

/** Aviso flutuante no canto superior. */
export function ToastBanner({ notification }: { notification: ToastState | null }) {
  if (!notification) return null;
  return (
    <div className="fixed top-4 right-4 z-50 max-w-md">
      <div
        className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md ${
          notification.type === 'emerald'
            ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
            : notification.type === 'rose'
            ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
            : 'bg-surface/95 border-gold/50 text-amber-200'
        }`}
      >
        <Sparkles className="w-5 h-5 shrink-0 text-gold" />
        <span className="text-sm font-semibold">{notification.message}</span>
      </div>
    </div>
  );
}

/** Faixa no topo avisando que o descanso terminou. */
export function RestFinishedBanner({ visible, onDismiss }: { visible: boolean; onDismiss: () => void }) {
  if (!visible) return null;
  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-stone-950 px-4 py-3 shadow-2xl flex items-center justify-between">
      <div className="flex items-center gap-3 mx-auto">
        <Flame className="w-6 h-6 animate-pulse" />
        <span className="font-black tracking-wide text-xs sm:text-sm uppercase">
          Recuperação Completa! Ataque a próxima série mantendo a cadência biomecânica!
        </span>
        <button
          onClick={onDismiss}
          className="ml-3 px-3 py-1 bg-stone-950 text-amber-400 rounded-lg text-xs font-bold hover:bg-stone-900 transition"
        >
          PRONTO
        </button>
      </div>
    </div>
  );
}
