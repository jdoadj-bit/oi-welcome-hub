// Regras de acesso por plano.
// O plano do usuário deve vir SEMPRE do servidor (get_my_plan), nunca do navegador.

export const PLAN_ORDER = ['Gratuito', 'Básico', 'Pro', 'Ultra'];

// Enquanto os pagamentos não estiverem ativos e validados no servidor, os
// recursos que hoje são gratuitos continuam liberados para todos. Ao ativar,
// eles passam a exigir o plano indicado (decisão do produto).
export const PAYMENTS_ACTIVE = false;

export const FEATURE_MIN_PLAN = {
  workoutSchedule: 'Básico',
  workoutHistory: 'Básico',
  mealPlanner: 'Pro',
  nutritionTargets: 'Pro',
};

export const planRank = (plan) => Math.max(0, PLAN_ORDER.indexOf(plan));
export const planIncludes = (userPlan, requiredPlan) => planRank(userPlan) >= planRank(requiredPlan);

export const canUseFeature = (userPlan, feature, paymentsActive = PAYMENTS_ACTIVE) => {
  const required = FEATURE_MIN_PLAN[feature];
  if (!required || !paymentsActive) return true;
  return planIncludes(userPlan, required);
};

// Programas exclusivos sempre exigem o plano correspondente (ou superior).
export const canAccessProgram = (userPlan, program) => planIncludes(userPlan, program.plan);
