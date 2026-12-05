/**
 * Aba Progresso simplificada: números da rotina, evolução dos pesos, a estátua 3D com
 * a proporção explicada em frases simples e o histórico de treinos.
 */
import React, { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type {
  BiometricMetrics,
  BodyPartAnalysis,
  BodyPartKey,
  CheckinRecord,
  CompletedWorkout,
  GoldenAnalysis,
  UserProfile
} from '../types';
import { LazyHolographicBody3D } from './LazyHolographicBody3D';
import { cleanDisplayText, isDemoCheckin, isUserDataConfirmed } from '../utils/dashboardLogic';

interface ProgressViewProps {
  profile: UserProfile;
  metrics: BiometricMetrics;
  goldenAnalysis: GoldenAnalysis;
  onboardingCompleted: boolean;
  checkins: CheckinRecord[];
  workoutHistory: CompletedWorkout[];
  onNavigateTab: (tab: string) => void;
}

const BODY_ORDER: BodyPartKey[] = ['ombros', 'peito', 'braco', 'coxa', 'panturrilha', 'cintura'];

const fmt = (n: number) => String(+Number(n).toFixed(1)).replace('.', ',');
const signed = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmt(Math.abs(n))}`;

function partSentence(p: BodyPartAnalysis): { text: string; onTarget: boolean } {
  if (!p.current) return { text: 'sem medida', onTarget: false };
  if (p.isReductionTarget) {
    const excess = p.current - p.ideal;
    return excess > 1
      ? { text: `${fmt(excess)} cm acima do ideal`, onTarget: false }
      : { text: 'no ponto', onTarget: true };
  }
  return p.delta > 1
    ? { text: `faltam ${fmt(p.delta)} cm`, onTarget: false }
    : { text: 'no ponto', onTarget: true };
}

function formatDuration(sec: number): string {
  const min = Math.max(1, Math.round((sec || 0) / 60));
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h}h ${m}min` : `${h}h`;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[#26221D] bg-surface p-3.5">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-[22px] font-extrabold tabular-nums">{value}</p>
    </div>
  );
}

export function ProgressView({
  profile,
  metrics,
  goldenAnalysis,
  onboardingCompleted,
  checkins,
  workoutHistory,
  onNavigateTab
}: ProgressViewProps) {
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [selectedPart, setSelectedPart] = useState<BodyPartKey | null>(null);

  const history = useMemo(
    () => [...workoutHistory].sort((a, b) => b.timestamp - a.timestamp),
    [workoutHistory]
  );

  const stats = useMemo(() => {
    const now = new Date();
    const thisMonth = history.filter((w) => {
      const d = new Date(w.timestamp);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const totalSec = history.reduce((acc, w) => acc + (w.durationSec || 0), 0);
    return { total: history.length, thisMonth, hours: Math.round(totalSec / 3600) };
  }, [history]);

  // Evolução do peso por exercício: primeira vez × última vez
  const weightProgress = useMemo(() => {
    const byExercise = new Map<string, { name: string; first: number; last: number; lastTs: number }>();
    [...history].reverse().forEach((w) => {
      (w.exercisesSummary || []).forEach((ex) => {
        const kg = Number(ex.maxWeight) || 0;
        if (kg <= 0) return;
        const item = byExercise.get(ex.exerciseId);
        if (!item) byExercise.set(ex.exerciseId, { name: ex.name, first: kg, last: kg, lastTs: w.timestamp });
        else {
          item.last = kg;
          item.lastTs = w.timestamp;
        }
      });
    });
    return [...byExercise.values()].sort((a, b) => b.lastTs - a.lastTs).slice(0, 6);
  }, [history]);

  // Medidas: primeira × última medição real
  const measureChange = useMemo(() => {
    const real = checkins.filter((c) => !isDemoCheckin(c)).sort((a, b) => a.timestamp - b.timestamp);
    if (real.length < 2) return null;
    const first = real[0];
    const last = real[real.length - 1];
    const items = [
      { label: 'Peso', unit: 'kg', diff: last.peso - first.peso },
      { label: 'Ombros', unit: 'cm', diff: last.ombros - first.ombros },
      { label: 'Cintura', unit: 'cm', diff: last.cintura - first.cintura },
      { label: 'Braços', unit: 'cm', diff: last.braco - first.braco }
    ].filter((i) => Number.isFinite(i.diff));
    return { since: first.dateFormatted, items };
  }, [checkins]);

  const hasMeasures = isUserDataConfirmed({ onboardingCompleted, profile, metrics });
  const parts = BODY_ORDER.map((k) => goldenAnalysis.parts[k]).filter(Boolean);
  const score = Math.round(goldenAnalysis.overallScore || 0);
  const visibleHistory = showAllHistory ? history : history.slice(0, 5);

  return (
    <div className="flex flex-col gap-7 pb-2 text-fg">
      <h1 className="text-[30px] leading-9 font-extrabold tracking-tight">Progresso</h1>

      <section className="grid grid-cols-3 gap-2.5">
        <Stat label="Treinos" value={String(stats.total)} />
        <Stat label="Este mês" value={String(stats.thisMonth)} />
        <Stat label="Horas" value={String(stats.hours)} />
      </section>

      {/* PESOS */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-extrabold">Seus pesos</h2>
        {weightProgress.length === 0 ? (
          <p className="text-[15px] text-muted">Termine um treino e seus pesos aparecem aqui.</p>
        ) : (
          <ul className="rounded-[20px] border border-[#26221D] bg-surface px-4">
            {weightProgress.map((ex, i) => {
              const diff = ex.last - ex.first;
              return (
                <li
                  key={ex.name + i}
                  className={`flex items-center justify-between gap-3 py-3.5 text-[16px] ${i > 0 ? 'border-t border-[#221F1B]' : ''}`}
                >
                  <span className="min-w-0">{cleanDisplayText(ex.name)}</span>
                  <span className="shrink-0 text-right">
                    <span className="font-bold tabular-nums">{fmt(ex.last)} kg</span>
                    {diff !== 0 && (
                      <span className="block text-[13px] text-muted tabular-nums">{signed(diff)} kg desde o início</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* CORPO */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-extrabold">Seu corpo</h2>
        {!hasMeasures ? (
          <div className="rounded-[20px] border border-[#26221D] bg-surface p-5 flex flex-col gap-4">
            <p className="text-[16px] leading-6">
              Coloque suas medidas (ombros, cintura, braços…) para ver quanto falta em cada parte do corpo.
            </p>
            <button
              type="button"
              onClick={() => onNavigateTab('questionario')}
              className="h-14 rounded-[14px] bg-gold text-[#12100D] text-[17px] font-extrabold cursor-pointer"
            >
              Colocar medidas
            </button>
          </div>
        ) : (
          <div className="rounded-[20px] border border-[#26221D] bg-surface overflow-hidden">
            <div className="h-[300px] overflow-hidden">
              <LazyHolographicBody3D
                parts={goldenAnalysis.parts}
                metrics={metrics}
                variant="hero"
                selectedPartKey={selectedPart}
                onSelectPart={setSelectedPart}
                className="h-full"
              />
            </div>
            <div className="p-5 pt-3 flex flex-col gap-4">
              <div>
                <p className="text-[18px] font-extrabold">Você está {score}% perto da proporção ideal</p>
                <p className="mt-1.5 text-[15px] leading-[22px] text-muted">
                  Proporção ideal é o tamanho de ombros, peito, braços e pernas que combina com a sua altura e o
                  seu pulso, como nas estátuas gregas.
                </p>
              </div>
              <ul>
                {parts.map((p) => {
                  const s = partSentence(p);
                  const selected = selectedPart === p.key;
                  return (
                    <li key={p.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedPart(selected ? null : p.key)}
                        className={`w-full min-h-[48px] flex items-center justify-between gap-3 border-t border-[#221F1B] text-left text-[16px] cursor-pointer ${
                          selected ? 'font-bold' : ''
                        }`}
                      >
                        <span>{p.shortLabel}</span>
                        <span className={`flex items-center gap-1.5 text-[15px] ${s.onTarget ? 'text-gold' : 'text-muted'}`}>
                          {s.onTarget && <Check className="w-4 h-4" strokeWidth={3} />}
                          {s.text}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {measureChange && measureChange.items.length > 0 && (
                <p className="text-[15px] leading-[22px] text-muted">
                  Desde {measureChange.since}:{' '}
                  {measureChange.items.map((i) => `${i.label} ${signed(i.diff)} ${i.unit}`).join(' · ')}
                </p>
              )}
              <button
                type="button"
                onClick={() => onNavigateTab('questionario')}
                className="h-12 rounded-[14px] border border-[#2E2A24] bg-raised text-[16px] font-bold cursor-pointer"
              >
                Atualizar medidas
              </button>
            </div>
          </div>
        )}
      </section>

      {/* HISTÓRICO */}
      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-extrabold">Treinos feitos</h2>
        {history.length === 0 ? (
          <p className="text-[15px] text-muted">Nenhum treino salvo ainda.</p>
        ) : (
          <>
            <ul className="rounded-[20px] border border-[#26221D] bg-surface px-4">
              {visibleHistory.map((w, i) => (
                <li
                  key={w.id}
                  className={`flex items-center justify-between gap-3 py-3.5 ${i > 0 ? 'border-t border-[#221F1B]' : ''}`}
                >
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold truncate">{cleanDisplayText(w.title)}</p>
                    <p className="text-[14px] text-muted">{w.dateFormatted}</p>
                  </div>
                  <div className="shrink-0 text-right text-[14px] text-muted">
                    <p>{formatDuration(w.durationSec)}</p>
                    <p>
                      {w.completedSets} séries
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {history.length > 5 && (
              <button
                type="button"
                onClick={() => setShowAllHistory((v) => !v)}
                className="min-h-[44px] text-[15px] font-bold text-muted cursor-pointer"
              >
                {showAllHistory ? 'Mostrar menos' : `Ver todos (${history.length})`}
              </button>
            )}
          </>
        )}
      </section>
    </div>
  );
}
