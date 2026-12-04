/**
 * Backup completo (JSON) e exportação do histórico (CSV).
 * Formato do arquivo mantido idêntico ao da versão anterior: backups antigos continuam válidos.
 */
import {
  ActiveWorkoutSession,
  AppPreferences,
  BackupData,
  BiometricMetrics,
  CatalogExercise,
  CheckinRecord,
  CompletedWorkout,
  UserProfile,
  WorkoutDay
} from '../types';
import { exportFileCompat } from '../utils/capacitorBridge';
import {
  DEFAULT_PREFERENCES,
  isValidActiveSession,
  type AppRepository,
  type RepositorySnapshot
} from './repository';

export function buildWorkoutHistoryCSV(
  workoutHistory: CompletedWorkout[],
  checkins: CheckinRecord[] = []
): string {
  const escapeCsv = (val: unknown): string => {
    const str = val === null || val === undefined ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines: string[] = [];
  lines.push(
    [
      'Tipo',
      'ID',
      'Data',
      'Dia / Nota',
      'Titulo',
      'Duracao (min)',
      'Series Concluidas',
      'Total Series',
      'Volume Total (kg)',
      'RPE Sessao',
      'Exercicios / Medidas'
    ]
      .map(escapeCsv)
      .join(',')
  );

  for (const w of workoutHistory) {
    const durationMin = Math.max(1, Math.round((w.durationSec || 0) / 60));
    const exSummary = (w.exercisesSummary || [])
      .map((ex) => `${ex.name}: ${ex.maxWeight}kg (${ex.setsCompleted}/${ex.totalSets})`)
      .join(' | ');
    lines.push(
      [
        'TREINO',
        w.id,
        w.dateFormatted || new Date(w.timestamp).toLocaleDateString('pt-BR'),
        w.dayName,
        w.title,
        durationMin,
        w.completedSets,
        w.totalSets,
        w.tonnage,
        w.sessionRpe ?? '',
        exSummary
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  for (const c of checkins) {
    const isDemo = c.id.startsWith('chk_demo_');
    lines.push(
      [
        isDemo ? 'CHECKIN_SIMULACAO' : 'CHECKIN_REAL',
        c.id,
        c.dateFormatted,
        c.note,
        `Peso ${c.peso}kg`,
        '',
        '',
        '',
        '',
        '',
        `Ombros:${c.ombros}cm | Peito:${c.peito}cm | Cintura:${c.cintura}cm | Braco:${c.braco}cm | Coxa:${c.coxa}cm | Adonis:${c.indiceAdonis}`
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  return lines.join('\n');
}

export function exportWorkoutHistoryCSV(
  workoutHistory: CompletedWorkout[],
  checkins: CheckinRecord[] = []
): string {
  const csvContent = buildWorkoutHistoryCSV(workoutHistory, checkins);
  const filename = `aurus-gym-historico-${new Date().toISOString().slice(0, 10)}.csv`;
  void exportFileCompat({
    filename,
    content: csvContent,
    mimeType: 'text/csv;charset=utf-8;',
    shareTitle: 'Exportar Histórico AURUS GYM (.csv)'
  });
  return csvContent;
}

export function buildFullBackupPayload(
  profile: UserProfile,
  metrics: BiometricMetrics,
  customAiWorkouts: WorkoutDay[] | null,
  lastExerciseWeights: Record<string, number>,
  checkins: CheckinRecord[],
  workoutHistory: CompletedWorkout[],
  activeSession?: ActiveWorkoutSession | null,
  customExercises?: CatalogExercise[],
  preferences?: AppPreferences
): BackupData {
  return {
    app: 'AUREUS_FORJA_CORPORAL',
    exportedAt: new Date().toISOString(),
    profile,
    metrics,
    customAiWorkouts,
    lastExerciseWeights,
    checkins,
    workoutHistory,
    activeSession: activeSession ?? null,
    customExercises: customExercises ?? [],
    preferences: preferences ?? { ...DEFAULT_PREFERENCES }
  };
}

export interface BackupValidationResult {
  valid: boolean;
  data?: Partial<BackupData>;
  hasActiveSessionInBackup: boolean;
  error?: string;
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      valid: false,
      hasActiveSessionInBackup: false,
      error: 'O arquivo selecionado não é um objeto JSON válido.'
    };
  }

  const obj = raw as Record<string, unknown>;
  const hasKnownKey =
    (obj.profile && typeof obj.profile === 'object') ||
    (obj.metrics && typeof obj.metrics === 'object') ||
    Array.isArray(obj.workoutHistory) ||
    Array.isArray(obj.checkins) ||
    Array.isArray(obj.customAiWorkouts) ||
    Array.isArray(obj.customExercises) ||
    (obj.lastExerciseWeights && typeof obj.lastExerciseWeights === 'object') ||
    (obj.preferences && typeof obj.preferences === 'object') ||
    isValidActiveSession(obj.activeSession);

  if (!hasKnownKey) {
    return {
      valid: false,
      hasActiveSessionInBackup: false,
      error: 'O arquivo não contém dados compatíveis com o AURUS GYM / AUREUS.'
    };
  }

  if (obj.activeSession !== undefined && obj.activeSession !== null) {
    if (!isValidActiveSession(obj.activeSession)) {
      return {
        valid: false,
        hasActiveSessionInBackup: false,
        error: 'A sessão ativa contida no backup está corrompida ou incompleta.'
      };
    }
  }

  const validatedActiveSession = isValidActiveSession(obj.activeSession)
    ? obj.activeSession
    : obj.activeSession === null
    ? null
    : undefined;

  return {
    valid: true,
    hasActiveSessionInBackup: isValidActiveSession(validatedActiveSession),
    data: {
      app: typeof obj.app === 'string' ? obj.app : 'AUREUS_FORJA_CORPORAL',
      exportedAt: typeof obj.exportedAt === 'string' ? obj.exportedAt : undefined,
      profile:
        obj.profile && typeof obj.profile === 'object'
          ? (obj.profile as UserProfile)
          : undefined,
      metrics:
        obj.metrics && typeof obj.metrics === 'object'
          ? (obj.metrics as BiometricMetrics)
          : undefined,
      customAiWorkouts:
        Array.isArray(obj.customAiWorkouts) || obj.customAiWorkouts === null
          ? (obj.customAiWorkouts as WorkoutDay[] | null)
          : undefined,
      lastExerciseWeights:
        obj.lastExerciseWeights && typeof obj.lastExerciseWeights === 'object'
          ? (obj.lastExerciseWeights as Record<string, number>)
          : undefined,
      checkins: Array.isArray(obj.checkins) ? (obj.checkins as CheckinRecord[]) : undefined,
      workoutHistory: Array.isArray(obj.workoutHistory)
        ? (obj.workoutHistory as CompletedWorkout[])
        : undefined,
      activeSession: validatedActiveSession,
      customExercises: Array.isArray(obj.customExercises)
        ? (obj.customExercises as CatalogExercise[])
        : undefined,
      preferences:
        obj.preferences && typeof obj.preferences === 'object'
          ? { ...DEFAULT_PREFERENCES, ...(obj.preferences as Partial<AppPreferences>) }
          : undefined
    }
  };
}

/**
 * Monta o backup com o que está salvo no repositório (sobreposto pelo estado atual da tela,
 * se informado) e abre o compartilhamento/download.
 */
export function exportFullBackupJSON(
  repo: AppRepository,
  current: Partial<RepositorySnapshot> = {}
): BackupData {
  const s = { ...repo.snapshot(), ...current };
  const backup = buildFullBackupPayload(
    s.profile,
    s.metrics,
    s.customWorkouts,
    s.lastWeights,
    s.checkins,
    s.workoutHistory,
    s.activeSession,
    s.customExercises,
    s.preferences
  );

  repo.set('lastBackupAt', backup.exportedAt);

  const filename = `aureus-backup-${new Date().toISOString().slice(0, 10)}.json`;
  void exportFileCompat({
    filename,
    content: JSON.stringify(backup, null, 2),
    mimeType: 'application/json',
    shareTitle: 'Exportar Backup Completo AURUS GYM (.json)'
  });

  return backup;
}
