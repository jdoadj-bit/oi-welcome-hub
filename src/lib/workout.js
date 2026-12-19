// Converte textos de descanso ("60–90 s", "1 min leve", "120 s") em segundos.
// Usa o menor valor da faixa; retorna null quando não há descanso definido.
export const parseRestSeconds = (rest) => {
  const text = String(rest || '').toLowerCase();
  const match = /(\d+(?:[.,]\d+)?)/.exec(text);
  if (!match) return null;
  const value = Number(match[1].replace(',', '.'));
  const seconds = /min/.test(text) && !/\d\s*s\b/.test(text) ? value * 60 : value;
  return seconds > 0 && seconds <= 600 ? Math.round(seconds) : null;
};

export const formatSeconds = (total) => {
  const s = Math.max(0, Math.round(total));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
