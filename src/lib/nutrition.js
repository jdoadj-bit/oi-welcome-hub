// Estimativas nutricionais de referência (não substituem nutricionista).
// Gasto basal pela equação de Mifflin-St Jeor.

export const activityFactors = { Baixo: 1.2, Leve: 1.375, Moderado: 1.55, Alto: 1.725 };

export const calculateBMR = ({ sex, age, height, weight }) => {
  const base = 10 * weight + 6.25 * height - 5 * age;
  if (sex === 'Masculino') return base + 5;
  if (sex === 'Feminino') return base - 161;
  return base - 78; // média entre as duas equações quando o sexo não é informado
};

export const minimumCalories = (sex) => (sex === 'Masculino' ? 1500 : sex === 'Feminino' ? 1200 : 1350);

export const calculateTargets = (profile) => {
  const age = Number(profile?.age), height = Number(profile?.height), weight = Number(profile?.weight);
  if (!(age >= 18 && height >= 100 && weight >= 25)) return null;
  const bmr = calculateBMR({ sex: profile.sex, age, height, weight });
  const tdee = bmr * (activityFactors[profile.activity] || 1.375);
  let calories = tdee;
  if (profile.goal === 'Emagrecer') calories = tdee - Math.min(500, tdee * 0.2);
  if (profile.goal === 'Ganhar massa') calories = tdee * 1.1;
  calories = Math.max(minimumCalories(profile.sex), calories);
  calories = Math.round(calories / 10) * 10;
  const proteinPerKg = profile.goal === 'Emagrecer' || profile.goal === 'Ganhar massa' ? 1.8 : 1.4;
  const protein = Math.round(weight * proteinPerKg);
  const fat = Math.round((calories * 0.27) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), calories, protein, fat, carbs };
};

// 35 ml por kg, entre 1,5 L e 4 L; sem peso informado, 2 L.
export const waterGoalFor = (weightKg) => {
  const w = Number(weightKg);
  if (!Number.isFinite(w) || w < 25) return 2000;
  return Math.min(4000, Math.max(1500, Math.round((w * 35) / 50) * 50));
};
