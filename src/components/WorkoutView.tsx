/**
 * Tela de treino simplificada: antes de começar mostra o treino do dia; durante o treino
 * mostra UM exercício por vez (peso, repetições, "Série feita") e o descanso em tela cheia.
 * Recebe as mesmas props da ArenaView antiga — a lógica de sessão continua no App.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Check, List, Minus, Plus, RefreshCw, X } from 'lucide-react';
import type { ArenaViewProps } from './ArenaView';
import { cleanDisplayText, estimateWorkoutDurationMin } from '../utils/dashboardLogic';
import { getExercisePreviousReference, resolveFocusedSetIndex } from '../utils/arenaLogic';

const fmtKg = (n: number) => String(Number(n) || 0).replace('.', ',');
const mmss = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

function Stepper(props: {
  label: string;
  value: string;
  unit?: string;
  onMinus: () => void;
  onPlus: () => void;
  minusLabel: string;
  plusLabel: string;
}) {
  return (
    <div className="rounded-[18px] border border-[#26221D] bg-surface py-4 pl-5 pr-4 flex items-center justify-between gap-3">
      <div>
        <p className="text-[14px] text-muted">{props.label}</p>
        <p className="text-[34px] leading-10 font-extrabold tabular-nums">
          {props.value}
          {props.unit && <span className="ml-1.5 text-[17px] font-semibold text-muted">{props.unit}</span>}
        </p>
      </div>
      <div className="flex gap-2.5">
        <button
          type="button"
          aria-label={props.minusLabel}
          onClick={props.onMinus}
          className="w-14 h-14 rounded-2xl border border-[#2E2A24] bg-raised flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <Minus className="w-6 h-6" />
        </button>
        <button
          type="button"
          aria-label={props.plusLabel}
          onClick={props.onPlus}
          className="w-14 h-14 rounded-2xl border border-[#2E2A24] bg-raised flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
}

export function WorkoutView(props: ArenaViewProps) {
  const {
    currentDayWorkout: workout,
    dynamicWorkouts,
    selectedDayId,
    onSelectDayId,
    activeExerciseIndex,
    setActiveExerciseIndex,
    sessionSets,
    onStepSetWeight,
    onStepSetReps,
    onToggleSetCompleted,
    onFinishWorkout,
    isSavingWorkout,
    swappingExerciseId,
    onSwapSingleExercise,
    timerSeconds,
    restTimerState,
    onAdjustRestTimer,
    onResetRestTimer,
    sessionStatus,
    showResumeBanner,
    onStartSession,
    onContinueResumedSession,
    onConfirmDiscardSession,
    onToggleStopwatch,
    lastExerciseWeights,
    workoutHistory
  } = props;

  const [showExitSheet, setShowExitSheet] = useState(false);
  const [showList, setShowList] = useState(false);

  const exercises = workout?.exercises || [];
  const totalSets = exercises.reduce((acc, ex) => acc + (sessionSets[ex.id]?.length || ex.totalSets || 3), 0);
  const doneSets = exercises.reduce(
    (acc, ex) => acc + (sessionSets[ex.id] || []).filter((s) => s.completed).length,
    0
  );
  const isExerciseDone = (id: string) => {
    const sets = sessionSets[id] || [];
    return sets.length > 0 && sets.every((s) => s.completed);
  };
  const allDone = exercises.length > 0 && exercises.every((ex) => isExerciseDone(ex.id));
  const inSession = sessionStatus !== 'not_started' || doneSets > 0;

  const index = Math.min(Math.max(0, activeExerciseIndex), Math.max(0, exercises.length - 1));
  const exercise = exercises[index];
  const sets = exercise ? sessionSets[exercise.id] || [] : [];
  const setIdx = resolveFocusedSetIndex(sets, null);
  const currentSet = sets[setIdx];

  // Ao reabrir o app com treino salvo, volta direto para o exercício
  useEffect(() => {
    if (showResumeBanner && inSession) onContinueResumedSession();
  }, [showResumeBanner, inSession, onContinueResumedSession]);

  // Exercício terminado → avança sozinho para o próximo que ainda tem séries
  useEffect(() => {
    if (!exercise || !isExerciseDone(exercise.id) || allDone) return;
    const next = exercises.findIndex((ex, i) => i > index && !isExerciseDone(ex.id));
    const fallback = exercises.findIndex((ex) => !isExerciseDone(ex.id));
    const target = next >= 0 ? next : fallback;
    if (target >= 0 && target !== index) setActiveExerciseIndex(target);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionSets, index, allDone]);

  // Mudar o peso/repetições da série atual leva junto as próximas séries que estavam iguais
  const stepFromCurrent = (field: 'weight' | 'reps', delta: number) => {
    if (!exercise || !currentSet) return;
    const base = Number(currentSet[field]) || 0;
    sets.forEach((s, i) => {
      if (i < setIdx || s.completed || (i > setIdx && (Number(s[field]) || 0) !== base)) return;
      if (field === 'weight') onStepSetWeight(exercise.id, i, delta);
      else onStepSetReps(exercise.id, i, delta);
    });
  };

  const previous = useMemo(
    () => (exercise ? getExercisePreviousReference(exercise, lastExerciseWeights, workoutHistory) : null),
    [exercise, lastExerciseWeights, workoutHistory]
  );

  const restVisible =
    restTimerState.isModalOpen && (restTimerState.status === 'running' || restTimerState.status === 'paused');

  // ------------------------------------------------------------------ Antes de começar
  if (!inSession) {
    const duration = workout ? estimateWorkoutDurationMin(workout) : 0;
    return (
      <div className="flex flex-col gap-5 text-fg">
        <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">Treino</h1>

        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5" role="tablist" aria-label="Escolher o dia">
          {dynamicWorkouts.map((day) => {
            const active = day.id === selectedDayId;
            return (
              <button
                key={day.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelectDayId(day.id)}
                className={`shrink-0 min-h-[44px] px-4 rounded-full text-[15px] font-bold cursor-pointer ${
                  active ? 'bg-fg text-[#12100D]' : 'bg-surface border border-[#26221D] text-muted'
                }`}
              >
                {day.shortDay.charAt(0) + day.shortDay.slice(1).toLowerCase()}
              </button>
            );
          })}
        </div>

        {workout ? (
          <section className="rounded-[20px] border border-[#26221D] bg-surface p-5 flex flex-col gap-4">
            <div>
              <h2 className="text-[24px] leading-[30px] font-extrabold">{cleanDisplayText(workout.title)}</h2>
              <p className="mt-1 text-[15px] text-muted">
                {exercises.length} exercícios · cerca de {duration} min
              </p>
            </div>
            <ul className="flex flex-col">
              {exercises.map((ex) => (
                <li key={ex.id} className="flex items-center justify-between gap-3 py-[11px] border-t border-[#221F1B] text-[16px]">
                  <span className="min-w-0">{cleanDisplayText(ex.name)}</span>
                  <span className="shrink-0 text-[15px] text-muted whitespace-nowrap">
                    {ex.totalSets || ex.baseSets} × {String(ex.reps).split('-').pop()}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => {
                setActiveExerciseIndex(0);
                onStartSession();
              }}
              className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer active:scale-[0.99] transition-transform"
            >
              Começar treino
            </button>
          </section>
        ) : (
          <p className="text-[16px] text-muted">Nenhum treino marcado. Escolha seus dias de treino no Perfil.</p>
        )}
      </div>
    );
  }

  // ------------------------------------------------------------------ Descanso (tela cheia)
  if (restVisible) {
    const nextLabel = exercise
      ? isExerciseDone(exercise.id)
        ? 'próximo exercício'
        : `${cleanDisplayText(exercise.name)}, série ${setIdx + 1}`
      : '';
    return (
      <div className="fixed inset-0 z-40 bg-ink text-fg flex flex-col items-center justify-center px-7 text-center pt-safe pb-safe">
        <p className="text-[17px] font-semibold text-muted">Descanso</p>
        <p className="mt-3 text-[88px] leading-[96px] font-extrabold tabular-nums" aria-live="polite">
          {mmss(timerSeconds)}
        </p>
        {nextLabel && <p className="mt-2 text-[16px] text-muted">A seguir: {nextLabel}</p>}
        <div className="mt-8 w-full max-w-sm flex gap-3">
          <button
            type="button"
            onClick={() => onAdjustRestTimer(15)}
            className="flex-1 h-14 rounded-[14px] border border-[#2E2A24] bg-raised text-[16px] font-bold cursor-pointer"
          >
            +15 s
          </button>
          <button
            type="button"
            onClick={onResetRestTimer}
            className="flex-1 h-14 rounded-[14px] bg-gold text-[#12100D] text-[16px] font-extrabold cursor-pointer"
          >
            Pular
          </button>
        </div>
      </div>
    );
  }

  // ------------------------------------------------------------------ Exercício atual
  const pct = totalSets > 0 ? Math.round((doneSets / totalSets) * 100) : 0;
  const bodyweight = currentSet ? Number(currentSet.weight) === 0 && !exercise?.defaultWeight : false;
  const canSwap = exercise ? !sets.some((s) => s.completed) : false;

  return (
    <div className="min-h-[calc(100vh-24px)] flex flex-col gap-5 pt-4 text-fg">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setShowExitSheet(true)}
          className="min-h-[44px] -ml-1 px-1 text-[16px] font-semibold text-muted cursor-pointer"
        >
          Sair
        </button>
        <span className="text-[15px] text-muted">
          {doneSets} de {totalSets} séries
        </span>
      </div>
      <div className="h-1 rounded-full bg-[#221F1B] overflow-hidden" aria-hidden="true">
        <div className="h-full bg-gold transition-all duration-300" style={{ width: `${pct}%` }} />
      </div>

      {sessionStatus === 'paused' && (
        <button
          type="button"
          onClick={onToggleStopwatch}
          className="w-full min-h-[48px] rounded-2xl border border-[#26221D] bg-surface text-[15px] font-bold cursor-pointer"
        >
          Treino pausado · tocar para retomar
        </button>
      )}

      {allDone ? (
        <div className="flex-1 flex flex-col gap-3 justify-center text-center">
          <h1 className="text-[28px] leading-9 font-extrabold">Todas as séries feitas</h1>
          <p className="text-[16px] text-muted">Termine para salvar o treino no seu histórico.</p>
        </div>
      ) : (
        exercise && (
          <>
            <div>
              <p className="text-[15px] text-muted">
                Exercício {index + 1} de {exercises.length}
              </p>
              <h1 className="mt-1.5 text-[28px] leading-[34px] font-extrabold">{cleanDisplayText(exercise.name)}</h1>
              <p className="mt-1.5 text-[15px] text-muted">
                {previous?.hasHistory && previous.lastWeightKg
                  ? `Última vez: ${fmtKg(previous.lastWeightKg)} kg`
                  : `Meta: ${exercise.reps} repetições`}
              </p>
            </div>

            <div className="flex gap-2" aria-label={`Série ${setIdx + 1} de ${sets.length}`}>
              {sets.map((s, i) => (
                <div
                  key={i}
                  className={`flex-1 py-2 rounded-[10px] text-center text-[13px] font-bold ${
                    s.completed
                      ? 'bg-[#2A2418] text-gold'
                      : i === setIdx
                      ? 'bg-fg text-[#12100D]'
                      : 'bg-[#1A1815] text-subtle'
                  }`}
                >
                  {s.completed ? <Check className="w-4 h-4 mx-auto" strokeWidth={3} /> : `Série ${i + 1}`}
                </div>
              ))}
            </div>

            {currentSet && (
              <div className="flex flex-col gap-3">
                {bodyweight ? (
                  <div className="rounded-[18px] border border-[#26221D] bg-surface py-4 px-5">
                    <p className="text-[14px] text-muted">Peso</p>
                    <p className="text-[22px] font-extrabold">Peso do corpo</p>
                  </div>
                ) : (
                  <Stepper
                    label="Peso"
                    value={fmtKg(Number(currentSet.weight))}
                    unit="kg"
                    minusLabel="Diminuir peso"
                    plusLabel="Aumentar peso"
                    onMinus={() => stepFromCurrent('weight', -2.5)}
                    onPlus={() => stepFromCurrent('weight', 2.5)}
                  />
                )}
                <Stepper
                  label="Repetições"
                  value={String(currentSet.reps)}
                  minusLabel="Menos repetições"
                  plusLabel="Mais repetições"
                  onMinus={() => stepFromCurrent('reps', -1)}
                  onPlus={() => stepFromCurrent('reps', 1)}
                />
              </div>
            )}
          </>
        )
      )}

      <div className="flex-1" />

      {allDone ? (
        <button
          type="button"
          disabled={isSavingWorkout}
          onClick={onFinishWorkout}
          className="h-[60px] rounded-2xl bg-gold text-[#12100D] text-[18px] font-extrabold cursor-pointer disabled:opacity-60"
        >
          Terminar treino
        </button>
      ) : (
        exercise &&
        currentSet && (
          <button
            type="button"
            onClick={() => onToggleSetCompleted(exercise, setIdx)}
            className="h-[60px] rounded-2xl bg-gold text-[#12100D] text-[18px] font-extrabold cursor-pointer active:scale-[0.99] transition-transform"
          >
            Série feita
          </button>
        )
      )}

      {!allDone && exercise && (
        <div className="flex justify-between">
          <button
            type="button"
            onClick={() => setShowList(true)}
            className="min-h-[44px] flex items-center gap-2 text-[15px] font-semibold text-muted cursor-pointer"
          >
            <List className="w-[18px] h-[18px]" /> Ver exercícios
          </button>
          {canSwap && (
            <button
              type="button"
              disabled={swappingExerciseId === exercise.id}
              onClick={() => onSwapSingleExercise(exercise, 'Aparelho ocupado')}
              className="min-h-[44px] flex items-center gap-2 text-[15px] font-semibold text-muted cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-[18px] h-[18px]" /> Trocar exercício
            </button>
          )}
        </div>
      )}

      {/* Lista de exercícios para pular para outro */}
      {showList && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end" onClick={() => setShowList(false)}>
          <div
            className="w-full max-w-md mx-auto rounded-t-3xl bg-surface border-t border-[#26221D] p-5 pb-8 pb-safe"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Exercícios do treino"
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-[20px] font-extrabold">Exercícios</h2>
              <button type="button" aria-label="Fechar" onClick={() => setShowList(false)} className="w-11 h-11 flex items-center justify-center text-muted cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>
            <ul>
              {exercises.map((ex, i) => {
                const exSets = sessionSets[ex.id] || [];
                const done = exSets.filter((s) => s.completed).length;
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveExerciseIndex(i);
                        setShowList(false);
                      }}
                      className={`w-full min-h-[56px] flex items-center justify-between gap-3 border-t border-[#221F1B] text-left text-[16px] cursor-pointer ${
                        i === index ? 'text-gold font-bold' : ''
                      }`}
                    >
                      <span className="min-w-0">{cleanDisplayText(ex.name)}</span>
                      <span className="shrink-0 text-[15px] text-muted">
                        {done}/{exSets.length || ex.totalSets}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Sair do treino */}
      {showExitSheet && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end" onClick={() => setShowExitSheet(false)}>
          <div
            className="w-full max-w-md mx-auto rounded-t-3xl bg-surface border-t border-[#26221D] p-5 pb-8 pb-safe flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Sair do treino"
          >
            <h2 className="text-[20px] font-extrabold">Sair do treino?</h2>
            <p className="text-[15px] text-muted">
              Você fez {doneSets} de {totalSets} séries.
            </p>
            {doneSets > 0 && (
              <button
                type="button"
                disabled={isSavingWorkout}
                onClick={() => {
                  setShowExitSheet(false);
                  onFinishWorkout();
                }}
                className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[16px] font-extrabold cursor-pointer"
              >
                Terminar e salvar
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowExitSheet(false)}
              className="h-14 rounded-[14px] border border-[#2E2A24] bg-raised text-[16px] font-bold cursor-pointer"
            >
              Continuar treinando
            </button>
            <button
              type="button"
              onClick={() => {
                setShowExitSheet(false);
                onConfirmDiscardSession();
              }}
              className="min-h-[48px] text-[15px] font-bold text-bad cursor-pointer"
            >
              Descartar treino (não salva)
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
