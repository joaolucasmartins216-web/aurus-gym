import test from 'node:test';
import assert from 'node:assert/strict';
import { createMemoryStore, type DurableBackup } from './keyValueStore';
import {
  createRepository,
  DEFAULT_PREFERENCES,
  STORAGE_KEYS,
  type DataChange
} from './repository';
import { DEFAULT_PROFILE } from '../utils/constants';
import type { ActiveWorkoutSession } from '../types';

function createFakeDurable(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const writes: Array<[string, string | null]> = [];
  const durable: DurableBackup = {
    async write(key, value) {
      writes.push([key, value]);
      if (value === null) data.delete(key);
      else data.set(key, value);
    },
    async readMany(keys) {
      return Object.fromEntries(keys.map((k) => [k, data.get(k) ?? null]));
    }
  };
  return { durable, data, writes };
}

const fixedNow = () => new Date('2026-12-03T12:00:00.000Z');

test('get devolve os valores padrão quando nada foi salvo', () => {
  const repo = createRepository({ store: createMemoryStore() });
  assert.deepEqual(repo.get('profile'), DEFAULT_PROFILE);
  assert.deepEqual(repo.get('preferences'), DEFAULT_PREFERENCES);
  assert.deepEqual(repo.get('workoutHistory'), []);
  assert.equal(repo.get('onboardingDone'), false);
  assert.equal(repo.get('activeSession'), null);
  assert.equal(repo.get('lastBackupAt'), null);
});

test('set/get preservam os dados e usam as mesmas chaves da versão anterior', () => {
  const store = createMemoryStore();
  const repo = createRepository({ store });
  const profile = { ...DEFAULT_PROFILE, nome: 'Ana' };

  repo.set('profile', profile);
  repo.set('onboardingDone', true);
  repo.set('lastBackupAt', '2026-12-01T10:00:00.000Z');

  assert.equal(repo.get('profile').nome, 'Ana');
  assert.equal(repo.get('onboardingDone'), true);
  // Formatos físicos compatíveis com dados já salvos no celular
  assert.equal(store.getItem(STORAGE_KEYS.ONBOARDING_DONE), 'true');
  assert.equal(store.getItem(STORAGE_KEYS.LAST_BACKUP_AT), '2026-12-01T10:00:00.000Z');
  assert.equal(JSON.parse(store.getItem(STORAGE_KEYS.PROFILE)!).nome, 'Ana');
});

test('lê dados gravados pela versão antiga do app (chaves _v2)', () => {
  const store = createMemoryStore({
    [STORAGE_KEYS.PROFILE]: JSON.stringify({ ...DEFAULT_PROFILE, nome: 'Legado' }),
    [STORAGE_KEYS.ONBOARDING_DONE]: 'true',
    [STORAGE_KEYS.PREFERENCES]: JSON.stringify({ weightUnit: 'lbs' })
  });
  const repo = createRepository({ store });
  assert.equal(repo.get('profile').nome, 'Legado');
  assert.equal(repo.get('onboardingDone'), true);
  // Preferências antigas incompletas recebem os padrões que faltam
  assert.equal(repo.get('preferences').weightUnit, 'lbs');
  assert.equal(repo.get('preferences').restSoundEnabled, true);
});

test('dados corrompidos caem para o padrão em vez de quebrar o app', () => {
  const store = createMemoryStore({
    [STORAGE_KEYS.PROFILE]: '{quebrado',
    [STORAGE_KEYS.WORKOUT_HISTORY]: '{"nao":"é lista"}',
    [STORAGE_KEYS.CUSTOM_EXERCISES]: JSON.stringify([{ id: 'ok', name: 'Remada' }, { id: '' }, null])
  });
  const repo = createRepository({ store });
  assert.deepEqual(repo.get('profile'), DEFAULT_PROFILE);
  assert.deepEqual(repo.get('workoutHistory'), []);
  assert.deepEqual(repo.get('customExercises'), [{ id: 'ok', name: 'Remada' }]);
});

test('set avisa os inscritos e registra updatedAt (base para sincronização futura)', () => {
  const repo = createRepository({ store: createMemoryStore(), now: fixedNow });
  const changes: DataChange[] = [];
  const unsubscribe = repo.subscribe((c) => changes.push(c));

  repo.set('checkins', []); // já é o valor salvo? não: chave ausente → grava
  repo.set('metrics', repo.get('metrics'));
  unsubscribe();
  repo.set('lastWeights', { supino: 80 });

  assert.deepEqual(
    changes.map((c) => c.entity),
    ['checkins', 'metrics']
  );
  const meta = repo.getMeta();
  assert.equal(meta.schemaVersion, 1);
  assert.equal(meta.updatedAt.lastWeights, '2026-12-03T12:00:00.000Z');
});

test('set com valor idêntico não grava nem avisa', () => {
  const repo = createRepository({ store: createMemoryStore() });
  repo.set('lastWeights', { supino: 80 });
  let calls = 0;
  repo.subscribe(() => calls++);
  repo.set('lastWeights', { supino: 80 });
  assert.equal(calls, 0);
});

test('sessão ativa só é salva se estiver em andamento ou pausada', () => {
  const store = createMemoryStore();
  const repo = createRepository({ store });
  const running = {
    sessionId: 's1',
    dayId: 'seg',
    status: 'running',
    startedAtMs: 1,
    sessionSets: {},
    stopwatch: {},
    restTimer: {}
  } as unknown as ActiveWorkoutSession;

  repo.set('activeSession', running);
  assert.equal(repo.get('activeSession')?.sessionId, 's1');

  repo.set('activeSession', { ...running, status: 'finished' } as unknown as ActiveWorkoutSession);
  assert.equal(store.getItem(STORAGE_KEYS.ACTIVE_SESSION), null);
  assert.equal(repo.get('activeSession'), null);
});

test('restaura do backup nativo quando o Android limpou a WebView', async () => {
  const saved = JSON.stringify({ ...DEFAULT_PROFILE, nome: 'Salvo no Android' });
  const { durable } = createFakeDurable({
    [STORAGE_KEYS.PROFILE]: saved,
    [STORAGE_KEYS.ONBOARDING_DONE]: 'true'
  });
  const repo = createRepository({ store: createMemoryStore(), durable });

  const restored = await repo.restoreFromDurableBackup();

  assert.deepEqual(restored.sort(), ['onboardingDone', 'profile']);
  assert.equal(repo.get('profile').nome, 'Salvo no Android');
  assert.equal(repo.get('onboardingDone'), true);
});

test('regressão: gravações antes da restauração não sobrescrevem o backup nativo', async () => {
  const saved = JSON.stringify({ ...DEFAULT_PROFILE, nome: 'Dados reais' });
  const { durable, data } = createFakeDurable({ [STORAGE_KEYS.PROFILE]: saved });
  const store = createMemoryStore();
  const repo = createRepository({ store, durable });

  // Simula a tela gravando o perfil padrão antes de a restauração terminar
  repo.set('profile', DEFAULT_PROFILE);
  await Promise.resolve();
  assert.equal(data.get(STORAGE_KEYS.PROFILE), saved, 'backup nativo intacto');

  // Depois da restauração, as gravações voltam a ir para o backup nativo
  store.removeItem(STORAGE_KEYS.PROFILE);
  await repo.restoreFromDurableBackup();
  assert.equal(repo.get('profile').nome, 'Dados reais');
  repo.set('profile', { ...DEFAULT_PROFILE, nome: 'Atualizado' });
  await Promise.resolve();
  assert.equal(JSON.parse(data.get(STORAGE_KEYS.PROFILE)!).nome, 'Atualizado');
});

test('restauração reforça o backup nativo com dados locais mais novos', async () => {
  const { durable, data } = createFakeDurable();
  const store = createMemoryStore({ [STORAGE_KEYS.LAST_WEIGHTS]: '{"agacho":120}' });
  const repo = createRepository({ store, durable });
  const restored = await repo.restoreFromDurableBackup();
  assert.deepEqual(restored, []);
  assert.equal(data.get(STORAGE_KEYS.LAST_WEIGHTS), '{"agacho":120}');
});

test('snapshot e replaceAll levam e trazem todos os dados de uma vez', () => {
  const a = createRepository({ store: createMemoryStore() });
  a.set('profile', { ...DEFAULT_PROFILE, nome: 'Origem' });
  a.set('lastWeights', { terra: 140 });

  const b = createRepository({ store: createMemoryStore() });
  b.replaceAll(a.snapshot());

  assert.equal(b.get('profile').nome, 'Origem');
  assert.deepEqual(b.get('lastWeights'), { terra: 140 });
});

test('usage soma o espaço ocupado pelas chaves do app', () => {
  const repo = createRepository({ store: createMemoryStore() });
  assert.equal(repo.usage().totalBytes, 0);
  repo.set('lastWeights', { supino: 80 });
  assert.ok(repo.usage().totalBytes > 0);
  assert.match(repo.usage().formattedSize, /KB$/);
});
