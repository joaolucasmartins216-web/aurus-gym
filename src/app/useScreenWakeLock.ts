import { useEffect } from 'react';

/** Mantém a tela acesa enquanto `active` for verdadeiro (quando o aparelho permite). */
export function useScreenWakeLock(active: boolean) {
  useEffect(() => {
    let wakeLockSentinel: any = null;
    if (active && typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      (navigator as any).wakeLock
        .request('screen')
        .then((sentinel: any) => {
          wakeLockSentinel = sentinel;
        })
        .catch(() => {
          // permissão negada ou indisponível: segue sem manter a tela acesa
        });
    }
    return () => {
      if (wakeLockSentinel && typeof wakeLockSentinel.release === 'function') {
        wakeLockSentinel.release().catch(() => {});
      }
    };
  }, [active]);
}
