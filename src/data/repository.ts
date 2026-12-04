/**
 * Repositório único de dados do AURUS GYM.
 *
 * Toda leitura/escrita de dados do usuário passa por aqui. Hoje os dados vivem só no
 * aparelho (localStorage + cópia durável no Android). Para o futuro login/banco de dados:
 *  - `subscribe()` avisa cada alteração → um motor de sincronização pode enviar ao servidor;
 *  - `getMeta().updatedAt` guarda quando cada entidade mudou → base para resolver conflitos;
 *  - `snapshot()` / `replaceAll()` leem e gravam tudo de uma vez → upload/download inicial.
 * As telas não precisam saber onde os dados estão.
 */
import {
  ActiveWorkoutSession,
  AppPreferences,
  BiometricMetrics,
  CatalogExercise,
  CheckinRecord,
  CompletedWorkout,
  UserProfile,
  WorkoutDay
} from '../types';
import { DEFAULT_METRICS, DEFAULT_PROFILE, INITIAL_AI_WORKOUTS } from '../utils/constants';
import type { DurableBackup, KeyValueStore } from './keyValueStore';

export const SCHEMA_VERSION = 1;

/** Chaves físicas (mantidas iguais às da versão anterior para não perder dados já salvos). */
export const STORAGE_KEYS = {
  PROFILE: 'aureus_profile_v2',
  METRICS: 'aureus_metrics_v2',
  CUSTOM_WORKOUTS: 'aureus_custom_workouts_v2',
  LAST_WEIGHTS: 'aureus_last_weights_v2',
  CHECKINS: 'aureus_checkins_v2',
  WORKOUT_HISTORY: 'aureus_workout_history_v2',
  ONBOARDING_DONE: 'aureus_onboarding_done_v2',
  ACTIVE_SESSION: 'aureus_active_session_v2',
  CUSTOM_EXERCISES: 'aureus_custom_exercises_v2',
  PREFERENCES: 'aureus_preferences_v2',
  LAST_BACKUP_AT: 'aureus_last_backup_at_v2',
  META: 'aureus_meta_v1'
} as const;

export const DEFAULT_PREFERENCES: AppPreferences = {
  enhancedContrast: false,
  restSoundEnabled: true,
  vibrationEnabled: true,
  keepScreenAwake: true,
  weightUnit: 'kg',
  workoutReminderEnabled: true,
  preferredWorkoutTime: '18:00',
  weeklySummaryEnabled: true,
  textScale: 'default',
  reducedMotion: false,
  privateHistoryMode: false,
  autoSyncCalendar: true,
  logRealDurationToCalendar: true
};

export interface EntityMap {
  profile: UserProfile;
  metrics: BiometricMetrics;
  customWorkouts: WorkoutDay[] | null;
  lastWeights: Record<string, number>;
  checkins: CheckinRecord[];
  workoutHistory: CompletedWorkout[];
  onboardingDone: boolean;
  activeSession: ActiveWorkoutSession | null;
  customExercises: CatalogExercise[];
  preferences: AppPreferences;
  lastBackupAt: string | null;
}

export type EntityName = keyof EntityMap;

export interface DataChange {
  entity: EntityName;
  updatedAt: string;
}

export interface RepositoryMeta {
  schemaVersion: number;
  updatedAt: Partial<Record<EntityName, string>>;
}

export type RepositorySnapshot = { [K in EntityName]: EntityMap[K] };

export interface AppRepository {
  get<K extends EntityName>(entity: K): EntityMap[K];
  /** Grava a entidade. Não faz nada se o valor salvo já for idêntico. */
  set<K extends EntityName>(entity: K, value: EntityMap[K]): void;
  /** Recebe um aviso a cada alteração gravada. Retorna a função para cancelar. */
  subscribe(listener: (change: DataChange) => void): () => void;
  getMeta(): RepositoryMeta;
  snapshot(): RepositorySnapshot;
  /** Grava várias entidades de uma vez (restauração de backup, download do servidor). */
  replaceAll(data: Partial<RepositorySnapshot>): void;
  /**
   * Restaura da cópia durável as chaves que sumiram do armazenamento local e reforça a cópia
   * das que existem. Chamar ANTES de montar a interface. Retorna as entidades restauradas.
   */
  restoreFromDurableBackup(): Promise<EntityName[]>;
  /** Regrava na cópia durável tudo o que existe localmente (ex.: ao ir para segundo plano). */
  flushDurableBackup(): Promise<void>;
  usage(): { totalBytes: number; formattedSize: string };
}

interface Codec<T> {
  key: string;
  fallback: () => T;
  decode: (raw: string) => T | undefined;
  /** `null` significa "remover a chave". */
  encode: (value: T) => string | null;
}

const jsonDecode = <T>(raw: string, isValid: (v: unknown) => boolean): T | undefined => {
  try {
    const parsed = JSON.parse(raw);
    return isValid(parsed) ? (parsed as T) : undefined;
  } catch {
    return undefined;
  }
};

const isObject = (v: unknown) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

export function isValidActiveSession(candidate: unknown): candidate is ActiveWorkoutSession {
  if (!candidate || typeof candidate !== 'object') return false;
  const obj = candidate as Record<string, unknown>;
  return (
    typeof obj.sessionId === 'string' &&
    obj.sessionId.length > 0 &&
    typeof obj.dayId === 'string' &&
    (obj.status === 'running' || obj.status === 'paused') &&
    typeof obj.startedAtMs === 'number' &&
    obj.sessionSets !== null &&
    typeof obj.sessionSets === 'object' &&
    obj.stopwatch !== null &&
    typeof obj.stopwatch === 'object' &&
    obj.restTimer !== null &&
    typeof obj.restTimer === 'object'
  );
}

const isValidCustomExercise = (item: unknown): boolean => {
  if (!isObject(item)) return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    obj.id.trim().length > 0 &&
    typeof obj.name === 'string' &&
    obj.name.trim().length > 0
  );
};

const CODECS: { [K in EntityName]: Codec<EntityMap[K]> } = {
  profile: {
    key: STORAGE_KEYS.PROFILE,
    fallback: () => DEFAULT_PROFILE,
    decode: (raw) => jsonDecode(raw, isObject),
    encode: (v) => JSON.stringify(v)
  },
  metrics: {
    key: STORAGE_KEYS.METRICS,
    fallback: () => DEFAULT_METRICS,
    decode: (raw) => jsonDecode(raw, isObject),
    encode: (v) => JSON.stringify(v)
  },
  customWorkouts: {
    key: STORAGE_KEYS.CUSTOM_WORKOUTS,
    fallback: () => INITIAL_AI_WORKOUTS,
    decode: (raw) => jsonDecode(raw, Array.isArray),
    encode: (v) => (v ? JSON.stringify(v) : null)
  },
  lastWeights: {
    key: STORAGE_KEYS.LAST_WEIGHTS,
    fallback: () => ({}),
    decode: (raw) => jsonDecode(raw, isObject),
    encode: (v) => JSON.stringify(v)
  },
  checkins: {
    key: STORAGE_KEYS.CHECKINS,
    fallback: () => [],
    decode: (raw) => jsonDecode(raw, Array.isArray),
    encode: (v) => JSON.stringify(v)
  },
  workoutHistory: {
    key: STORAGE_KEYS.WORKOUT_HISTORY,
    fallback: () => [],
    decode: (raw) => jsonDecode(raw, Array.isArray),
    encode: (v) => JSON.stringify(v)
  },
  onboardingDone: {
    key: STORAGE_KEYS.ONBOARDING_DONE,
    fallback: () => false,
    decode: (raw) => raw === 'true',
    encode: (v) => String(v)
  },
  activeSession: {
    key: STORAGE_KEYS.ACTIVE_SESSION,
    fallback: () => null,
    decode: (raw) => jsonDecode(raw, isValidActiveSession),
    // Só sessões em andamento/pausadas são persistidas; qualquer outra coisa apaga a chave.
    encode: (v) => (v && isValidActiveSession(v) ? JSON.stringify(v) : null)
  },
  customExercises: {
    key: STORAGE_KEYS.CUSTOM_EXERCISES,
    fallback: () => [],
    decode: (raw) => {
      const parsed = jsonDecode<unknown[]>(raw, Array.isArray);
      return parsed ? (parsed.filter(isValidCustomExercise) as CatalogExercise[]) : undefined;
    },
    encode: (v) => JSON.stringify(v)
  },
  preferences: {
    key: STORAGE_KEYS.PREFERENCES,
    fallback: () => ({ ...DEFAULT_PREFERENCES }),
    decode: (raw) => {
      const parsed = jsonDecode<Partial<AppPreferences>>(raw, isObject);
      return parsed ? { ...DEFAULT_PREFERENCES, ...parsed } : undefined;
    },
    encode: (v) => JSON.stringify(v)
  },
  lastBackupAt: {
    key: STORAGE_KEYS.LAST_BACKUP_AT,
    fallback: () => null,
    decode: (raw) => raw || undefined,
    encode: (v) => v || null
  }
};

export const ENTITY_NAMES = Object.keys(CODECS) as EntityName[];

export function formatBytes(totalBytes: number): string {
  const kb = totalBytes / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Math.max(1, Math.round(kb))} KB`;
}

export function createRepository(options: {
  store: KeyValueStore;
  durable?: DurableBackup;
  now?: () => Date;
}): AppRepository {
  const { store, durable } = options;
  const now = options.now ?? (() => new Date());
  const listeners = new Set<(change: DataChange) => void>();
  // Enquanto a restauração inicial não termina, nada é gravado na cópia durável:
  // assim valores padrão nunca sobrescrevem um backup que ainda não foi lido.
  let durableReady = !durable;

  const safeGet = (key: string): string | null => {
    try {
      return store.getItem(key);
    } catch {
      return null;
    }
  };

  const writeRaw = (key: string, value: string | null) => {
    try {
      if (value === null) store.removeItem(key);
      else store.setItem(key, value);
    } catch (e) {
      console.error(`Falha ao gravar ${key}:`, e);
    }
    if (durableReady) void durable?.write(key, value);
  };

  const readMeta = (): RepositoryMeta => {
    const raw = safeGet(STORAGE_KEYS.META);
    const parsed = raw ? jsonDecode<RepositoryMeta>(raw, isObject) : undefined;
    return {
      schemaVersion: parsed?.schemaVersion ?? SCHEMA_VERSION,
      updatedAt: isObject(parsed?.updatedAt) ? { ...parsed!.updatedAt } : {}
    };
  };

  const get = <K extends EntityName>(entity: K): EntityMap[K] => {
    const codec = CODECS[entity] as Codec<EntityMap[K]>;
    const raw = safeGet(codec.key);
    if (raw !== null && raw !== '') {
      const decoded = codec.decode(raw);
      if (decoded !== undefined) return decoded;
    }
    return codec.fallback();
  };

  const set = <K extends EntityName>(entity: K, value: EntityMap[K]): void => {
    const codec = CODECS[entity] as Codec<EntityMap[K]>;
    const encoded = codec.encode(value);
    if (encoded === safeGet(codec.key)) return;

    writeRaw(codec.key, encoded);

    const updatedAt = now().toISOString();
    const meta = readMeta();
    meta.updatedAt[entity] = updatedAt;
    writeRaw(STORAGE_KEYS.META, JSON.stringify(meta));

    for (const listener of listeners) {
      try {
        listener({ entity, updatedAt });
      } catch (e) {
        console.error('Erro em listener do repositório:', e);
      }
    }
  };

  const allKeys = () => [...ENTITY_NAMES.map((e) => CODECS[e].key), STORAGE_KEYS.META];

  return {
    get,
    set,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getMeta: readMeta,
    snapshot() {
      const snap = {} as Record<EntityName, unknown>;
      for (const entity of ENTITY_NAMES) snap[entity] = get(entity);
      return snap as RepositorySnapshot;
    },
    replaceAll(data) {
      for (const entity of ENTITY_NAMES) {
        if (data[entity] !== undefined) {
          set(entity, data[entity] as EntityMap[typeof entity]);
        }
      }
    },
    async restoreFromDurableBackup() {
      if (!durable) return [];
      const keyToEntity = new Map<string, EntityName>(
        ENTITY_NAMES.map((e) => [CODECS[e].key, e])
      );
      const restored: EntityName[] = [];
      try {
        const durableValues = await durable.readMany(allKeys());

        for (const key of allKeys()) {
          const localVal = safeGet(key);
          const durableVal = durableValues[key] ?? null;
          const localEmpty = localVal === null || localVal === '';

          if (localEmpty && durableVal) {
            try {
              store.setItem(key, durableVal);
            } catch {
              continue;
            }
            const entity = keyToEntity.get(key);
            if (entity) restored.push(entity);
          } else if (!localEmpty && localVal !== durableVal) {
            await durable.write(key, localVal);
          }
        }
      } finally {
        durableReady = true;
      }
      return restored;
    },
    async flushDurableBackup() {
      if (!durable || !durableReady) return;
      for (const key of allKeys()) {
        const value = safeGet(key);
        if (value !== null) await durable.write(key, value);
      }
    },
    usage() {
      let totalBytes = 0;
      for (const key of allKeys()) {
        const val = safeGet(key);
        if (val) totalBytes += (key.length + val.length) * 2;
      }
      return { totalBytes, formattedSize: formatBytes(totalBytes) };
    }
  };
}
