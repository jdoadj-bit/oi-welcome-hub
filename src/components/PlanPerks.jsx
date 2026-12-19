import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, ClipboardCopy, Lock, Minus, Plus, ShoppingCart, Trash2, Trophy } from 'lucide-react';
import PlanBadge from './PlanBadge.jsx';
import PlanIcon from './PlanIcon.jsx';
import {
  CHALLENGES, MEASURE_FIELDS, PLAN_PERKS, canUsePerk, challengeProgress, consistencyCalendar, dailyCoach,
  loadStats, measurementsTrend, professionalReport, shoppingList, weeklyReport,
} from '../lib/planPerks.js';
import { formatIsoDate } from '../lib/dates.js';

const fmt = v => (v === null || v === undefined ? '—' : typeof v === 'number' ? v.toLocaleString('pt-BR') : v);

function Locked({ perk, onPlans, loggedIn }) {
  return <div className="perk-locked"><Lock size={18} /><p>{loggedIn ? <>Exclusivo do plano <b>{perk.plan}</b>{perk.plan !== 'Ultra' ? ' e superiores' : ''}.</> : 'Entre na sua conta e assine para liberar.'}</p><button className="primary-small btn-3d btn-3d-sm" onClick={onPlans}>Ver planos <ArrowRight size={14} /></button></div>;
}

function PerkCard({ perk, unlocked, loggedIn, onPlans, children, wide }) {
  return <article className={`panel perk-card perk-${perk.id}${unlocked ? '' : ' is-locked'}${wide ? ' perk-wide' : ''}`}>
    <header><PlanBadge plan={perk.plan} size="sm" showLabel={false} /><div><h3>{perk.title}</h3><p>{perk.desc}</p></div></header>
    {unlocked ? children : <Locked perk={perk} onPlans={onPlans} loggedIn={loggedIn} />}
  </article>;
}

function Consistency({ data, today, waterGoal }) {
  const days = useMemo(() => consistencyCalendar(data, today, 35, waterGoal), [data, today, waterGoal]);
  const active = days.filter(d => d.score > 0).length;
  return <><div className="perk-heatmap" role="img" aria-label={`${active} de 35 dias com atividade`}>{days.map(d => <span key={d.date} className={'heat-' + d.score + (d.date === today ? ' today' : '')} title={`${formatIsoDate(d.date)} · ${d.score}/3`} />)}</div>
    <div className="perk-legend"><span>{active}/35 dias ativos</span><span className="heat-key">menos <i className="heat-0" /><i className="heat-1" /><i className="heat-2" /><i className="heat-3" /> mais</span></div>
    <small className="perk-note">Cada dia soma até 3 pontos: hábitos, movimento e água (80% da meta).</small></>;
}

function Measurements({ measurements, setMeasurements, today, notify }) {
  const [draft, setDraft] = useState({});
  const trend = measurementsTrend(measurements);
  const save = e => {
    e.preventDefault();
    const row = { id: Date.now(), date: today };
    let any = false;
    for (const f of MEASURE_FIELDS) {
      const v = Number(String(draft[f.key] ?? '').replace(',', '.'));
      if (draft[f.key] && Number.isFinite(v) && v > 0 && v < 300) { row[f.key] = v; any = true; }
    }
    if (!any) { notify('Informe ao menos uma medida válida.'); return; }
    setMeasurements(old => [...old.filter(m => m.date !== today), { ...(old.find(m => m.date === today) || {}), ...row }]);
    setDraft({}); notify('Medidas salvas! 📏');
  };
  return <>
    <div className="perk-measures">{trend.map(f => <div key={f.key}><small>{f.label}</small><strong>{fmt(f.latest)}<em>{f.latest !== null ? f.unit : ''}</em></strong>{f.delta !== null && f.values.length > 1 && <span className={f.delta < 0 ? 'down' : f.delta > 0 ? 'up' : ''}>{f.delta > 0 ? '+' : ''}{fmt(f.delta)} desde {formatIsoDate(f.values[0].date)}</span>}</div>)}</div>
    <form className="perk-form" onSubmit={save}>{MEASURE_FIELDS.map(f => <label key={f.key}>{f.label} ({f.unit})<input inputMode="decimal" value={draft[f.key] || ''} onChange={e => setDraft(d => ({ ...d, [f.key]: e.target.value }))} placeholder="—" /></label>)}<button className="primary-small btn-3d">Salvar medidas de hoje</button></form>
  </>;
}

function LoadLog({ loadLog, setLoadLog, exercises, today, notify }) {
  const [exercise, setExercise] = useState(exercises[0] || '');
  const [kg, setKg] = useState('');
  const [reps, setReps] = useState('');
  const stats = loadStats(loadLog, exercise);
  const add = e => {
    e.preventDefault();
    const k = Number(String(kg).replace(',', '.')); const r = Number(reps);
    if (!exercise || !Number.isFinite(k) || k < 0 || k > 500 || !Number.isInteger(r) || r < 1 || r > 100) { notify('Informe carga (0–500 kg) e repetições (1–100).'); return; }
    setLoadLog(old => [...old, { id: String(Date.now()), date: today, exercise, kg: k, reps: r }].slice(-1000));
    setKg(''); setReps(''); notify('Série registrada! 💪');
  };
  return <>
    <form className="perk-form perk-load-form" onSubmit={add}>
      <label className="span-2">Exercício<select value={exercise} onChange={e => setExercise(e.target.value)}>{exercises.map(n => <option key={n}>{n}</option>)}</select></label>
      <label>Carga (kg)<input inputMode="decimal" value={kg} onChange={e => setKg(e.target.value)} placeholder="Ex.: 20" /></label>
      <label>Repetições<input inputMode="numeric" value={reps} onChange={e => setReps(e.target.value)} placeholder="Ex.: 10" /></label>
      <button className="primary-small btn-3d"><Plus size={15} /> Registrar série</button>
    </form>
    {stats ? <div className="perk-load-stats">
      <div><small>Última</small><strong>{fmt(stats.last.kg)} kg × {stats.last.reps}</strong></div>
      <div><small>Recorde (1RM estimado)</small><strong>{fmt(stats.best1RM)} kg</strong></div>
      <div className="next"><small>Próxima série sugerida</small><strong>{fmt(stats.next.kg)} kg × {stats.next.reps}</strong><p>{stats.next.tip}</p></div>
      <div className="perk-load-history">{stats.history.map(h => <span key={h.id} title={formatIsoDate(h.date)}>{fmt(h.kg)}×{h.reps}<button type="button" aria-label="Apagar registro" onClick={() => setLoadLog(old => old.filter(x => x.id !== h.id))}><Trash2 size={11} /></button></span>)}</div>
    </div> : <p className="perk-note">Nenhuma série registrada para este exercício ainda.</p>}
  </>;
}

function WeeklyReport({ data, today }) {
  const report = useMemo(() => weeklyReport(data, today), [data, today]);
  return <><p className="perk-verdict">{report.verdict}</p><div className="perk-report">{report.rows.map(r => <div key={r.key} className={'trend-' + r.trend}><span>{r.label}</span><strong>{fmt(r.now)}{r.now !== null ? r.unit : ''}</strong><small>{r.delta === null ? 'sem comparação' : <>{r.trend === 'good' ? <ArrowUpRight size={13} /> : r.trend === 'bad' ? <ArrowDownRight size={13} /> : <Minus size={13} />} {r.delta > 0 ? '+' : ''}{fmt(r.delta)} vs semana passada</>}</small></div>)}</div></>;
}

function ShoppingList({ mealPlan, recipes, onGoMeals }) {
  const items = useMemo(() => shoppingList(mealPlan, recipes), [mealPlan, recipes]);
  const [checked, setChecked] = useState({});
  if (!items.length) return <div className="perk-empty"><ShoppingCart size={22} /><p>Adicione refeições no planejamento semanal (Alimentação) para gerar a lista.</p><button className="ghost-btn" onClick={onGoMeals}>Ir para Alimentação</button></div>;
  return <><ul className="perk-shopping">{items.map(i => <li key={i.name} className={checked[i.name] ? 'checked' : ''}><label><input type="checkbox" checked={!!checked[i.name]} onChange={e => setChecked(c => ({ ...c, [i.name]: e.target.checked }))} /> {i.name}</label><b>{i.grams >= 1000 ? fmt(Math.round(i.grams / 100) / 10) + ' kg' : i.grams + ' g'}</b></li>)}</ul>
    <CopyButton text={'Lista de compras MurcheiFit\n' + items.map(i => `- ${i.name}: ${i.grams} g`).join('\n')} label="Copiar lista" /></>;
}

function CopyButton({ text, label }) {
  const [done, setDone] = useState(false);
  return <button type="button" className="ghost-btn perk-copy" onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 2000); } catch { setDone(false); } }}>{done ? <><Check size={14} /> Copiado!</> : <><ClipboardCopy size={14} /> {label}</>}</button>;
}

function ThemePerk({ theme, current, setTheme, label, colors }) {
  return <button type="button" className={'perk-theme' + (current === theme ? ' active' : '')} onClick={() => setTheme(theme)} style={{ background: `linear-gradient(135deg, ${colors[0]}, ${colors[1]})` }}><span>{label}</span>{current === theme ? <Check size={16} /> : <small>Aplicar</small>}</button>;
}

function Coach({ coach }) {
  return <><div className="coach-ring" style={{ '--p': coach.progress }}><strong>{coach.progress}%</strong><small>do dia</small></div>
    <div className="coach-workout"><b>{coach.workout.title}</b><p>{coach.workout.text}</p></div>
    <ul className="coach-tasks">{coach.tasks.map(t => <li key={t.id} className={t.done ? 'done' : ''}><span>{t.done ? <Check size={13} /> : ''}</span>{t.text}</li>)}</ul></>;
}

function Challenges({ challenges, setChallenges, today, data, celebrate }) {
  return <div className="challenge-list">{CHALLENGES.map(ch => {
    const joined = challenges.find(c => c.id === ch.id);
    const prog = joined ? challengeProgress(ch, joined.startDate, today, data) : null;
    return <div key={ch.id} className={'challenge' + (prog?.won ? ' won' : '')}>
      <div className="challenge-head"><span className="challenge-emoji">{prog?.won ? '🏅' : ch.emoji}</span><div><b>{ch.title}</b><small>{ch.desc}</small></div>
        {joined ? <button className="cm-icon" aria-label={'Sair do desafio ' + ch.title} onClick={() => setChallenges(old => old.filter(c => c.id !== ch.id))}><Trash2 size={14} /></button>
          : <button className="primary-small btn-3d btn-3d-sm" onClick={() => { setChallenges(old => [...old, { id: ch.id, startDate: today }]); celebrate('Desafio "' + ch.title + '" aceito! 🔥'); }}>Começar</button>}</div>
      {prog && <><div className="challenge-days">{prog.days.map(d => <i key={d.date} className={d.state} title={formatIsoDate(d.date)} />)}</div><div className="challenge-foot"><span>{prog.done}/30 dias</span><span>{prog.won ? 'Desafio concluído! 🏆' : prog.finished ? 'Encerrado. Que tal recomeçar?' : `Dia ${prog.elapsed} de 30`}</span></div></>}
    </div>;
  })}</div>;
}

export default function PlanPerks(props) {
  const { plan, loggedIn, today, data, waterGoal, targets, onPlans, onGoMeals, notify, celebrate, theme, setTheme, accountName,
    measurements, setMeasurements, loadLog, setLoadLog, challenges, setChallenges, exercises, mealPlan, recipes, coachInput } = props;
  const can = id => canUsePerk(plan, id, loggedIn);
  const perk = id => PLAN_PERKS.find(p => p.id === id);
  const card = (id, children, wide) => <PerkCard key={id} perk={perk(id)} unlocked={can(id)} loggedIn={loggedIn} onPlans={onPlans} wide={wide}>{children}</PerkCard>;
  const coach = useMemo(() => dailyCoach(coachInput), [coachInput]);
  const unlockedCount = PLAN_PERKS.filter(p => can(p.id)).length;
  const report = can('proReport') ? professionalReport({ name: accountName, today, profile: data.nutritionProfile, targets, data }) : '';
  const section = (planName, intro, ids) => <section className={'perk-section perk-section-' + planName.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}>
    <div className="perk-section-head"><PlanIcon plan={planName} size={22} /><h2>{planName}</h2><p>{intro}</p></div>
    <div className="perk-grid">{ids}</div></section>;
  return <div className="perks-page">
    <div className="panel perks-hero"><div><span className="eyebrow">EXCLUSIVOS DOS PLANOS</span><h1>Funções únicas para cada plano</h1><p>Cada plano libera ferramentas próprias, e os planos maiores incluem as dos anteriores.</p></div>
      <div className="perks-hero-plan"><PlanBadge plan={loggedIn ? plan : 'Gratuito'} size="lg" /><small>{unlockedCount}/{PLAN_PERKS.length} liberados</small></div></div>
    {section('Básico', 'Organização e constância.', [
      card('consistency', <Consistency data={data} today={today} waterGoal={waterGoal} />),
      card('measurements', <Measurements measurements={measurements} setMeasurements={setMeasurements} today={today} notify={notify} />),
      card('loadLog', <LoadLog loadLog={loadLog} setLoadLog={setLoadLog} exercises={exercises} today={today} notify={notify} />, true),
    ])}
    {section('Pro', 'Análise e planejamento.', [
      card('weeklyReport', <WeeklyReport data={data} today={today} />, true),
      card('shoppingList', <ShoppingList mealPlan={mealPlan} recipes={recipes} onGoMeals={onGoMeals} />),
      card('themeNeon', <ThemePerk theme="neon" current={theme} setTheme={setTheme} label="Neon" colors={['#ff2bd6', '#00e5ff']} />),
    ])}
    {section('Ultra', 'Acompanhamento completo.', [
      card('dailyCoach', <Coach coach={coach} />, true),
      card('challenges', <Challenges challenges={challenges} setChallenges={setChallenges} today={today} data={data} celebrate={celebrate} />, true),
      card('proReport', <><pre className="perk-pre">{report}</pre><CopyButton text={report} label="Copiar relatório" /></>),
      card('themeGold', <ThemePerk theme="gold" current={theme} setTheme={setTheme} label="Ouro" colors={['#1a1405', '#d4a017']} />),
    ])}
    <p className="perk-note perk-footnote"><Trophy size={13} /> Sugestões automáticas baseadas nos seus registros. Elas não substituem orientação de médico, nutricionista ou educador físico.</p>
  </div>;
}
