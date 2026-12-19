// Utilidades de data. Todas as datas de registro usam ISO local (AAAA-MM-DD).

export const toDateKey = (d = new Date()) =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const todayKey = () => toDateKey(new Date());

export const addDaysKey = (key, days) => {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
};

// Registros antigos de peso usavam DD/MM/AAAA; são convertidos ao carregar.
export const normalizeWeightDate = (date) => {
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(date || '').trim());
  return br ? br[3] + '-' + br[2] + '-' + br[1] : String(date || '');
};

export const normalizeWeightEntries = (list) => Array.isArray(list)
  ? list
      .filter((item) => item && Number.isFinite(Number(item.value)) && typeof item.date === 'string')
      .map((item) => ({ ...item, value: Number(item.value), date: normalizeWeightDate(item.date) }))
  : [];

// Ordenação estável: registros da mesma data mantêm a ordem de inclusão.
export const sortWeightEntries = (list) => normalizeWeightEntries(list).sort((a, b) => a.date.localeCompare(b.date));

export const formatIsoDate = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso);
