import React, { useMemo } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import {
  BiometricMetrics,
  CheckinRecord,
  CompletedWorkout,
  GoldenAnalysis,
  UserProfile,
  WorkoutDay
} from '../types';
import { ALL_WEEK_DAYS } from '../utils/constants';
import {
  calculateCurrentWeekStats,
  cleanDisplayText,
  estimateWorkoutDurationMin,
  isUserDataConfirmed,
  resolveWorkoutSchedule,
  splitCheckinsByOrigin
} from '../utils/dashboardLogic';

interface DashboardHomeViewProps {
  profile: UserProfile;
  metrics: BiometricMetrics;
  goldenAnalysis: GoldenAnalysis;
  onboardingCompleted: boolean;
  dynamicWorkouts: WorkoutDay[];
  currentDayWorkout: WorkoutDay;
  selectedDayId: string;
  onSelectDayId: (dayId: string) => void;
  workoutHistory: CompletedWorkout[];
  checkins: CheckinRecord[];
  lastExerciseWeights: Record<string, number>;
  onClearDemoCheckins?: () => void;
  onOpenDailyGuide?: () => void;
  onNavigateTab: (tab: string) => void;
  onStartWorkoutSession?: (dayId?: string) => void;
  isSessionActive?: boolean;
}

const WEEK_LETTERS: Record<string, string> = {
  seg: 'S', ter: 'T', qua: 'Q', qui: 'Q', sex: 'S', sab: 'S', dom: 'D'
};

/** Formata nomes digitados em caixa alta ("MARIA SILVA" → "Maria Silva"). */
function toDisplayName(raw: string): string {
  const name = (raw || 'Atleta').trim() || 'Atleta';
  if (name === name.toUpperCase() && name.length > 1) {
    return name
      .toLowerCase()
      .split(/\s+/)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  }
  return name;
}

function formatMinutes(sec: number): string {
  const min = Math.max(1, Math.round(sec / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

export function DashboardHomeView({
  profile,
  metrics,
  onboardingCompleted,
  dynamicWorkouts,
  currentDayWorkout,
  selectedDayId,
  onSelectDayId,
  workoutHistory,
  checkins,
  onClearDemoCheckins,
  onNavigateTab,
  onStartWorkoutSession,
  isSessionActive = false
}: DashboardHomeViewProps) {
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bom dia';
    if (hour < 18) return 'Boa tarde';
    return 'Boa noite';
  }, []);

  const todayLabel = useMemo(() => {
    const text = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return text.charAt(0).toUpperCase() + text.slice(1);
  }, []);

  const userConfirmedData = useMemo(
    () => isUserDataConfirmed({ onboardingCompleted, profile, metrics }),
    [onboardingCompleted, profile, metrics]
  );

  const { demoCheckins } = useMemo(() => splitCheckinsByOrigin(checkins), [checkins]);

  const stats = useMemo(() => {
    const targetDays = Math.max(1, profile.diasSemana || dynamicWorkouts.length || 1);
    return calculateCurrentWeekStats(workoutHistory, targetDays);
  }, [workoutHistory, profile.diasSemana, dynamicWorkouts.length]);

  const schedule = useMemo(
    () => resolveWorkoutSchedule(dynamicWorkouts, selectedDayId, stats.trainedWeekdayIds),
    [dynamicWorkouts, selectedDayId, stats.trainedWeekdayIds]
  );

  const workout = schedule.displayedWorkout || currentDayWorkout;
  const durationMin = useMemo(() => estimateWorkoutDurationMin(workout), [workout]);

  const startWorkout = () => {
    if (onStartWorkoutSession) {
      onStartWorkoutSession(workout?.id);
      return;
    }
    if (workout?.id) onSelectDayId(workout.id);
    onNavigateTab('executar');
  };

  return (
    <div className="flex flex-col gap-6 pb-2 text-fg">
      <section>
        <p className="text-[15px] text-muted">{todayLabel}</p>
        <h1 className="mt-1 text-[30px] leading-9 font-extrabold tracking-tight">
          {greeting}, {toDisplayName(profile.nome)}
        </h1>
      </section>

      {!userConfirmedData && (
        <button
          type="button"
          onClick={() => onNavigateTab('questionario')}
          className="w-full text-left rounded-2xl border border-[#26221D] bg-surface px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
        >
          <span className="text-[15px] leading-snug">
            Complete seu perfil para o app sugerir os pesos certos para você.
          </span>
          <ChevronRight className="w-5 h-5 text-muted shrink-0" />
        </button>
      )}

      {/* TREINO DO DIA */}
      <section className="rounded-[20px] border border-[#26221D] bg-surface p-5 flex flex-col gap-4">
        {workout ? (
          <>
            <div>
              <p className="text-[14px] font-bold text-gold">
                {isSessionActive ? 'Treino em andamento' : schedule.badgeLabel}
              </p>
              <h2 className="mt-1 text-[24px] leading-[30px] font-extrabold">
                {cleanDisplayText(workout.title)}
              </h2>
              <p className="mt-1 text-[15px] text-muted">
                {workout.exercises.length} exercícios · cerca de {durationMin} min
              </p>
            </div>

            <ul className="flex flex-col">
              {workout.exercises.map((ex) => (
                <li
                  key={ex.id}
                  className="flex items-center justify-between gap-3 py-[11px] border-t border-[#221F1B] text-[16px]"
                >
                  <span className="min-w-0">{cleanDisplayText(ex.name)}</span>
                  <span className="shrink-0 text-[15px] text-muted whitespace-nowrap">
                    {ex.totalSets || ex.baseSets} × {String(ex.reps).split('-').pop()}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={startWorkout}
              className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer active:scale-[0.99] transition-transform"
            >
              {isSessionActive ? 'Continuar treino' : 'Começar treino'}
            </button>
          </>
        ) : (
          <p className="text-[16px] text-muted">
            Nenhum treino marcado. Escolha seus dias de treino no Perfil.
          </p>
        )}
      </section>

      {/* SEMANA */}
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[18px] font-extrabold">Esta semana</h3>
          <span className="text-[15px] text-muted">
            {stats.trainedDaysCount} de {stats.targetWeeklyDays} treinos
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {ALL_WEEK_DAYS.map((day) => {
            const trained = (stats.sessionsPerWeekday[day.id] || 0) > 0;
            const isToday = schedule.todayWeekdayId === day.id;
            const planned = dynamicWorkouts.some((w) => w.id === day.id);
            return (
              <div key={day.id} className="flex flex-col items-center gap-1.5" aria-label={`${day.full}: ${trained ? 'treinou' : planned ? 'dia de treino' : 'descanso'}`}>
                <span className="text-[13px] text-muted">{WEEK_LETTERS[day.id] || day.short.charAt(0)}</span>
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center ${
                    trained
                      ? 'bg-gold text-[#12100D]'
                      : isToday
                      ? 'border-2 border-gold'
                      : planned
                      ? 'bg-raised'
                      : 'bg-transparent border border-[#221F1B]'
                  }`}
                >
                  {trained && <Check className="w-4 h-4" strokeWidth={3} />}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ÚLTIMO TREINO */}
      {stats.lastWorkout && (
        <button
          type="button"
          onClick={() => onNavigateTab('evolucao')}
          className="w-full text-left rounded-2xl border border-[#26221D] bg-surface p-4 flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-[14px] text-muted">Último treino</p>
            <p className="mt-0.5 text-[16px] font-bold truncate">
              {cleanDisplayText(stats.lastWorkout.title)} · {stats.lastWorkout.dateFormatted}
            </p>
          </div>
          <span className="shrink-0 text-[15px] text-muted">
            {formatMinutes(stats.lastWorkout.durationSec)}
          </span>
        </button>
      )}

      {demoCheckins.length > 0 && onClearDemoCheckins && (
        <div className="flex items-center justify-between gap-3 text-[14px] text-muted">
          <span>Há medidas de exemplo no seu histórico.</span>
          <button type="button" onClick={onClearDemoCheckins} className="min-h-[44px] font-bold text-gold cursor-pointer">
            Apagar
          </button>
        </div>
      )}
    </div>
  );
}
