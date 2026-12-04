/**
 * Regras puras da rotina de treino usadas pela tela principal: dias ativos, dia inicial,
 * montagem da semana ajustada pela análise áurea e séries iniciais de cada exercício.
 * Sem React e sem armazenamento — testável isoladamente.
 */
import type {
  BiometricMetrics,
  CheckinRecord,
  ExerciseItem,
  GoldenAnalysis,
  SetLog,
  UserProfile,
  WorkoutDay
} from '../types';
import { ALL_WEEK_DAYS, HYBRID_WORKOUT_TEMPLATE } from '../utils/constants';
import { getWeekdayIdFromTimestamp } from '../utils/dashboardLogic';

/** Dias usados quando o perfil ainda não tem dias de treino escolhidos. */
export const DEFAULT_TRAINING_DAYS = ['seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

export function resolveActiveDays(diasSelecionados: string[] | undefined): string[] {
  return Array.isArray(diasSelecionados) && diasSelecionados.length > 0
    ? diasSelecionados
    : DEFAULT_TRAINING_DAYS;
}

/** Hoje, se for dia de treino; senão o próximo dia de treino da semana. */
export function pickInitialDayId(activeDays: string[], nowMs: number): string {
  const todayId = getWeekdayIdFromTimestamp(nowMs);
  if (activeDays.includes(todayId)) return todayId;
  const order = ALL_WEEK_DAYS.map((d) => d.id);
  const todayIdx = order.indexOf(todayId);
  for (let offset = 1; offset <= 7; offset++) {
    const candidate = order[(todayIdx + offset) % 7];
    if (activeDays.includes(candidate)) return candidate;
  }
  return activeDays[0] || 'seg';
}

/** Séries iniciais de um exercício, partindo da última carga registrada. */
export function buildFreshSetsForExercise(
  ex: ExerciseItem,
  weights: Record<string, number>
): SetLog[] {
  const savedWeight = weights[ex.id] ?? ex.defaultWeight ?? 20;
  const targetReps = parseInt(String(ex.reps).split('-')[1] || ex.reps, 10) || 10;
  const totalSets = ex.totalSets || ex.baseSets || 3;
  return Array.from({ length: totalSets }, (_, idx) => ({
    setNumber: idx + 1,
    weight: savedWeight,
    reps: targetReps,
    rpe: 8,
    completed: false
  }));
}

/** Semana efetiva: rotina personalizada (ou modelo) nos dias ativos, com séries extras e cardio. */
export function buildDynamicWorkouts(params: {
  customAiWorkouts: WorkoutDay[] | null;
  goldenAnalysis: GoldenAnalysis;
  esporteComplementar: UserProfile['esporteComplementar'];
  activeSelectedDays: string[];
}): WorkoutDay[] {
  const { customAiWorkouts, goldenAnalysis, esporteComplementar, activeSelectedDays } = params;
  const baseSource = customAiWorkouts || HYBRID_WORKOUT_TEMPLATE;
  const { parts, needsFatLossProtocol } = goldenAnalysis;

  const mergedDays = ALL_WEEK_DAYS.filter((d) => activeSelectedDays.includes(d.id)).map((dayMeta) => {
    const foundInCustom = (baseSource || []).find((item) => item.id === dayMeta.id);
    const foundInTemplate =
      HYBRID_WORKOUT_TEMPLATE.find((item) => item.id === dayMeta.id) || HYBRID_WORKOUT_TEMPLATE[0];
    return foundInCustom || foundInTemplate;
  });

  const activeSource = mergedDays.length > 0 ? mergedDays : baseSource;

  return activeSource.map((day) => {
    const adjustedExercises = (day.exercises || []).map((ex) => {
      const partData = parts[ex.targetGroup] || parts.ombros;
      const extraSets = customAiWorkouts ? 0 : partData.extraSets;
      const totalSets = (Number(ex.baseSets) || 3) + extraSets;

      return {
        ...ex,
        extraSets,
        totalSets,
        colorZone: partData.colorZone,
        statusLabel: partData.statusLabel,
        deltaValue: partData.delta,
        partLabel: partData.shortLabel
      };
    });

    const cardioBlock =
      day.cardioBlock ||
      (needsFatLossProtocol
        ? {
            mode: 'PROTOCOLO DEFINIÇÃO ÁUREA (ZONA VERMELHA CINTURA)',
            badgeColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
            protocol:
              day.id === 'ter' || day.id === 'qui'
                ? '15 min Caminhada Inclinada (12% inclinação, 5.5 km/h - Zona 2 Lipolítica)'
                : '12 min HIIT Metabólico (Bike/Esteira: 30s Sprint Forte / 60s Recuperação Ativa)',
            caloriesEst: '190 - 250 kcal',
            stretching:
              '8 min Descompressão Lombar + Alongamento de Psoas e Cadeia Posterior + 4 séries de Stomach Vacuum.'
          }
        : {
            mode: 'CONDICIONAMENTO ATLÉTICO & PERFORMANCE HÍBRIDA',
            badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
            protocol:
              day.id === 'ter' || day.id === 'qui'
                ? `12 min Mobilidade Ativa + Agilidade/Pliometria preventiva (${esporteComplementar})`
                : '15 min Cardio Zona 2 Contínuo (Remo, Bike ou Corrida leve para VO2 Máx e recuperação)',
            caloriesEst: '140 - 180 kcal',
            stretching:
              '8 min Alongamento Miofascial Global (Foco em Dorsiflexão, Isquiotibiais e Cápsula do Ombro).'
          });

    const totalDaySets = adjustedExercises.reduce((acc, e) => acc + (e.totalSets || 3), 0);

    return {
      ...day,
      exercises: adjustedExercises,
      cardioBlock,
      totalDaySets
    };
  });
}

/** Novo check-in a partir das medidas atuais. */
export function buildCheckinRecord(params: {
  note: string;
  realCount: number;
  metrics: BiometricMetrics;
  goldenAnalysis: GoldenAnalysis;
  nowMs: number;
}): CheckinRecord {
  const { note, realCount, metrics, goldenAnalysis, nowMs } = params;
  return {
    id: `chk_${nowMs}`,
    note: note.trim() || `Check-in Biométrico #${realCount + 1}`,
    peso: metrics.peso,
    ombros: metrics.ombros,
    cintura: metrics.cintura,
    peito: metrics.peito,
    braco: metrics.braco,
    coxa: metrics.coxa,
    panturrilha: metrics.panturrilha,
    indiceAdonis: goldenAnalysis.indiceAdonisAtual,
    overallScore: goldenAnalysis.overallScore,
    dateFormatted: new Date(nowMs).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }),
    timestamp: nowMs
  };
}

/** Três check-ins de demonstração (90 dias, 45 dias, hoje), identificados como demo. */
export function buildDemoCheckins(
  nowMs: number,
  metrics: BiometricMetrics,
  goldenAnalysis: GoldenAnalysis
): CheckinRecord[] {
  const dayMs = 86400 * 1000;
  return [
    {
      id: 'chk_demo_1',
      note: 'Mês 1 // Ponto de Partida',
      peso: 98.5,
      ombros: 125.0,
      cintura: 100.5,
      peito: 94.0,
      braco: 36.5,
      coxa: 56.5,
      panturrilha: 42.0,
      indiceAdonis: +(125.0 / 100.5).toFixed(3),
      overallScore: 84.5,
      dateFormatted: '90 dias atrás',
      timestamp: nowMs - 90 * dayMs
    },
    {
      id: 'chk_demo_2',
      note: 'Mês 2 // Recalibração Híbrida',
      peso: 96.8,
      ombros: 127.2,
      cintura: 98.0,
      peito: 95.8,
      braco: 37.4,
      coxa: 57.2,
      panturrilha: 42.6,
      indiceAdonis: +(127.2 / 98.0).toFixed(3),
      overallScore: 87.8,
      dateFormatted: '45 dias atrás',
      timestamp: nowMs - 45 * dayMs
    },
    {
      id: 'chk_demo_3',
      note: 'Mês 3 // Medição Atual',
      peso: metrics.peso,
      ombros: metrics.ombros,
      cintura: metrics.cintura,
      peito: metrics.peito,
      braco: metrics.braco,
      coxa: metrics.coxa,
      panturrilha: metrics.panturrilha,
      indiceAdonis: goldenAnalysis.indiceAdonisAtual,
      overallScore: goldenAnalysis.overallScore,
      dateFormatted: 'Hoje',
      timestamp: nowMs
    }
  ];
}
