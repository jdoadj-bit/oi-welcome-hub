import { addDaysKey } from './dates.js';
import { planIncludes } from './entitlements.js';

// Recursos exclusivos de cada plano. Cada plano inclui os do plano anterior.
export const PLAN_PERKS = [
  { id: 'consistency', plan: 'Básico', title: 'Calendário de consistência', desc: 'Mapa dos últimos 35 dias mostrando em quais dias você cuidou de você.' },
  { id: 'measurements', plan: 'Básico', title: 'Medidas corporais', desc: 'Cintura, quadril, braço, coxa e % de gordura com evolução desde o início.' },
  { id: 'loadLog', plan: 'Básico', title: 'Diário de cargas', desc: 'Registre peso e repetições de cada exercício e receba a sugestão da próxima carga.' },
  { id: 'weeklyReport', plan: 'Pro', title: 'Relatório semanal comparativo', desc: 'Esta semana × semana passada: treinos, minutos ativos, passos, água, calorias e peso.' },
  { id: 'shoppingList', plan: 'Pro', title: 'Lista de compras automática', desc: 'Gerada a partir do seu planejamento semanal de refeições, com as quantidades somadas.' },
  { id: 'themeNeon', plan: 'Pro', title: 'Tema exclusivo Neon', desc: 'Visual vibrante em rosa e ciano, só para assinantes Pro e Ultra.' },
  { id: 'dailyCoach', plan: 'Ultra', title: 'Plano do dia inteligente', desc: 'Todo dia o app monta seu roteiro: treino ideal (ou descanso), calorias, água e passos que faltam.' },
  { id: 'challenges', plan: 'Ultra', title: 'Desafios de 30 dias', desc: 'Desafios conferidos automaticamente pelos seus registros, com medalha ao concluir.' },
  { id: 'proReport', plan: 'Ultra', title: 'Relatório para profissionais', desc: 'Resumo de 30 dias pronto para copiar e enviar ao seu nutricionista ou personal.' },
  { id: 'themeGold', plan: 'Ultra', title: 'Tema exclusivo Ouro', desc: 'Preto e dourado, o visual mais premium do MurcheiFit.' },
];

export const perksForPlan = (plan) => PLAN_PERKS.filter(perk => perk.plan === plan);
export const canUsePerk = (userPlan, perkId, loggedIn = true) => {
  const perk = PLAN_PERKS.find(item => item.id === perkId);
  return Boolean(perk && loggedIn && planIncludes(userPlan, perk.plan));
};

// Temas: os exclusivos exigem o plano correspondente.
export const THEME_PERK = { neon: 'themeNeon', gold: 'themeGold' };
export const themeAllowed = (theme, userPlan, loggedIn) => !THEME_PERK[theme] || canUsePerk(userPlan, THEME_PERK[theme], loggedIn);

const sum = (list, fn) => list.reduce((total, item) => total + (Number(fn(item)) || 0), 0);
const round = (value, digits = 0) => { const f = 10 ** digits; return Math.round(value * f) / f; };
const br = v => Number(v).toLocaleString('pt-BR');
const inRange = (date, start, end) => date >= start && date <= end;

// Pontuação do dia (0 a 3): hábitos, movimento e hidratação.
export function dayScore(date, { habitLog = {}, workoutHistory = [], activityLog = [], waterLog = [] }, waterGoal = 2000) {
  let score = 0;
  if ((habitLog[date] || []).length > 0) score += 1;
  if (workoutHistory.some(x => x.date === date) || activityLog.some(x => x.date === date)) score += 1;
  if (sum(waterLog.filter(x => x.date === date), x => x.ml) >= waterGoal * 0.8) score += 1;
  return score;
}

export function consistencyCalendar(data, today, days = 35, waterGoal = 2000) {
  return Array.from({ length: days }, (_, i) => {
    const date = addDaysKey(today, i - (days - 1));
    return { date, score: dayScore(date, data, waterGoal) };
  });
}

function weekMetrics(data, start, end) {
  const days = 7;
  const weights = (data.weightEntries || []).filter(x => inRange(x.date, start, end)).sort((a, b) => a.date.localeCompare(b.date));
  return {
    workouts: (data.workoutHistory || []).filter(x => inRange(x.date, start, end)).length,
    minutes: sum((data.activityLog || []).filter(x => inRange(x.date, start, end)), x => x.minutes),
    steps: round(sum((data.stepEntries || []).filter(x => inRange(x.date, start, end)), x => x.steps) / days),
    water: round(sum((data.waterLog || []).filter(x => inRange(x.date, start, end)), x => x.ml) / days),
    kcal: round(sum((data.foodLog || []).filter(x => inRange(x.date, start, end)), x => x.calories) / days),
    habitDays: Object.entries(data.habitLog || {}).filter(([date, ids]) => inRange(date, start, end) && ids.length).length,
    weight: weights.length ? weights[weights.length - 1].value : null,
  };
}

// Esta semana (últimos 7 dias) × os 7 dias anteriores.
export function weeklyReport(data, today) {
  const current = weekMetrics(data, addDaysKey(today, -6), today);
  const previous = weekMetrics(data, addDaysKey(today, -13), addDaysKey(today, -7));
  const rows = [
    { key: 'workouts', label: 'Treinos', unit: '', better: 'up' },
    { key: 'minutes', label: 'Minutos ativos', unit: ' min', better: 'up' },
    { key: 'steps', label: 'Passos por dia', unit: '', better: 'up' },
    { key: 'water', label: 'Água por dia', unit: ' ml', better: 'up' },
    { key: 'habitDays', label: 'Dias com hábitos', unit: '/7', better: 'up' },
    { key: 'kcal', label: 'Calorias consumidas/dia', unit: ' kcal', better: 'neutral' },
    { key: 'weight', label: 'Último peso', unit: ' kg', better: 'down' },
  ].map(row => {
    const now = current[row.key]; const before = previous[row.key];
    const delta = now === null || before === null ? null : round(now - before, 1);
    const trend = delta === null || delta === 0 || row.better === 'neutral' ? 'neutral' : (delta > 0) === (row.better === 'up') ? 'good' : 'bad';
    return { ...row, now, before, delta, trend };
  });
  const good = rows.filter(r => r.trend === 'good').length;
  const bad = rows.filter(r => r.trend === 'bad').length;
  const verdict = good > bad ? 'Semana melhor que a anterior. Continue assim! 🚀' : bad > good ? 'Semana mais fraca, e tudo bem: escolha um ponto para melhorar nos próximos dias.' : 'Semana estável. Pequenos ajustes fazem diferença!';
  return { rows, verdict };
}

// Soma os ingredientes das refeições planejadas na semana.
export function shoppingList(mealPlan = [], recipes = []) {
  const totals = new Map();
  for (const planned of mealPlan) {
    const recipe = recipes.find(r => r.id === planned.mealId);
    if (!recipe?.ingredients) continue;
    for (const [name, grams] of recipe.ingredients) totals.set(name, (totals.get(name) || 0) + Number(grams || 0));
  }
  return [...totals.entries()].map(([name, grams]) => ({ name, grams: Math.round(grams) })).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

// Carga estimada para 1 repetição (fórmula de Epley).
export const estimate1RM = (kg, reps) => (reps <= 1 ? kg : round(kg * (1 + reps / 30), 1));

export function loadStats(loadLog = [], exercise) {
  const list = loadLog.filter(x => x.exercise === exercise).sort((a, b) => (a.date + (a.id || '')).localeCompare(b.date + (b.id || '')));
  if (!list.length) return null;
  const last = list[list.length - 1];
  const best = list.reduce((top, x) => (estimate1RM(x.kg, x.reps) > estimate1RM(top.kg, top.reps) ? x : top), list[0]);
  // Progressão simples: fez 12+ reps → sobe a carga; menos de 6 → reduz um pouco.
  const step = last.kg < 20 ? 1 : 2.5;
  const next = last.reps >= 12 ? { kg: round(last.kg + step, 1), reps: 8, tip: 'Você dominou essa carga. Suba um pouco e volte para 8 repetições.' }
    : last.reps < 6 ? { kg: round(Math.max(0, last.kg - step), 1), reps: 8, tip: 'Carga pesada demais por enquanto. Reduza e capriche na execução.' }
    : { kg: last.kg, reps: last.reps + 1, tip: 'Mantenha a carga e tente fazer 1 repetição a mais.' };
  return { count: list.length, last, best, best1RM: estimate1RM(best.kg, best.reps), next, history: list.slice(-8) };
}

export const MEASURE_FIELDS = [
  { key: 'waist', label: 'Cintura', unit: 'cm' },
  { key: 'hip', label: 'Quadril', unit: 'cm' },
  { key: 'arm', label: 'Braço', unit: 'cm' },
  { key: 'thigh', label: 'Coxa', unit: 'cm' },
  { key: 'bodyFat', label: 'Gordura corporal', unit: '%' },
];

export function measurementsTrend(measurements = []) {
  const sorted = [...measurements].sort((a, b) => a.date.localeCompare(b.date));
  return MEASURE_FIELDS.map(field => {
    const values = sorted.filter(m => Number.isFinite(Number(m[field.key])) && m[field.key] !== '' && m[field.key] !== null).map(m => ({ date: m.date, value: Number(m[field.key]) }));
    if (!values.length) return { ...field, latest: null, first: null, delta: null, values: [] };
    const first = values[0].value; const latest = values[values.length - 1].value;
    return { ...field, first, latest, delta: round(latest - first, 1), values };
  });
}

// Plano do dia: regras simples a partir do que já foi registrado.
export function dailyCoach({ today, workoutHistory = [], activityLog = [], targets, eatenToday = 0, waterToday = 0, waterGoal = 2000, stepsToday = 0, stepGoal = 7000, habitsPending = 0 }) {
  const trainedOn = d => workoutHistory.some(x => x.date === d) || activityLog.some(x => x.date === d && Number(x.minutes) >= 20);
  const yesterday = addDaysKey(today, -1); const before = addDaysKey(today, -2);
  const trainedToday = trainedOn(today);
  const streak = trainedOn(yesterday) && trainedOn(before);
  const recent = workoutHistory.filter(x => x.date >= addDaysKey(today, -3)).map(x => String(x.category || '').toLowerCase());
  let workout;
  if (trainedToday) workout = { title: 'Treino do dia concluído ✅', text: 'Agora é recuperar: alongue 5 minutos, beba água e durma bem.' };
  else if (streak) workout = { title: 'Dia de recuperação ativa', text: 'Você treinou 2 dias seguidos. Hoje faça uma caminhada leve de 20–30 min e mobilidade.' };
  else if (recent.some(c => /muscula|força|hipertrof|programa/.test(c))) workout = { title: 'Cardio + core', text: 'Seu último treino foi de força. Hoje: 25 min de cardio moderado e 10 min de abdômen.' };
  else workout = { title: 'Treino de força', text: 'Faça um treino de musculação de corpo inteiro (ou um dos seus programas exclusivos).' };
  const tasks = [];
  if (targets?.calories) {
    const left = targets.calories - eatenToday;
    tasks.push(left > 0 ? { id: 'kcal', text: `Ainda cabem ~${left.toLocaleString('pt-BR')} kcal hoje. Priorize proteína (meta ${targets.protein} g).`, done: false }
      : { id: 'kcal', text: `Meta de ${targets.calories.toLocaleString('pt-BR')} kcal atingida. Se tiver fome, prefira vegetais e proteína magra.`, done: true });
  } else tasks.push({ id: 'kcal', text: 'Preencha seu perfil em Alimentação para receber metas de calorias e proteína.', done: false });
  tasks.push(waterToday >= waterGoal ? { id: 'water', text: 'Hidratação do dia completa 💧', done: true } : { id: 'water', text: `Beba mais ${(waterGoal - waterToday).toLocaleString('pt-BR')} ml de água (≈ ${Math.ceil((waterGoal - waterToday) / 250)} copos).`, done: false });
  tasks.push(stepsToday >= stepGoal ? { id: 'steps', text: 'Meta de passos batida 👟', done: true } : { id: 'steps', text: `Faltam ${(stepGoal - stepsToday).toLocaleString('pt-BR')} passos (≈ ${Math.ceil((stepGoal - stepsToday) / 110)} min de caminhada).`, done: false });
  tasks.push(habitsPending ? { id: 'habits', text: `Conclua ${habitsPending} hábito(s) para manter a sequência.`, done: false } : { id: 'habits', text: 'Todos os hábitos de hoje feitos 🔥', done: true });
  const done = tasks.filter(t => t.done).length + (trainedToday ? 1 : 0);
  return { workout, tasks, progress: Math.round((done / (tasks.length + 1)) * 100) };
}

// Desafios de 30 dias, conferidos pelos registros do próprio app.
export const CHALLENGES = [
  { id: 'steps10k', title: '10 mil passos', emoji: '👟', desc: 'Registre 10.000 passos ou mais por dia.', check: (d, x) => sum(x.stepEntries.filter(s => s.date === d), s => s.steps) >= 10000 },
  { id: 'hydration', title: 'Hidratação total', emoji: '💧', desc: 'Bata a sua meta de água todos os dias.', check: (d, x) => sum(x.waterLog.filter(s => s.date === d), s => s.ml) >= x.waterGoal },
  { id: 'move30', title: 'Movimento diário', emoji: '🔥', desc: 'Treine ou faça 30+ minutos de atividade por dia.', check: (d, x) => x.workoutHistory.some(w => w.date === d) || sum(x.activityLog.filter(a => a.date === d), a => a.minutes) >= 30 },
  { id: 'habits', title: 'Hábitos perfeitos', emoji: '✅', desc: 'Conclua todos os seus hábitos do dia.', check: (d, x) => x.habitCount > 0 && (x.habitLog[d] || []).length >= x.habitCount },
];

export function challengeProgress(challenge, startDate, today, data) {
  const days = [];
  for (let i = 0; i < 30; i++) {
    const date = addDaysKey(startDate, i);
    if (date > today) { days.push({ date, state: 'future' }); continue; }
    days.push({ date, state: challenge.check(date, data) ? 'done' : date === today ? 'today' : 'missed' });
  }
  const done = days.filter(d => d.state === 'done').length;
  const elapsed = days.filter(d => d.state !== 'future').length;
  return { days, done, elapsed, finished: elapsed >= 30, won: done >= 30, percent: Math.round((done / 30) * 100) };
}

// Relatório de 30 dias em texto simples (para copiar e enviar).
export function professionalReport({ name, today, profile = {}, targets, data }) {
  const start = addDaysKey(today, -29);
  const r = d => inRange(d.date, start, today);
  const weights = (data.weightEntries || []).filter(r).sort((a, b) => a.date.localeCompare(b.date));
  const foodDays = new Set((data.foodLog || []).filter(r).map(x => x.date)).size;
  const kcal = sum((data.foodLog || []).filter(r), x => x.calories);
  const lines = [
    `Relatório MurcheiFit — ${name || 'Usuário'}`,
    `Período: ${start.split('-').reverse().join('/')} a ${today.split('-').reverse().join('/')}`,
    '',
    `Perfil: ${profile.age ? profile.age + ' anos' : 'idade não informada'}, ${profile.height ? profile.height + ' cm' : 'altura não informada'}, objetivo: ${profile.goal || 'não informado'}, atividade: ${profile.activity || 'não informada'}`,
    targets?.calories ? `Meta estimada: ${targets.calories} kcal/dia · proteína ${targets.protein} g · carboidratos ${targets.carbs} g · gorduras ${targets.fat} g` : 'Meta calórica: perfil incompleto',
    '',
    `Peso: ${weights.length ? `${br(weights[0].value)} kg → ${br(weights[weights.length - 1].value)} kg (${br(round(weights[weights.length - 1].value - weights[0].value, 1))} kg em ${weights.length} registros)` : 'sem registros no período'}`,
    `Treinos concluídos: ${(data.workoutHistory || []).filter(r).length}`,
    `Atividades: ${(data.activityLog || []).filter(r).length} registros, ${sum((data.activityLog || []).filter(r), x => x.minutes)} min, ~${sum((data.activityLog || []).filter(r), x => x.calories)} kcal gastas`,
    `Alimentação: ${foodDays} dias registrados${foodDays ? `, média de ${Math.round(kcal / foodDays)} kcal/dia nos dias registrados` : ''}`,
    `Água: média de ${Math.round(sum((data.waterLog || []).filter(r), x => x.ml) / 30)} ml/dia`,
    `Passos: média de ${Math.round(sum((data.stepEntries || []).filter(r), x => x.steps) / 30)} por dia`,
    `Dias com hábitos concluídos: ${Object.entries(data.habitLog || {}).filter(([d, ids]) => inRange(d, start, today) && ids.length).length}/30`,
  ];
  const m = measurementsTrend(data.bodyMeasurements || []).filter(x => x.latest !== null);
  if (m.length) lines.push('', 'Medidas: ' + m.map(x => `${x.label} ${x.latest}${x.unit} (${x.delta > 0 ? '+' : ''}${x.delta})`).join(' · '));
  lines.push('', 'Valores estimados a partir dos registros do próprio usuário; não substituem avaliação profissional.');
  return lines.join('\n');
}
