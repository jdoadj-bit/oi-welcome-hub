import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Flag, Heart, ImagePlus, LogIn, MessageCircle, MoreHorizontal, Send, Share2, ShieldCheck, Trash2, UserX, Users, X } from 'lucide-react';
import PlanBadge from './PlanBadge.jsx';
import PlanIcon from './PlanIcon.jsx';
import {
  AVATAR_COLORS, MAX_BODY, MAX_COMMENT, PAGE_SIZE, POST_KINDS, REPORT_REASONS, STAT_LABELS,
  addComment, blockUser, cleanStats, compressImage, createPost, deleteComment, deletePost,
  fetchComments, fetchFeed, formatStat, getMyCommunityProfile, kindInfo, reportContent,
  saveCommunityProfile, setLike, sharePost, timeAgo,
} from '../lib/community.js';

function Avatar({ name, color, size = 40 }) {
  return <span className="cm-avatar" style={{ background: color || '#a855f7', width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">{(name || '?').trim().charAt(0).toUpperCase()}</span>;
}

function StatsGrid({ stats }) {
  const entries = Object.entries(cleanStats(stats));
  if (!entries.length) return null;
  return <div className="cm-stats">{entries.map(([key, value]) => <div key={key}><span>{STAT_LABELS[key].emoji}</span><strong>{formatStat(key, value)}</strong><small>{STAT_LABELS[key].label}</small></div>)}</div>;
}

const RULES = [
  'Respeito sempre: nada de ofensas, comparações maldosas ou comentários sobre o corpo dos outros.',
  'Sem nudez, conteúdo sexual ou fotos de outras pessoas sem autorização.',
  'Não divulgue dietas extremas, remédios ou "fórmulas milagrosas".',
  'Sem propaganda ou spam. Posts denunciados por várias pessoas são ocultados.',
];

function ProfileSetup({ userId, initialName, onSaved, existing, onCancel }) {
  const [name, setName] = useState(existing?.display_name || initialName || '');
  const [bio, setBio] = useState(existing?.bio || '');
  const [color, setColor] = useState(existing?.avatar_color || AVATAR_COLORS[0]);
  const [accepted, setAccepted] = useState(Boolean(existing));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const submit = async e => {
    e.preventDefault();
    if (name.trim().length < 2) { setError('Escolha um nome com pelo menos 2 letras.'); return; }
    if (!accepted) { setError('Para participar, aceite as regras da comunidade.'); return; }
    setBusy(true); setError('');
    try { onSaved(await saveCommunityProfile(userId, { displayName: name, bio, avatarColor: color })); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <form className="card cm-setup" onSubmit={submit}>
    <div className="cm-setup-head"><Avatar name={name} color={color} size={64} /><div><h2>{existing ? 'Editar perfil da comunidade' : 'Crie seu perfil na comunidade'}</h2><p>É assim que as outras pessoas vão te ver. Use um apelido se preferir.</p></div></div>
    <label>Nome público<input value={name} maxLength={40} onChange={e => setName(e.target.value)} placeholder="Ex.: Ana Fit" /></label>
    <label>Bio (opcional)<input value={bio} maxLength={160} onChange={e => setBio(e.target.value)} placeholder="Ex.: -8 kg desde março, foco no treino!" /></label>
    <div className="cm-colors" role="radiogroup" aria-label="Cor do avatar">{AVATAR_COLORS.map(c => <button type="button" key={c} role="radio" aria-checked={color === c} aria-label={'Cor ' + c} className={color === c ? 'active' : ''} style={{ background: c }} onClick={() => setColor(c)} />)}</div>
    {!existing && <div className="cm-rules"><strong><ShieldCheck size={16} /> Regras da comunidade</strong><ul>{RULES.map(r => <li key={r}>{r}</li>)}</ul>
      <label className="consent-option"><input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} /><span>Li e aceito as regras. Sei que meus posts ficam visíveis para quem usa o MurcheiFit logado.</span></label></div>}
    {error && <p className="cm-error" role="alert">{error}</p>}
    <div className="cm-row-end">{onCancel && <button type="button" className="ghost-btn" onClick={onCancel}>Cancelar</button>}<button className="primary-small btn-3d" disabled={busy}>{busy ? 'Salvando…' : existing ? 'Salvar' : 'Entrar na comunidade'}</button></div>
  </form>;
}

function Composer({ userId, profile, plan, todayStats, onPosted, notify }) {
  const [kind, setKind] = useState('resultado');
  const [body, setBody] = useState('');
  const [attachStats, setAttachStats] = useState(true);
  const [includeWeight, setIncludeWeight] = useState(false);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef(null);
  const stats = attachStats ? cleanStats({ ...todayStats, weight: includeWeight ? todayStats.weight : undefined }) : {};
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const pickImage = async e => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    try { const blob = await compressImage(file); setImage(blob); setPreview(URL.createObjectURL(blob)); setError(''); }
    catch (err) { setError(err.message); }
  };
  const submit = async e => {
    e.preventDefault();
    if (!body.trim() && !image && !Object.keys(stats).length) { setError('Escreva algo, adicione uma foto ou anexe seu resultado.'); return; }
    setBusy(true); setError('');
    try {
      const post = await createPost(userId, { kind, body, stats, imageBlob: image });
      onPosted({ ...post, author_name: profile.display_name, author_color: profile.avatar_color, author_plan: plan, liked_by_me: false, image_url: preview || null, like_count: 0, comment_count: 0 });
      setBody(''); setImage(null); setPreview('');
      notify('Post publicado! A comunidade agradece 💜');
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return <form className="card cm-composer" onSubmit={submit}>
    <div className="cm-composer-top"><Avatar name={profile.display_name} color={profile.avatar_color} size={44} />
      <textarea value={body} maxLength={MAX_BODY} onChange={e => setBody(e.target.value)} placeholder={kind === 'resultado' ? 'Como foi seu dia? Conte seu resultado…' : 'Compartilhe com a comunidade…'} aria-label="Texto do post" rows={3} /></div>
    <div className="cm-kinds" role="radiogroup" aria-label="Tipo de post">{POST_KINDS.map(k => <button type="button" key={k.id} role="radio" aria-checked={kind === k.id} className={kind === k.id ? 'active' : ''} onClick={() => setKind(k.id)}>{k.emoji} {k.label}</button>)}</div>
    {preview && <div className="cm-preview"><img src={preview} alt="Prévia da foto" /><button type="button" aria-label="Remover foto" onClick={() => { setImage(null); setPreview(''); }}><X size={16} /></button></div>}
    {attachStats && Object.keys(stats).length > 0 && <StatsGrid stats={stats} />}
    <div className="cm-composer-tools">
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickImage} />
      <button type="button" className="cm-tool" onClick={() => fileRef.current?.click()}><ImagePlus size={17} /> Foto</button>
      <label className="cm-toggle"><input type="checkbox" checked={attachStats} onChange={e => setAttachStats(e.target.checked)} /> Anexar resultado de hoje</label>
      {attachStats && todayStats.weight ? <label className="cm-toggle"><input type="checkbox" checked={includeWeight} onChange={e => setIncludeWeight(e.target.checked)} /> Mostrar meu peso</label> : null}
      <span className="cm-counter">{body.length}/{MAX_BODY}</span>
      <button className="primary-small btn-3d" disabled={busy}><Send size={15} /> {busy ? 'Publicando…' : 'Publicar'}</button>
    </div>
    {error && <p className="cm-error" role="alert">{error}</p>}
    <p className="cm-hint"><Camera size={13} /> A foto é reduzida no seu aparelho e a localização (EXIF) é removida antes do envio.</p>
  </form>;
}

function ReportDialog({ target, onClose, onSend }) {
  const [reason, setReason] = useState('spam');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  return <div className="modal-backdrop" onClick={onClose}><form className="modal cm-report" onClick={e => e.stopPropagation()} onSubmit={async e => { e.preventDefault(); setBusy(true); await onSend(reason, details); setBusy(false); }}>
    <h3><Flag size={18} /> Denunciar {target.commentId ? 'comentário' : 'post'}</h3>
    <p>A denúncia é anônima. Conteúdos denunciados por várias pessoas são ocultados automaticamente e revisados.</p>
    {REPORT_REASONS.map(r => <label key={r.id} className="cm-radio"><input type="radio" name="reason" checked={reason === r.id} onChange={() => setReason(r.id)} /> {r.label}</label>)}
    <textarea value={details} maxLength={300} onChange={e => setDetails(e.target.value)} placeholder="Detalhes (opcional)" rows={2} />
    <div className="cm-row-end"><button type="button" className="ghost-btn" onClick={onClose}>Cancelar</button><button className="primary-small btn-3d" disabled={busy}>Enviar denúncia</button></div>
  </form></div>;
}

function Comments({ post, userId, onCount, onReport, notify }) {
  const [items, setItems] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { let alive = true; fetchComments(post.id).then(rows => alive && setItems(rows)).catch(err => { notify(err.message); setItems([]); }); return () => { alive = false; }; }, [post.id]);
  const send = async e => {
    e.preventDefault(); if (!text.trim()) return;
    setBusy(true);
    try { const row = await addComment(post.id, userId, text); setItems(old => [...(old || []), row]); setText(''); onCount(1); }
    catch (err) { notify(err.message); }
    finally { setBusy(false); }
  };
  const remove = async c => {
    try { await deleteComment(c.id); setItems(old => old.filter(x => x.id !== c.id)); onCount(-1); } catch (err) { notify(err.message); }
  };
  return <div className="cm-comments">
    {items === null ? <p className="cm-muted">Carregando comentários…</p> : items.length === 0 ? <p className="cm-muted">Seja a primeira pessoa a comentar 💬</p> :
      items.map(c => <div className="cm-comment" key={c.id}><Avatar name={c.author?.display_name} color={c.author?.avatar_color} size={28} /><div><strong>{c.author?.display_name || 'Usuário'}</strong> <small>{timeAgo(c.created_at)}</small><p>{c.body}</p></div>
        {(c.author_id === userId || post.author_id === userId) ? <button className="cm-icon" aria-label="Apagar comentário" onClick={() => remove(c)}><Trash2 size={14} /></button> : <button className="cm-icon" aria-label="Denunciar comentário" onClick={() => onReport({ commentId: c.id })}><Flag size={14} /></button>}</div>)}
    <form className="cm-comment-form" onSubmit={send}><input value={text} maxLength={MAX_COMMENT} onChange={e => setText(e.target.value)} placeholder="Escreva um comentário gentil…" aria-label="Comentário" /><button className="cm-icon send" disabled={busy || !text.trim()} aria-label="Enviar comentário"><Send size={16} /></button></form>
  </div>;
}

function PostCard({ post, userId, onChange, onRemove, onBlock, onReport, notify }) {
  const [menu, setMenu] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [pop, setPop] = useState(false);
  const mine = post.author_id === userId;
  const kind = kindInfo(post.kind);
  const toggleLike = async () => {
    const liked = !post.liked_by_me;
    onChange({ ...post, liked_by_me: liked, like_count: Math.max(0, post.like_count + (liked ? 1 : -1)) });
    if (liked) { setPop(true); setTimeout(() => setPop(false), 600); }
    try { await setLike(post.id, userId, liked); }
    catch (err) { onChange(post); notify(err.message); }
  };
  const share = async () => {
    const result = await sharePost(post);
    if (result === 'copied') notify('Texto copiado para compartilhar!');
    if (result === 'downloaded') notify('Imagem do resultado baixada. Poste onde quiser!');
    if (result === 'failed') notify('Não foi possível compartilhar neste aparelho.');
  };
  return <article className={'card cm-post' + (post.hidden ? ' is-hidden' : '')}>
    <header className="cm-post-head">
      <Avatar name={post.author_name} color={post.author_color} />
      <div className="cm-post-author"><strong>{post.author_name} <PlanIcon plan={post.author_plan || 'Gratuito'} size={15} title={'Plano ' + (post.author_plan || 'Gratuito')} /></strong><small>{timeAgo(post.created_at)} · <span className={'cm-kind cm-kind-' + post.kind}>{kind.emoji} {kind.label}</span></small></div>
      {post.author_plan && post.author_plan !== 'Gratuito' && <PlanBadge plan={post.author_plan} size="sm" showLabel={false} />}
      <div className="cm-menu-wrap"><button className="cm-icon" aria-label="Opções do post" aria-expanded={menu} onClick={() => setMenu(m => !m)}><MoreHorizontal size={18} /></button>
        {menu && <div className="cm-menu" onMouseLeave={() => setMenu(false)}>
          {mine ? <button onClick={() => { setMenu(false); onRemove(post); }}><Trash2 size={15} /> Apagar post</button> : <>
            <button onClick={() => { setMenu(false); onReport({ postId: post.id }); }}><Flag size={15} /> Denunciar</button>
            <button onClick={() => { setMenu(false); onBlock(post); }}><UserX size={15} /> Bloquear {post.author_name}</button></>}
        </div>}
      </div>
    </header>
    {post.hidden && <p className="cm-hidden-note">Este post foi ocultado após denúncias e só você pode vê-lo.</p>}
    {post.body && <p className="cm-body">{post.body}</p>}
    {post.image_url && <div className="cm-image" onDoubleClick={() => !post.liked_by_me && toggleLike()}><img src={post.image_url} alt={'Foto de ' + post.author_name} loading="lazy" />{pop && <Heart className="cm-heart-burst" size={90} fill="currentColor" />}</div>}
    <StatsGrid stats={post.stats} />
    <footer className="cm-actions">
      <button className={'cm-action' + (post.liked_by_me ? ' liked' : '') + (pop ? ' pop' : '')} onClick={toggleLike} aria-pressed={post.liked_by_me} aria-label="Curtir"><Heart size={19} fill={post.liked_by_me ? 'currentColor' : 'none'} /> {post.like_count}</button>
      <button className={'cm-action' + (showComments ? ' active' : '')} onClick={() => setShowComments(s => !s)} aria-label="Comentários"><MessageCircle size={19} /> {post.comment_count}</button>
      <button className="cm-action" onClick={share} aria-label="Compartilhar"><Share2 size={19} /> Compartilhar</button>
    </footer>
    {showComments && <Comments post={post} userId={userId} notify={notify} onReport={onReport} onCount={d => onChange({ ...post, comment_count: Math.max(0, post.comment_count + d) })} />}
  </article>;
}

export default function Community({ authUser, configured, plan, accountName, todayStats, notify, onLogin }) {
  const userId = authUser?.id;
  const [profile, setProfile] = useState(undefined);
  const [editing, setEditing] = useState(false);
  const [posts, setPosts] = useState([]);
  const [filter, setFilter] = useState('todos');
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [report, setReport] = useState(null);

  useEffect(() => {
    if (!configured || !userId) return;
    let alive = true;
    setProfile(undefined);
    getMyCommunityProfile(userId).then(p => alive && setProfile(p)).catch(err => { if (alive) { setProfile(null); setLoadError(err.message); } });
    return () => { alive = false; };
  }, [configured, userId]);

  const load = useCallback(async (reset) => {
    setLoading(true); setLoadError('');
    try {
      const before = reset ? undefined : posts[posts.length - 1]?.created_at;
      const rows = await fetchFeed({ before, authorId: filter === 'meus' ? userId : undefined });
      setPosts(old => (reset ? rows : [...old, ...rows.filter(r => !old.some(o => o.id === r.id))]));
      setHasMore(rows.length === PAGE_SIZE);
    } catch (err) { setLoadError(err.message); }
    finally { setLoading(false); }
  }, [posts, filter, userId]);

  useEffect(() => { if (profile) load(true); /* eslint-disable-next-line */ }, [profile?.id, filter]);

  const head = <div className="cm-hero card"><div><span className="cm-hero-icon"><Users size={26} /></span><div><h1>Comunidade MurcheiFit</h1><p>Poste seus resultados diários, inspire e se inspire. Curta, comente e compartilhe a evolução de todo mundo.</p></div></div>
    {profile && <button className="cm-me" onClick={() => setEditing(true)} title="Editar perfil"><Avatar name={profile.display_name} color={profile.avatar_color} size={36} /><span><strong>{profile.display_name}</strong><PlanBadge plan={plan} size="sm" /></span></button>}</div>;

  if (!configured || !userId) return <div className="cm-page">{head}<div className="card cm-locked"><LogIn size={30} /><h2>Entre na sua conta para participar</h2><p>{configured ? 'A comunidade é só para pessoas com conta, para manter um espaço seguro. Seus dados do app continuam privados: só aparece o que você decidir postar.' : 'A comunidade precisa da conexão com o servidor (Supabase) configurada no ambiente de publicação.'}</p>{configured && <button className="primary-small btn-3d" onClick={onLogin}>Entrar ou criar conta</button>}</div></div>;

  if (profile === undefined) return <div className="cm-page">{head}<div className="card cm-skeleton" aria-busy="true"><span /><span /><span /></div></div>;
  if (!profile || editing) return <div className="cm-page">{head}<ProfileSetup userId={userId} initialName={accountName} existing={profile} onCancel={profile ? () => setEditing(false) : null} onSaved={p => { setProfile(p); setEditing(false); if (!profile) notify('Bem-vindo(a) à comunidade! 🎉'); }} />{loadError && <p className="cm-error">{loadError}</p>}</div>;

  const updatePost = next => setPosts(old => old.map(p => (p.id === next.id ? next : p)));
  const removePost = async post => {
    if (!window.confirm('Apagar este post? Isso não pode ser desfeito.')) return;
    try { await deletePost(post); setPosts(old => old.filter(p => p.id !== post.id)); notify('Post apagado.'); } catch (err) { notify(err.message); }
  };
  const block = async post => {
    if (!window.confirm(`Bloquear ${post.author_name}? Você não verá mais os posts e comentários dessa pessoa.`)) return;
    try { await blockUser(userId, post.author_id); notify('Pessoa bloqueada.'); load(true); } catch (err) { notify(err.message); }
  };
  const sendReport = async (reason, details) => {
    try { await reportContent(userId, { ...report, reason, details }); notify('Denúncia enviada. Obrigado por cuidar da comunidade!'); if (report.postId) setPosts(old => old.filter(p => p.id !== report.postId)); }
    catch (err) { notify(err.message); }
    setReport(null);
  };

  return <div className="cm-page">{head}
    <Composer userId={userId} profile={profile} plan={plan} todayStats={todayStats} notify={notify} onPosted={post => { setPosts(old => [post, ...old]); }} />
    <div className="cm-filter" role="tablist">{[['todos', 'Todos os posts'], ['meus', 'Meus posts']].map(([id, label]) => <button key={id} role="tab" aria-selected={filter === id} className={filter === id ? 'active' : ''} onClick={() => setFilter(id)}>{label}</button>)}</div>
    {loadError && <div className="card cm-error-card"><p>{loadError}</p><button className="ghost-btn" onClick={() => load(true)}>Tentar de novo</button></div>}
    <div className="cm-feed">{posts.map(post => <PostCard key={post.id} post={post} userId={userId} notify={notify} onChange={updatePost} onRemove={removePost} onBlock={block} onReport={setReport} />)}</div>
    {!loading && !loadError && posts.length === 0 && <div className="card cm-empty"><span>🌱</span><h3>{filter === 'meus' ? 'Você ainda não postou' : 'Nenhum post ainda'}</h3><p>Que tal compartilhar seu resultado de hoje e começar a conversa?</p></div>}
    {loading && <div className="card cm-skeleton" aria-busy="true"><span /><span /><span /></div>}
    {hasMore && !loading && <button className="ghost-btn cm-more" onClick={() => load(false)}>Carregar mais</button>}
    {report && <ReportDialog target={report} onClose={() => setReport(null)} onSend={sendReport} />}
  </div>;
}
