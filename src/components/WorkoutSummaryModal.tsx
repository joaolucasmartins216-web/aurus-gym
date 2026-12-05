import React from 'react';
import { Check } from 'lucide-react';
import { CompletedWorkout } from '../types';
import { cleanDisplayText } from '../utils/dashboardLogic';

interface WorkoutSummaryModalProps {
  completedWorkout: CompletedWorkout | null;
  workoutHistory: CompletedWorkout[];
  onUpdateSummaryMeta: (workoutId: string, rpe: number | undefined, notes: string) => void;
  onGoHome: () => void;
  onGoHistory: () => void;
}

/** "Como foi?" guarda o esforço no mesmo campo (RPE) de antes, só que em palavras. */
const FEELINGS: Array<{ label: string; rpe: number }> = [
  { label: 'Leve', rpe: 7 },
  { label: 'Na medida', rpe: 8 },
  { label: 'Pesado', rpe: 9.5 }
];

const fmtKg = (n: number) => String(+Number(n).toFixed(1)).replace('.', ',');

export const WorkoutSummaryModal: React.FC<WorkoutSummaryModalProps> = ({
  completedWorkout,
  onUpdateSummaryMeta,
  onGoHome,
  onGoHistory
}) => {
  if (!completedWorkout) return null;

  const durationMin = Math.max(1, Math.round((completedWorkout.durationSec || 60) / 60));
  const records = completedWorkout.exercisesSummary.filter(
    (ex) =>
      ex.isPersonalRecord &&
      typeof ex.previousBestWeight === 'number' &&
      ex.previousBestWeight > 0 &&
      ex.maxWeight > ex.previousBestWeight
  );
  const done = completedWorkout.exercisesSummary.filter((ex) => ex.setsCompleted > 0);
  const currentRpe =
    typeof completedWorkout.sessionRpe === 'number' && !Number.isNaN(completedWorkout.sessionRpe)
      ? completedWorkout.sessionRpe
      : undefined;
  const notes = completedWorkout.sessionNotes ?? '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Treino concluído"
      className="fixed inset-0 z-50 bg-ink text-fg overflow-y-auto"
    >
      <div className="max-w-md mx-auto px-5 pt-safe pb-10 flex flex-col gap-6">
        <div className="pt-10 flex flex-col gap-4">
          <div className="w-14 h-14 rounded-full bg-gold text-[#12100D] flex items-center justify-center">
            <Check className="w-8 h-8" strokeWidth={3} />
          </div>
          <div>
            <h1 className="text-[30px] leading-9 font-extrabold">Treino concluído</h1>
            <p className="mt-1 text-[16px] text-muted">{cleanDisplayText(completedWorkout.title)} · bom trabalho</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          {[
            { label: 'Tempo', value: `${durationMin} min` },
            { label: 'Séries', value: String(completedWorkout.completedSets) },
            { label: 'Recordes', value: String(records.length) }
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-[#26221D] bg-surface p-3.5">
              <p className="text-[13px] text-muted">{s.label}</p>
              <p className="mt-1 text-[22px] font-extrabold tabular-nums">{s.value}</p>
            </div>
          ))}
        </div>

        {records.map((r) => (
          <p key={r.exerciseId} className="rounded-2xl border border-[#26221D] bg-surface p-4 text-[16px] leading-6">
            Novo recorde no <strong>{cleanDisplayText(r.name)}</strong>: {fmtKg(r.maxWeight)} kg
            {r.bestSetReps ? ` × ${r.bestSetReps}` : ''}
          </p>
        ))}

        {done.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="text-[18px] font-extrabold">O que você fez</h2>
            <ul className="rounded-[20px] border border-[#26221D] bg-surface px-4">
              {done.map((ex, i) => (
                <li
                  key={ex.exerciseId}
                  className={`flex items-center justify-between gap-3 py-3 text-[15px] ${i > 0 ? 'border-t border-[#221F1B]' : ''}`}
                >
                  <span className="min-w-0">{cleanDisplayText(ex.name)}</span>
                  <span className="shrink-0 text-muted tabular-nums">
                    {ex.setsCompleted} × {ex.maxWeight > 0 ? `${fmtKg(ex.maxWeight)} kg` : 'peso do corpo'}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="flex flex-col gap-2">
          <h2 className="text-[18px] font-extrabold">Como foi?</h2>
          <div className="grid grid-cols-3 gap-2">
            {FEELINGS.map((f) => {
              const selected = currentRpe === f.rpe;
              return (
                <button
                  key={f.label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUpdateSummaryMeta(completedWorkout.id, selected ? undefined : f.rpe, notes)}
                  className={`min-h-[48px] rounded-[14px] text-[15px] font-bold cursor-pointer ${
                    selected ? 'bg-fg text-[#12100D]' : 'bg-surface border border-[#26221D] text-muted'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer"
          >
            Voltar ao início
          </button>
          <button
            type="button"
            onClick={onGoHistory}
            className="min-h-[48px] text-[15px] font-bold text-muted cursor-pointer"
          >
            Ver meu progresso
          </button>
        </div>
      </div>
    </div>
  );
};
