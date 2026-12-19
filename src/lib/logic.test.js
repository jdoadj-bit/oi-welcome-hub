import { describe, expect, it } from 'vitest';
import { addDaysKey, formatIsoDate, normalizeWeightEntries, sortWeightEntries } from './dates.js';
import { computeBestStreak, computeStreak, normalizeHabitDay, updateHabitLog } from './habits.js';
import { calculateBMR, calculateTargets, waterGoalFor } from './nutrition.js';
import { parseRestSeconds, formatSeconds } from './workout.js';
import { canAccessProgram, canUseFeature, planIncludes } from './entitlements.js';
import { exclusiveWorkoutPrograms } from '../data/exclusivePrograms.js';

describe('datas e peso', () => {
  it('converte datas antigas DD/MM/AAAA para ISO', () => {
    expect(normalizeWeightEntries([{ value: '80', date: '15/11/2026' }])).toEqual([{ value: 80, date: '2026-11-15' }]);
  });
  it('ordena entre meses e anos', () => {
    const sorted = sortWeightEntries([{ value: 1, date: '01/12/2026' }, { value: 2, date: '02/10/2026' }, { value: 3, date: '2025-12-31' }]);
    expect(sorted.map((x) => x.value)).toEqual([3, 2, 1]);
  });
  it('descarta registros inválidos', () => {
    expect(normalizeWeightEntries([{ value: 'x', date: '2026-01-01' }, null, { value: 70 }])).toEqual([]);
  });
  it('soma dias atravessando meses', () => {
    expect(addDaysKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDaysKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(formatIsoDate('2026-05-09')).toBe('09/05/2026');
  });
});

describe('hábitos', () => {
  const today = '2026-12-19';
  it('reinicia hábitos marcados em outro dia', () => {
    expect(normalizeHabitDay({ id: 1, done: true, doneDate: '2026-12-18' }, today).done).toBe(false);
    expect(normalizeHabitDay({ id: 1, done: true, doneDate: today }, today).done).toBe(true);
  });
  it('migra hábitos antigos sem data como concluídos hoje', () => {
    expect(normalizeHabitDay({ id: 1, done: true }, today)).toMatchObject({ done: true, doneDate: today });
  });
  it('calcula a sequência atual e o recorde', () => {
    const log = { '2026-12-19': [1], '2026-12-18': [1], '2026-12-17': [2], '2026-12-15': [1], '2026-12-14': [1], '2026-12-13': [1], '2026-12-12': [1] };
    expect(computeStreak(log, today)).toBe(3);
    expect(computeBestStreak(log)).toBe(4);
  });
  it('mantém a sequência de ontem enquanto hoje não tem conclusão', () => {
    expect(computeStreak({ '2026-12-18': [1], '2026-12-17': [1] }, today)).toBe(2);
    expect(computeStreak({ '2026-12-17': [1] }, today)).toBe(0);
  });
  it('remove o dia do histórico quando nada foi concluído', () => {
    expect(updateHabitLog({ [today]: [1] }, today, [])).toEqual({});
  });
});

describe('nutrição', () => {
  it('usa Mifflin-St Jeor', () => {
    expect(calculateBMR({ sex: 'Feminino', age: 32, height: 165, weight: 80 })).toBeCloseTo(1510.25);
    expect(calculateBMR({ sex: 'Masculino', age: 30, height: 180, weight: 80 })).toBeCloseTo(1780);
  });
  it('aplica déficit limitado e piso mínimo', () => {
    const t = calculateTargets({ sex: 'Feminino', age: 32, height: 165, weight: 80, activity: 'Leve', goal: 'Emagrecer' });
    expect(t.calories).toBe(1660);
    expect(t.protein).toBe(144);
    const small = calculateTargets({ sex: 'Feminino', age: 70, height: 150, weight: 45, activity: 'Baixo', goal: 'Emagrecer' });
    expect(small.calories).toBe(1200);
  });
  it('não calcula para menores de 18 anos', () => {
    expect(calculateTargets({ age: 16, height: 160, weight: 50, activity: 'Leve', goal: 'Manter' })).toBeNull();
  });
  it('meta de água entre 1,5 L e 4 L', () => {
    expect(waterGoalFor(80)).toBe(2800);
    expect(waterGoalFor(30)).toBe(1500);
    expect(waterGoalFor(200)).toBe(4000);
    expect(waterGoalFor(undefined)).toBe(2000);
  });
});

describe('descanso', () => {
  it('interpreta textos de descanso', () => {
    expect(parseRestSeconds('60–90 s')).toBe(60);
    expect(parseRestSeconds('1 min leve')).toBe(60);
    expect(parseRestSeconds('120 s')).toBe(120);
    expect(parseRestSeconds('—')).toBeNull();
    expect(formatSeconds(95)).toBe('1:35');
  });
});

describe('planos', () => {
  it('ordena os planos', () => {
    expect(planIncludes('Ultra', 'Pro')).toBe(true);
    expect(planIncludes('Básico', 'Pro')).toBe(false);
    expect(planIncludes(undefined, 'Básico')).toBe(false);
  });
  it('programas exigem o plano correspondente', () => {
    const pro = exclusiveWorkoutPrograms.find((p) => p.plan === 'Pro');
    expect(canAccessProgram('Gratuito', pro)).toBe(false);
    expect(canAccessProgram('Pro', pro)).toBe(true);
    expect(canAccessProgram('Ultra', pro)).toBe(true);
  });
  it('recursos atuais continuam livres enquanto os pagamentos não estão ativos', () => {
    expect(canUseFeature('Gratuito', 'mealPlanner', false)).toBe(true);
    expect(canUseFeature('Gratuito', 'mealPlanner', true)).toBe(false);
    expect(canUseFeature('Pro', 'mealPlanner', true)).toBe(true);
  });
  it('cada plano pago tem ao menos dois programas exclusivos', () => {
    for (const plan of ['Básico', 'Pro', 'Ultra']) expect(exclusiveWorkoutPrograms.filter((p) => p.plan === plan).length).toBeGreaterThanOrEqual(2);
  });
});

import { cleanStats, formatStat, timeAgo, kindInfo } from './community.js';
describe('comunidade', () => {
  it('limpa estatísticas vazias e arredonda', () => {
    expect(cleanStats({ habits: '3/4', streak: 0, steps: 8123.456, water: '', foo: 9, weight: undefined })).toEqual({ habits: '3/4', steps: 8123.5 });
  });
  it('formata valores com unidade', () => {
    expect(formatStat('water', 2500)).toBe('2.500 ml');
    expect(formatStat('streak', 4)).toBe('4 dias');
  });
  it('tempo relativo', () => {
    const now = Date.parse('2026-12-19T12:00:00Z');
    expect(timeAgo('2026-12-19T11:59:30Z', now)).toBe('agora');
    expect(timeAgo('2026-12-19T11:40:00Z', now)).toBe('20 min');
    expect(timeAgo('2026-12-19T09:00:00Z', now)).toBe('3 h');
    expect(timeAgo('2026-12-17T12:00:00Z', now)).toBe('2 d');
  });
  it('tipo desconhecido cai em resultado', () => { expect(kindInfo('x').id).toBe('resultado'); });
});

import { canUsePerk, themeAllowed, weeklyReport, shoppingList, loadStats, estimate1RM, measurementsTrend, dailyCoach, CHALLENGES, challengeProgress, consistencyCalendar, professionalReport } from './planPerks.js';
describe('exclusivos dos planos', () => {
  it('libera por plano e exige login', () => {
    expect(canUsePerk('Básico', 'measurements')).toBe(true);
    expect(canUsePerk('Básico', 'weeklyReport')).toBe(false);
    expect(canUsePerk('Ultra', 'weeklyReport')).toBe(true);
    expect(canUsePerk('Ultra', 'dailyCoach', false)).toBe(false);
    expect(themeAllowed('gold', 'Pro', true)).toBe(false);
    expect(themeAllowed('neon', 'Pro', true)).toBe(true);
    expect(themeAllowed('night', 'Gratuito', false)).toBe(true);
  });
  it('relatório semanal compara as duas semanas', () => {
    const data = { workoutHistory: [{ date: '2026-12-18' }, { date: '2026-12-17' }, { date: '2026-12-10' }], activityLog: [], stepEntries: [], waterLog: [], foodLog: [], habitLog: {}, weightEntries: [{ date: '2026-12-08', value: 80 }, { date: '2026-12-18', value: 79 }] };
    const r = weeklyReport(data, '2026-12-19');
    const w = r.rows.find(x => x.key === 'workouts');
    expect([w.now, w.before, w.delta, w.trend]).toEqual([2, 1, 1, 'good']);
    expect(r.rows.find(x => x.key === 'weight').trend).toBe('good');
  });
  it('lista de compras soma ingredientes', () => {
    const recipes = [{ id: 'a', ingredients: [['Aveia', 30], ['Banana', 80]] }, { id: 'b', ingredients: [['Banana', 100]] }];
    expect(shoppingList([{ mealId: 'a' }, { mealId: 'a' }, { mealId: 'b' }, { mealId: 'x' }], recipes)).toEqual([{ name: 'Aveia', grams: 60 }, { name: 'Banana', grams: 260 }]);
  });
  it('cargas: recorde e progressão', () => {
    expect(estimate1RM(100, 1)).toBe(100);
    const s = loadStats([{ id: '1', date: '2026-12-01', exercise: 'Supino', kg: 40, reps: 8 }, { id: '2', date: '2026-12-08', exercise: 'Supino', kg: 40, reps: 12 }], 'Supino');
    expect(s.next).toMatchObject({ kg: 42.5, reps: 8 });
    expect(s.best1RM).toBe(56);
    expect(loadStats([], 'Supino')).toBeNull();
  });
  it('medidas mostram a variação', () => {
    const t = measurementsTrend([{ date: '2026-12-10', waist: 88 }, { date: '2026-11-01', waist: 92, hip: 100 }]);
    expect(t.find(x => x.key === 'waist')).toMatchObject({ first: 92, latest: 88, delta: -4 });
    expect(t.find(x => x.key === 'arm').latest).toBeNull();
  });
  it('plano do dia sugere descanso após 2 dias seguidos', () => {
    const c = dailyCoach({ today: '2026-12-19', workoutHistory: [{ date: '2026-12-18' }, { date: '2026-12-17' }], waterToday: 2000, waterGoal: 2000, stepsToday: 0, stepGoal: 7000, habitsPending: 0 });
    expect(c.workout.title).toMatch(/recuperação/);
    expect(c.tasks.find(t => t.id === 'water').done).toBe(true);
    expect(c.progress).toBe(40);
  });
  it('desafio conta os dias automaticamente', () => {
    const ch = CHALLENGES.find(x => x.id === 'hydration');
    const data = { waterLog: [{ date: '2026-12-17', ml: 2500 }, { date: '2026-12-18', ml: 500 }], waterGoal: 2000, stepEntries: [], workoutHistory: [], activityLog: [], habitLog: {}, habitCount: 4 };
    const p = challengeProgress(ch, '2026-12-17', '2026-12-19', data);
    expect([p.done, p.elapsed, p.days[1].state, p.days[2].state, p.days[3].state]).toEqual([1, 3, 'missed', 'today', 'future']);
  });
  it('calendário e relatório profissional', () => {
    const cal = consistencyCalendar({ habitLog: { '2026-12-19': [1] }, workoutHistory: [], activityLog: [], waterLog: [] }, '2026-12-19');
    expect(cal).toHaveLength(35); expect(cal[34]).toEqual({ date: '2026-12-19', score: 1 });
    const txt = professionalReport({ name: 'Ana', today: '2026-12-19', data: { weightEntries: [{ date: '2026-12-01', value: 80 }, { date: '2026-12-15', value: 78.5 }] } });
    expect(txt).toMatch('80 kg → 78,5 kg (-1,5 kg em 2 registros)');
  });
});
