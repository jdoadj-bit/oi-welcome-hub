import { useEffect, useState } from 'react';

// Chuva de confetes leve, sem dependências. Dispara quando "trigger" muda.
const colors = ['#b45df2', '#ff8747', '#35c9b2', '#ffd166', '#ff5fa2', '#7cc4ff'];

export default function Celebration({ trigger, message }) {
  const [pieces, setPieces] = useState([]);
  useEffect(() => {
    if (!trigger) return undefined;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setPieces(reduce ? [] : Array.from({ length: 70 }, (_, i) => ({
      id: trigger + '-' + i,
      left: Math.random() * 100,
      delay: Math.random() * 0.35,
      duration: 1.6 + Math.random() * 1.2,
      color: colors[i % colors.length],
      rotate: Math.random() * 360,
      size: 6 + Math.random() * 7,
      round: Math.random() > 0.6,
    })));
    const t = window.setTimeout(() => setPieces([]), 3200);
    return () => window.clearTimeout(t);
  }, [trigger]);
  if (!trigger || (!pieces.length && !message)) return null;
  return (
    <div className="celebration" aria-hidden={!message}>
      {pieces.map((p) => (
        <i key={p.id} style={{ left: p.left + '%', background: p.color, width: p.size, height: p.round ? p.size : p.size * 0.45, borderRadius: p.round ? '50%' : 2, animationDelay: p.delay + 's', animationDuration: p.duration + 's', '--r': p.rotate + 'deg' }} />
      ))}
    </div>
  );
}
