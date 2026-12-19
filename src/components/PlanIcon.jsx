import { useId } from 'react';

// Ícones exclusivos dos planos, desenhados para o MurcheiFit.
// Gratuito: broto (o começo) · Básico: haltere (constância)
// Pro: raio (intensidade) · Ultra: coroa com joia (topo)
const palettes = {
  'Gratuito': ['#c6d4e3', '#7d8fa6'],
  'Básico': ['#5ef0b0', '#0f8a63'],
  'Pro': ['#d9a6ff', '#7c3aed'],
  'Ultra': ['#ffe38a', '#e08a00'],
};

function Shape({ plan, fill }) {
  if (plan === 'Básico') return (
    <g fill={fill}>
      <rect x="2" y="8" width="3.2" height="8" rx="1.2" />
      <rect x="5.6" y="6" width="3.4" height="12" rx="1.4" />
      <rect x="9" y="10.6" width="6" height="2.8" rx="1" />
      <rect x="15" y="6" width="3.4" height="12" rx="1.4" />
      <rect x="18.8" y="8" width="3.2" height="8" rx="1.2" />
    </g>
  );
  if (plan === 'Pro') return (
    <path fill={fill} d="M13.6 1.8 4.4 13.2a.8.8 0 0 0 .62 1.3h5.1l-1.5 7.3c-.16.8.86 1.27 1.37.63l9.2-11.4a.8.8 0 0 0-.62-1.3h-5.1l1.5-7.3c.16-.8-.86-1.27-1.37-.63Z" />
  );
  if (plan === 'Ultra') return (
    <g>
      <path fill={fill} d="M2.6 7.4 7.2 11 11.2 4.2a.9.9 0 0 1 1.56 0L16.8 11l4.6-3.6c.6-.47 1.46.07 1.3.82l-2.2 10a1.2 1.2 0 0 1-1.17.94H4.67A1.2 1.2 0 0 1 3.5 18.2l-2.2-10c-.16-.75.7-1.29 1.3-.82Z" />
      <path fill="#fff" fillOpacity=".9" d="m12 11.2 1.9 2.3-1.9 2.3-1.9-2.3Z" />
      <rect x="4" y="20.2" width="16" height="2" rx="1" fill={fill} />
    </g>
  );
  // Gratuito: broto
  return (
    <g fill={fill}>
      <path d="M11.2 22v-8.2h1.6V22a.8.8 0 0 1-1.6 0Z" />
      <path d="M12 14.4C12 9.6 8.6 6.6 3.6 6.6c0 5 3.4 7.8 8.4 7.8Z" />
      <path d="M12 12c0-5 3-8.6 8.4-9 0 5.4-3.2 9-8.4 9Z" />
    </g>
  );
}

export default function PlanIcon({ plan = 'Gratuito', size = 16, className = '', title }) {
  const id = useId().replace(/:/g, '');
  const [c1, c2] = palettes[plan] || palettes['Gratuito'];
  return (
    <svg className={'plan-icon ' + className} width={size} height={size} viewBox="0 0 24 24" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={`pi-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c1} />
          <stop offset="1" stopColor={c2} />
        </linearGradient>
      </defs>
      <Shape plan={plan} fill={`url(#pi-${id})`} />
    </svg>
  );
}
