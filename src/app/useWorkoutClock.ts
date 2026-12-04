/**
 * Relógios da sessão de treino: cronômetro principal e descanso, ambos guiados por
 * timestamps (continuam corretos com o app em segundo plano), com aviso de fim de descanso.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ActiveWorkoutSession, AppPreferences, RestTimerState, StopwatchState } from '../types';
import {
  adjustRestTimerState,
  computeMainElapsedSec,
  computeRestRemainingSec,
  createInitialRestTimerState,
  createInitialStopwatchState,
  skipRestTimerState,
  syncRestTimerState,
  togglePauseRestTimerState
} from '../utils/sessionEngine';

function playRestFinishedFeedback(preferences: AppPreferences) {
  if (preferences.vibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      navigator.vibrate([120, 60, 120]);
    } catch {
      // ignore
    }
  }
  if (preferences.restSoundEnabled && typeof window !== 'undefined') {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 880;
        gain.gain.value = 0.08;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.18);
      }
    } catch {
      // ignore
    }
  }
}

export function useWorkoutClock(
  initialSession: ActiveWorkoutSession | null,
  preferences: AppPreferences
) {
  const [stopwatch, setStopwatch] = useState<StopwatchState>(
    () => initialSession?.stopwatch ?? createInitialStopwatchState()
  );
  const [restTimer, setRestTimer] = useState<RestTimerState>(
    () => initialSession?.restTimer ?? createInitialRestTimerState(60)
  );
  const prevRestStatusRef = useRef<RestTimerState['status']>(
    initialSession?.restTimer.status ?? 'idle'
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [timerFinishedAlert, setTimerFinishedAlert] = useState(false);

  // Alerta, som e vibração quando o descanso passa de "rodando" para "concluído"
  useEffect(() => {
    if (prevRestStatusRef.current === 'running' && restTimer.status === 'completed') {
      setTimerFinishedAlert(true);
      playRestFinishedFeedback(preferences);
    }
    prevRestStatusRef.current = restTimer.status;
  }, [restTimer.status, preferences.restSoundEnabled, preferences.vibrationEnabled]);

  /** Recalcula os relógios a partir do horário atual (usado ao voltar do segundo plano). */
  const resyncClocks = useCallback(() => {
    const currentNow = Date.now();
    setNowMs(currentNow);
    setRestTimer((prev) => syncRestTimerState(prev, currentNow).nextState);
  }, []);

  // Tique a cada 500 ms enquanto algum relógio roda + ressincronia ao voltar o foco
  useEffect(() => {
    resyncClocks();

    const isAnyTimerRunning = stopwatch.status === 'running' || restTimer.status === 'running';

    let intervalId: ReturnType<typeof setInterval> | null = null;
    if (isAnyTimerRunning) {
      intervalId = setInterval(resyncClocks, 500);
    }

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        resyncClocks();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', resyncClocks);

    return () => {
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', resyncClocks);
    };
  }, [stopwatch.status, restTimer.status, restTimer.endTimeMs, resyncClocks]);

  // Gancho determinístico para testes automatizados de segundo plano/pausa
  useEffect(() => {
    (window as any).__AURUS_SIMULATE_TIME_ADVANCE_MS__ = (deltaMs: number) => {
      const shift = Math.max(0, Number(deltaMs) || 0);
      const currentNow = Date.now();
      setStopwatch((prev) => ({
        ...prev,
        startedAtMs: prev.startedAtMs !== null ? prev.startedAtMs - shift : null,
        lastResumedAtMs:
          prev.status === 'running' && prev.lastResumedAtMs !== null
            ? prev.lastResumedAtMs - shift
            : prev.lastResumedAtMs
      }));
      setRestTimer((prev) => {
        if (prev.status === 'running' && prev.endTimeMs !== null) {
          const shiftedEnd = prev.endTimeMs - shift;
          return syncRestTimerState({ ...prev, endTimeMs: shiftedEnd }, currentNow).nextState;
        }
        return prev;
      });
      setNowMs(currentNow);
    };
    return () => {
      delete (window as any).__AURUS_SIMULATE_TIME_ADVANCE_MS__;
    };
  }, []);

  const workoutElapsedSec = useMemo(() => computeMainElapsedSec(stopwatch, nowMs), [stopwatch, nowMs]);
  const timerSeconds = useMemo(() => computeRestRemainingSec(restTimer, nowMs), [restTimer, nowMs]);

  const adjustRestTimer = useCallback((deltaSec: number) => {
    const currentNow = Date.now();
    setRestTimer((prev) => adjustRestTimerState(prev, deltaSec, currentNow));
    setNowMs(currentNow);
  }, []);

  const togglePauseRestTimer = useCallback(() => {
    const currentNow = Date.now();
    setRestTimer((prev) => togglePauseRestTimerState(prev, currentNow));
    setNowMs(currentNow);
  }, []);

  const resetRestTimer = useCallback(() => {
    setRestTimer((prev) => skipRestTimerState(prev));
  }, []);

  const minimizeRestModal = useCallback(() => {
    setRestTimer((prev) => ({ ...prev, isModalOpen: false }));
  }, []);

  return {
    stopwatch,
    setStopwatch,
    restTimer,
    setRestTimer,
    nowMs,
    setNowMs,
    timerFinishedAlert,
    setTimerFinishedAlert,
    workoutElapsedSec,
    timerSeconds,
    resyncClocks,
    adjustRestTimer,
    togglePauseRestTimer,
    resetRestTimer,
    minimizeRestModal
  };
}
