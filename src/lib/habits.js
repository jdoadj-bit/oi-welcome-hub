import { addDaysKey } from './dates.js';

// Um hábito só conta como concluído no dia em que foi marcado (doneDate).
// Hábitos salvos antes desta regra (sem doneDate) e marcados contam como hoje.
export const normalizeHabitDay = (habit, today) => {
  const doneDate = habit.doneDate ?? (habit.done ? today : null);
  return { ...habit, doneDate, done: doneDate === today };
};

// habitLog: { 'AAAA-MM-DD': [ids concluídos] }
export const updateHabitLog = (log, date, completedIds) => {
  const next = { ...(log || {}) };
  if (completedIds.length) next[date] = [...completedIds];
  else delete next[date];
  return next;
};

// Dias seguidos com pelo menos um hábito concluído. Se hoje ainda não teve
// conclusão, a sequência de ontem continua valendo até o fim do dia.
export const computeStreak = (log, today) => {
  const has = (key) => Array.isArray(log?.[key]) && log[key].length > 0;
  let cursor = has(today) ? today : addDaysKey(today, -1);
  let streak = 0;
  while (has(cursor) && streak < 3650) { streak += 1; cursor = addDaysKey(cursor, -1); }
  return streak;
};

export const computeBestStreak = (log) => {
  const days = Object.keys(log || {}).filter((k) => Array.isArray(log[k]) && log[k].length).sort();
  let best = 0, run = 0, prev = null;
  for (const day of days) {
    run = prev && addDaysKey(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
};
