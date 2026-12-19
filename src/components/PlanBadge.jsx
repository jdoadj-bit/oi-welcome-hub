import PlanIcon from './PlanIcon.jsx';

// Selo visual de cada plano: medalha com o ícone exclusivo do plano.
// Cores e animações em modern.css (.plan-seal-*).
const seals = {
  'Gratuito': { key: 'free', label: 'Gratuito' },
  'Básico': { key: 'basic', label: 'Básico' },
  'Pro': { key: 'pro', label: 'Pro' },
  'Ultra': { key: 'ultra', label: 'Ultra' },
};

export default function PlanBadge({ plan, size = 'md', showLabel = true, className = '' }) {
  const name = seals[plan] ? plan : 'Gratuito';
  const seal = seals[name];
  return (
    <span className={`plan-seal plan-seal-${seal.key} plan-seal-${size} ${className}`} title={`Selo do plano ${seal.label}`}>
      <span className="plan-seal-medal" aria-hidden="true"><PlanIcon plan={name} className="plan-seal-icon" /></span>
      {showLabel && <span className="plan-seal-label">{seal.label}</span>}
    </span>
  );
}
