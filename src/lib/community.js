import { supabase } from './supabase.js';

// Comunidade: feed de resultados (estilo rede social) sobre as tabelas de
// supabase/community.sql. Toda a segurança (quem pode postar, curtir, apagar,
// limites diários, moderação) é garantida no banco pelo RLS e por triggers.

export const BUCKET = 'community';
export const PAGE_SIZE = 10;
export const MAX_BODY = 600;
export const MAX_COMMENT = 300;

export const POST_KINDS = [
  { id: 'resultado', label: 'Resultado do dia', emoji: '📊' },
  { id: 'treino', label: 'Treino', emoji: '💪' },
  { id: 'refeicao', label: 'Refeição', emoji: '🥗' },
  { id: 'conquista', label: 'Conquista', emoji: '🏆' },
  { id: 'motivacao', label: 'Motivação', emoji: '✨' },
];

export const REPORT_REASONS = [
  { id: 'spam', label: 'Spam ou propaganda' },
  { id: 'ofensivo', label: 'Ofensivo, ódio ou assédio' },
  { id: 'nudez', label: 'Nudez ou conteúdo sexual' },
  { id: 'perigoso', label: 'Dieta/treino perigoso ou desinformação' },
  { id: 'outro', label: 'Outro motivo' },
];

export const AVATAR_COLORS = ['#a855f7', '#f97316', '#10b981', '#3b82f6', '#ec4899', '#eab308', '#14b8a6', '#ef4444'];

export const kindInfo = kind => POST_KINDS.find(item => item.id === kind) || POST_KINDS[0];

// Quanto tempo atrás, em português ("agora", "5 min", "3 h", "2 d", data).
export function timeAgo(value, now = Date.now()) {
  const date = new Date(value);
  const diff = Math.max(0, now - date.getTime()) / 1000;
  if (!Number.isFinite(diff)) return '';
  if (diff < 60) return 'agora';
  if (diff < 3600) return Math.floor(diff / 60) + ' min';
  if (diff < 86400) return Math.floor(diff / 3600) + ' h';
  if (diff < 7 * 86400) return Math.floor(diff / 86400) + ' d';
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

// Só números e textos curtos entram no cartão de resultado (o banco também
// limita o tamanho). Valores vazios ou zerados são descartados.
const STAT_KEYS = ['habits', 'streak', 'steps', 'workouts', 'water', 'kcal', 'minutes', 'weight'];
export function cleanStats(stats = {}) {
  const out = {};
  for (const key of STAT_KEYS) {
    const value = stats[key];
    if (value === undefined || value === null || value === '' || value === 0 || value === '0') continue;
    out[key] = typeof value === 'number' ? Math.round(value * 10) / 10 : String(value).slice(0, 24);
  }
  return out;
}

export const STAT_LABELS = {
  habits: { label: 'Hábitos', emoji: '✅' },
  streak: { label: 'Sequência', emoji: '🔥', suffix: ' dias' },
  steps: { label: 'Passos', emoji: '👟' },
  workouts: { label: 'Treinos', emoji: '💪' },
  water: { label: 'Água', emoji: '💧', suffix: ' ml' },
  kcal: { label: 'Kcal ativas', emoji: '⚡' },
  minutes: { label: 'Min ativos', emoji: '⏱️' },
  weight: { label: 'Peso', emoji: '⚖️', suffix: ' kg' },
};

export function formatStat(key, value) {
  const info = STAT_LABELS[key];
  const text = typeof value === 'number' ? value.toLocaleString('pt-BR') : value;
  return text + (info?.suffix || '');
}

const friendly = error => {
  const msg = String(error?.message || error || '');
  if (/Limite de|Muitos coment/i.test(msg)) return msg;
  if (/row-level security|42501|permission/i.test(msg)) return 'Você não tem permissão para fazer isso.';
  if (/Failed to fetch|NetworkError|network/i.test(msg)) return 'Sem conexão. Verifique a internet e tente de novo.';
  if (/duplicate key/i.test(msg)) return 'Isso já foi registrado.';
  return 'Não foi possível concluir agora. Tente novamente.';
};
const unwrap = ({ data, error }) => { if (error) throw new Error(friendly(error)); return data; };

export async function getMyCommunityProfile(userId) {
  const rows = unwrap(await supabase.from('community_profiles').select('*').eq('id', userId).limit(1));
  return rows?.[0] || null;
}

export async function saveCommunityProfile(userId, { displayName, bio, avatarColor }) {
  const row = {
    id: userId,
    display_name: displayName.trim().slice(0, 40),
    bio: bio?.trim() ? bio.trim().slice(0, 160) : null,
    avatar_color: avatarColor,
  };
  const rows = unwrap(await supabase.from('community_profiles').upsert(row).select());
  return rows?.[0] || row;
}

export async function fetchFeed({ before, authorId, limit = PAGE_SIZE } = {}) {
  let query = supabase.from('community_feed').select('*').order('created_at', { ascending: false }).limit(limit);
  if (before) query = query.lt('created_at', before);
  if (authorId) query = query.eq('author_id', authorId);
  const rows = unwrap(await query) || [];
  return attachImageUrls(rows);
}

// O bucket é privado: geramos links temporários (1 h) para as fotos.
export async function attachImageUrls(posts) {
  const paths = [...new Set(posts.map(p => p.image_path).filter(Boolean))];
  if (!paths.length) return posts;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, 3600);
  if (error) return posts;
  const urls = Object.fromEntries((data || []).filter(x => x.signedUrl).map(x => [x.path, x.signedUrl]));
  return posts.map(p => (p.image_path ? { ...p, image_url: urls[p.image_path] || null } : p));
}

// Redimensiona a foto no aparelho (máx. 1080 px, JPEG). Redesenhar no canvas
// também remove metadados como localização (EXIF) antes do envio.
export async function compressImage(file, maxSize = 1080, quality = 0.82) {
  if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Use uma foto JPG, PNG ou WEBP.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Foto muito grande (máximo 15 MB).');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Não foi possível ler essa foto.'));
      el.src = url;
    });
    const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob) throw new Error('Não foi possível preparar a foto.');
    if (blob.size > 5 * 1024 * 1024) throw new Error('Foto muito grande mesmo após compressão.');
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const randomId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

export async function createPost(userId, { kind, body, stats, imageBlob }) {
  let imagePath = null;
  if (imageBlob) {
    imagePath = `${userId}/${randomId()}.jpg`;
    unwrap(await supabase.storage.from(BUCKET).upload(imagePath, imageBlob, { contentType: 'image/jpeg', upsert: false }));
  }
  try {
    const rows = unwrap(await supabase.from('community_posts').insert({
      author_id: userId,
      kind,
      body: body.trim().slice(0, MAX_BODY),
      image_path: imagePath,
      stats: cleanStats(stats),
    }).select());
    return rows?.[0];
  } catch (error) {
    if (imagePath) await supabase.storage.from(BUCKET).remove([imagePath]);
    throw error;
  }
}

export async function deletePost(post) {
  unwrap(await supabase.from('community_posts').delete().eq('id', post.id));
  if (post.image_path) await supabase.storage.from(BUCKET).remove([post.image_path]);
}

export async function setLike(postId, userId, liked) {
  if (liked) unwrap(await supabase.from('community_likes').insert({ post_id: postId, user_id: userId }));
  else unwrap(await supabase.from('community_likes').delete().eq('post_id', postId).eq('user_id', userId));
}

export async function fetchComments(postId) {
  return unwrap(await supabase.from('community_comments')
    .select('id, post_id, author_id, body, created_at, author:community_profiles(display_name, avatar_color)')
    .eq('post_id', postId).order('created_at', { ascending: true }).limit(100)) || [];
}

export async function addComment(postId, userId, body) {
  const rows = unwrap(await supabase.from('community_comments')
    .insert({ post_id: postId, author_id: userId, body: body.trim().slice(0, MAX_COMMENT) })
    .select('id, post_id, author_id, body, created_at, author:community_profiles(display_name, avatar_color)'));
  return rows?.[0];
}

export async function deleteComment(commentId) {
  unwrap(await supabase.from('community_comments').delete().eq('id', commentId));
}

export async function reportContent(userId, { postId = null, commentId = null, reason, details = '' }) {
  unwrap(await supabase.from('community_reports').insert({
    reporter_id: userId, post_id: postId, comment_id: commentId, reason,
    details: details.trim() ? details.trim().slice(0, 300) : null,
  }));
}

export async function blockUser(userId, blockedId) {
  unwrap(await supabase.from('community_blocks').insert({ blocker_id: userId, blocked_id: blockedId }));
}

// Gera uma imagem quadrada (1080x1080) com o resultado do dia para
// compartilhar no Instagram/WhatsApp. Nada é enviado ao servidor.
export async function renderShareCard({ name, kindLabel, body, stats, dateText }) {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#2a0f4d'); bg.addColorStop(0.55, '#5b21b6'); bg.addColorStop(1, '#f97316');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(900, 160, 260, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(120, 980, 200, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = '800 54px system-ui, sans-serif';
  ctx.fillText('MurcheiFit', 80, 130);
  ctx.font = '600 34px system-ui, sans-serif';
  ctx.globalAlpha = 0.85; ctx.fillText(`${kindLabel} · ${dateText}`, 80, 190); ctx.globalAlpha = 1;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(String(name || 'Eu').slice(0, 24), 80, 300);
  const entries = Object.entries(cleanStats(stats)).slice(0, 6);
  const cardW = 440, cardH = 150;
  entries.forEach(([key, value], i) => {
    const x = 80 + (i % 2) * (cardW + 40);
    const y = 360 + Math.floor(i / 2) * (cardH + 30);
    ctx.fillStyle = 'rgba(255,255,255,.16)';
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, cardW, cardH, 28) : ctx.rect(x, y, cardW, cardH); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '600 30px system-ui, sans-serif';
    ctx.fillText(`${STAT_LABELS[key].emoji} ${STAT_LABELS[key].label}`, x + 30, y + 55);
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillText(formatStat(key, value), x + 30, y + 120);
  });
  if (body) {
    ctx.font = '500 34px system-ui, sans-serif';
    const words = String(body).split(/\s+/);
    let line = ''; let y = entries.length ? 360 + Math.ceil(entries.length / 2) * 180 + 40 : 400; let lines = 0;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > size - 160 && line) {
        ctx.fillText(line, 80, y); y += 48; line = word; lines += 1;
        if (lines >= 4 || y > 1000) { line += '…'; break; }
      } else line = test;
    }
    if (y <= 1010) ctx.fillText(line, 80, y);
  }
  ctx.font = '600 28px system-ui, sans-serif'; ctx.globalAlpha = 0.8;
  ctx.fillText('Um dia de cada vez. #MurcheiFit', 80, 1030);
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}

export async function sharePost(post, shareText) {
  const text = shareText || `${post.author_name} no MurcheiFit: ${post.body}`.slice(0, 280);
  try {
    const blob = await renderShareCard({
      name: post.author_name,
      kindLabel: kindInfo(post.kind).label,
      body: post.body,
      stats: post.stats,
      dateText: new Date(post.created_at).toLocaleDateString('pt-BR'),
    });
    const file = blob ? new File([blob], 'murcheifit-resultado.png', { type: 'image/png' }) : null;
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text, title: 'MurcheiFit' });
      return 'shared';
    }
    if (navigator.share) { await navigator.share({ text, title: 'MurcheiFit' }); return 'shared'; }
    if (file) {
      const url = URL.createObjectURL(file);
      const a = document.createElement('a'); a.href = url; a.download = file.name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      return 'downloaded';
    }
  } catch (error) {
    if (error?.name === 'AbortError') return 'cancelled';
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}
