import { Crown, Gem, Star, Leaf } from 'lucide-react';

// Selo visual de cada plano. Cores e ícones definidos em modern.css (.plan-seal-*).
const seals = {
  'Gratuito': { key: 'free', icon: Leaf, label: 'Gratuito' },
  'Básico': { key: 'basic', icon: Star, label: 'Básico' },
  'Pro': { key: 'pro', icon: Gem, label: 'Pro' },
  'Ultra': { key: 'ultra', icon: Crown, label: 'Ultra' },
};

export default function PlanBadge({ plan, size = 'md', showLabel = true, className = '' }) {
  const seal = seals[plan] || seals['Gratuito'];
  const Icon = seal.icon;
  return (
    <span className={`plan-seal plan-seal-${seal.key} plan-seal-${size} ${className}`} title={`Selo do plano ${seal.label}`}>
      <span className="plan-seal-medal" aria-hidden="true"><Icon /></span>
      {showLabel && <span className="plan-seal-label">{seal.label}</span>}
    </span>
  );
}
