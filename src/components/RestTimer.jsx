import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { formatSeconds, parseRestSeconds } from '../lib/workout.js';

// Cronômetro de descanso entre séries, com anel de progresso e vibração ao fim.
export default function RestTimer({ rest }) {
  const total = parseRestSeconds(rest);
  const [left, setLeft] = useState(total || 0);
  const [running, setRunning] = useState(false);
  const timer = useRef(null);

  useEffect(() => { setLeft(total || 0); setRunning(false); }, [total]);
  useEffect(() => {
    if (!running) return undefined;
    timer.current = window.setInterval(() => setLeft((s) => {
      if (s <= 1) {
        window.clearInterval(timer.current);
        setRunning(false);
        try { navigator.vibrate?.([180, 90, 180]); } catch {}
        return 0;
      }
      return s - 1;
    }), 1000);
    return () => window.clearInterval(timer.current);
  }, [running]);

  if (!total) return null;
  const pct = total ? (1 - left / total) * 100 : 0;
  const finished = left === 0;
  return (
    <div className={'rest-timer' + (running ? ' running' : '') + (finished ? ' finished' : '')}>
      <span className="rest-ring" style={{ '--pct': pct + '%' }}><Timer size={15} /></span>
      <strong aria-live="polite">{finished ? 'Bora!' : formatSeconds(left)}</strong>
      <button type="button" className="btn-3d btn-3d-sm" onClick={() => { if (finished) setLeft(total); setRunning((r) => !r || finished); }} aria-label={running ? 'Pausar descanso' : 'Iniciar descanso'}>
        {running ? <Pause size={14} /> : <Play size={14} />}{running ? 'Pausar' : finished ? 'De novo' : 'Descanso'}
      </button>
      <button type="button" className="rest-reset" onClick={() => { setRunning(false); setLeft(total); }} aria-label="Reiniciar descanso"><RotateCcw size={14} /></button>
    </div>
  );
}
