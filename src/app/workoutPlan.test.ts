import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateGoldenAnalysis } from '../utils/goldenMath';
import { DEFAULT_METRICS, HYBRID_WORKOUT_TEMPLATE } from '../utils/constants';
import {
  DEFAULT_TRAINING_DAYS,
  buildDemoCheckins,
  buildDynamicWorkouts,
  buildFreshSetsForExercise,
  pickInitialDayId,
  resolveActiveDays
} from './workoutPlan';
import { isDemoCheckin } from '../utils/dashboardLogic';

const golden = calculateGoldenAnalysis(DEFAULT_METRICS);
// 2 de dezembro de 2026 (quarta-feira), meio-dia no horário local
const WEDNESDAY = new Date(2026, 11, 2, 12, 0, 0).getTime();

test('resolveActiveDays usa seg–sáb quando o perfil não tem dias', () => {
  assert.deepEqual(resolveActiveDays(undefined), DEFAULT_TRAINING_DAYS);
  assert.deepEqual(resolveActiveDays([]), DEFAULT_TRAINING_DAYS);
  assert.deepEqual(resolveActiveDays(['ter']), ['ter']);
});

test('pickInitialDayId: hoje se for dia de treino, senão o próximo (com volta na semana)', () => {
  assert.equal(pickInitialDayId(['seg', 'qua'], WEDNESDAY), 'qua');
  assert.equal(pickInitialDayId(['seg', 'sex'], WEDNESDAY), 'sex');
  assert.equal(pickInitialDayId(['seg', 'ter'], WEDNESDAY), 'seg');
});

test('buildFreshSetsForExercise parte da última carga e do topo da faixa de repetições', () => {
  const ex = { ...HYBRID_WORKOUT_TEMPLATE[0].exercises[0], reps: '8-12', totalSets: 4, defaultWeight: 30 };
  const sets = buildFreshSetsForExercise(ex, { [ex.id]: 42.5 });
  assert.equal(sets.length, 4);
  assert.deepEqual(sets[0], { setNumber: 1, weight: 42.5, reps: 12, rpe: 8, completed: false });
  assert.equal(sets[3].setNumber, 4);
  // sem carga salva: usa a carga padrão do exercício
  assert.equal(buildFreshSetsForExercise(ex, {})[0].weight, 30);
});

test('buildDynamicWorkouts: só dias ativos, na ordem da semana, com séries extras do modelo', () => {
  const week = buildDynamicWorkouts({
    customAiWorkouts: null,
    goldenAnalysis: golden,
    esporteComplementar: 'Futsal',
    activeSelectedDays: ['qui', 'seg']
  });
  assert.deepEqual(week.map((d) => d.id), ['seg', 'qui']);
  for (const day of week) {
    assert.ok(day.cardioBlock, 'todo dia tem bloco de cardio');
    for (const ex of day.exercises) {
      const extra = golden.parts[ex.targetGroup]?.extraSets ?? golden.parts.ombros.extraSets;
      assert.equal(ex.totalSets, (Number(ex.baseSets) || 3) + extra);
    }
    assert.equal(
      day.totalDaySets,
      day.exercises.reduce((acc, e) => acc + (e.totalSets || 3), 0)
    );
  }
});

test('buildDynamicWorkouts: rotina personalizada não recebe séries extras', () => {
  const custom = HYBRID_WORKOUT_TEMPLATE.map((d) => ({ ...d }));
  const week = buildDynamicWorkouts({
    customAiWorkouts: custom,
    goldenAnalysis: golden,
    esporteComplementar: 'Futsal',
    activeSelectedDays: ['seg']
  });
  for (const ex of week[0].exercises) {
    assert.equal(ex.extraSets, 0);
    assert.equal(ex.totalSets, Number(ex.baseSets) || 3);
  }
});

test('buildDemoCheckins gera 3 registros marcados como demonstração', () => {
  const demo = buildDemoCheckins(WEDNESDAY, DEFAULT_METRICS, golden);
  assert.equal(demo.length, 3);
  assert.ok(demo.every(isDemoCheckin));
  assert.equal(demo[2].timestamp, WEDNESDAY);
});
