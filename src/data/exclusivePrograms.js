// Programas de treino exclusivos por assinatura.
// Todos os exercícios usados aqui possuem ilustração em exerciseImageIds.
// O conteúdo completo só é exibido quando o plano vigente (validado no
// servidor por get_my_plan) dá acesso ao programa — ver src/lib/entitlements.js.

// group: rótulo opcional (A1/A2 = bi-set; Finalização = cardio ao final).
const ex = (name, sets, reps, rest, group = '') => ({ name, sets, reps, rest, group });

export const exclusiveWorkoutPrograms = [
  // ---------------------------------------------------------------- BÁSICO
  {
    id: 'basic-start', plan: 'Básico', name: 'Primeiros 30 dias',
    tag: 'Constância e técnica', weeks: 4, frequency: '3 dias por semana', level: 'Iniciante',
    goal: 'Criar rotina, aprender os padrões básicos e ganhar confiança na academia.',
    progression: 'Semanas 1–2: 2 séries com carga leve. Semanas 3–4: 3 séries, aumentando a carga quando completar todas as repetições com boa técnica.',
    sessions: [
      { name: 'A · Corpo inteiro', focus: 'Fundamentos de força', exercises: [
        ex('Agachamento goblet leve', 3, '10–12', '60 s'), ex('Supino máquina', 3, '10–12', '60 s'),
        ex('Puxada frontal', 3, '10–12', '60 s'), ex('Ponte de glúteos', 3, '12', '45 s'), ex('Prancha inclinada', 3, '20–30 s', '45 s') ] },
      { name: 'B · Corpo inteiro', focus: 'Cadeia posterior e costas', exercises: [
        ex('Leg press leve', 3, '12', '60 s'), ex('Remada máquina com apoio', 3, '10–12', '60 s'),
        ex('Desenvolvimento máquina', 3, '10–12', '60 s'), ex('Mesa flexora leve', 3, '12', '45 s'), ex('Dead bug', 3, '8 por lado', '45 s') ] },
      { name: 'C · Corpo inteiro', focus: 'Estabilidade e condicionamento', exercises: [
        ex('Step-up baixo', 3, '10 por perna', '60 s'), ex('Supino com halteres neutros', 3, '10–12', '60 s'),
        ex('Puxada pegada neutra', 3, '10–12', '60 s'), ex('Abdução de quadril', 3, '15', '45 s'), ex('Bicicleta leve', 1, '10 min', '—') ] },
    ],
  },
  {
    id: 'basic-burn', plan: 'Básico', name: 'Queima leve',
    tag: 'Gasto calórico sem impacto', weeks: 4, frequency: '3 dias por semana', level: 'Iniciante a intermediário',
    goal: 'Aumentar o gasto energético com circuitos de baixo impacto, protegendo as articulações.',
    progression: 'Faça 2 voltas no circuito nas semanas 1–2 e 3 voltas nas semanas 3–4. Descanse 2 min entre as voltas.',
    sessions: [
      { name: 'Circuito 1', focus: 'Pernas e cardio', exercises: [
        ex('Sentar e levantar do banco', 1, '40 s', '20 s'), ex('Marcha com braços', 1, '40 s', '20 s'),
        ex('Remada com elástico', 1, '40 s', '20 s'), ex('Step touch sem salto', 1, '40 s', '20 s'), ex('Prancha inclinada', 1, '30 s', '30 s') ] },
      { name: 'Circuito 2', focus: 'Corpo inteiro', exercises: [
        ex('Agachamento até o banco', 1, '40 s', '20 s'), ex('Flexão inclinada', 1, '30 s', '20 s'),
        ex('Polichinelo com baixo impacto', 1, '40 s', '20 s'), ex('Ponte de glúteos', 1, '40 s', '20 s'), ex('Bird dog', 1, '40 s', '30 s') ] },
      { name: 'Cardio guiado', focus: 'Resistência aeróbica', exercises: [
        ex('Caminhada com inclinação leve', 1, '15 min', '—'), ex('Bicicleta intervalada leve', 1, '6 × 1 min moderado', '1 min leve'),
        ex('Respiração e mobilidade', 1, '5 min', '—') ] },
    ],
  },

  // ------------------------------------------------------------------- PRO
  {
    id: 'pro-hypertrophy', plan: 'Pro', name: 'Hipertrofia ABCD',
    tag: 'Massa muscular estruturada', weeks: 8, frequency: '4 dias por semana', level: 'Intermediário',
    goal: 'Divisão por grupos musculares com volume progressivo para ganho de massa magra.',
    progression: 'Semanas 1–3: 3 séries. Semanas 4–6: 4 séries. Semana 7: aumente a carga 2–5%. Semana 8: semana leve (reduza o volume pela metade).',
    sessions: [
      { name: 'A · Peito e tríceps', focus: 'Empurrar horizontal', exercises: [
        ex('Supino reto com barra', 4, '8–10', '90 s'), ex('Supino inclinado com halteres', 3, '10–12', '75 s'),
        ex('Crucifixo no cabo', 3, '12–15', '60 s'), ex('Tríceps testa barra W', 3, '10–12', '60 s'), ex('Tríceps corda', 3, '12–15', '45 s') ] },
      { name: 'B · Costas e bíceps', focus: 'Puxadas e remadas', exercises: [
        ex('Puxada aberta', 4, '8–10', '90 s'), ex('Remada cavalinho apoiada', 3, '10–12', '75 s'),
        ex('Remada unilateral', 3, '10–12', '60 s'), ex('Face pull', 3, '15', '45 s'), ex('Rosca direta barra W', 3, '10–12', '60 s'), ex('Rosca martelo', 3, '12', '45 s') ] },
      { name: 'C · Pernas e glúteos', focus: 'Quadríceps, posteriores e glúteos', exercises: [
        ex('Agachamento frontal com halteres', 4, '8–10', '120 s'), ex('Leg press', 3, '10–12', '90 s'),
        ex('Terra romeno com barra', 3, '8–10', '90 s'), ex('Hip thrust', 3, '10–12', '75 s'), ex('Cadeira extensora', 3, '12–15', '60 s'), ex('Panturrilha em pé', 4, '15', '45 s') ] },
      { name: 'D · Ombros e core', focus: 'Deltoides e estabilidade', exercises: [
        ex('Desenvolvimento com halteres', 4, '8–10', '90 s'), ex('Elevação lateral no cabo', 3, '12–15', '45 s'),
        ex('Face pull com rotação externa', 3, '15', '45 s'), ex('Pallof press', 3, '10 por lado', '45 s'), ex('Prancha lateral', 3, '30–40 s', '45 s') ] },
    ],
  },
  {
    id: 'pro-cut', plan: 'Pro', name: 'Definição metabólica',
    tag: 'Força + queima de gordura', weeks: 6, frequency: '4 dias por semana', level: 'Intermediário',
    goal: 'Preservar a massa muscular durante o emagrecimento com treinos em bi-sets e finalizações cardiovasculares.',
    progression: 'Exercícios com a mesma letra formam bi-set: faça um após o outro e descanse no final. A cada 2 semanas, reduza 15 s do descanso.',
    sessions: [
      { name: 'Superior · Força', focus: 'Bi-sets de empurrar e puxar', exercises: [
        ex('Supino com halteres', 4, '10', '—', 'A1'), ex('Remada baixa', 4, '10', '75 s', 'A2'),
        ex('Desenvolvimento sentado', 3, '12', '—', 'B1'), ex('Puxada supinada', 3, '12', '60 s', 'B2'), ex('Remo intervalado', 1, '8 × 30 s forte', '30 s leve', 'Finalização') ] },
      { name: 'Inferior · Força', focus: 'Bi-sets de pernas', exercises: [
        ex('Agachamento goblet', 4, '10', '—', 'A1'), ex('Mesa flexora', 4, '12', '75 s', 'A2'),
        ex('Afundo reverso', 3, '10 por perna', '—', 'B1'), ex('Elevação pélvica', 3, '12', '60 s', 'B2'), ex('Bicicleta intervalada', 1, '8 × 30 s forte', '30 s leve', 'Finalização') ] },
      { name: 'Metabólico · Corpo inteiro', focus: 'Circuito em 3 voltas', exercises: [
        ex('Step-up com halteres', 3, '12 por perna', '15 s'), ex('Flexão inclinada', 3, '12', '15 s'),
        ex('Remada unilateral apoiada', 3, '12', '15 s'), ex('Mountain climber controlado', 3, '30 s', '15 s'), ex('Prancha com toque no ombro', 3, '30 s', '90 s') ] },
      { name: 'Cardio Zona 2', focus: 'Resistência e recuperação ativa', exercises: [
        ex('Caminhada rápida', 1, '30–40 min', '—'), ex('Mobilidade de quadril', 1, '5 min', '—') ] },
    ],
  },

  // ----------------------------------------------------------------- ULTRA
  {
    id: 'ultra-periodization', plan: 'Ultra', name: 'Periodização 5 dias',
    tag: 'Ciclos de força e volume', weeks: 12, frequency: '5 dias por semana', level: 'Avançado',
    goal: 'Ciclos com ênfases diferentes, sessões especializadas e controle de volume e recuperação.',
    progression: 'Bloco 1 (sem. 1–4): volume, 4 × 10–12. Bloco 2 (sem. 5–8): força, 5 × 5–6 nos compostos. Bloco 3 (sem. 9–11): intensidade, 4 × 6–8 com pausas. Semana 12: deload.',
    sessions: [
      { name: 'A · Peito e força', focus: 'Compostos com descanso amplo', exercises: [
        ex('Supino reto com pausa', 5, '5–6', '150 s'), ex('Supino inclinado com halteres pesado', 4, '6–8', '120 s'),
        ex('Supino fechado com barra', 3, '8', '90 s'), ex('Crucifixo no cabo alto', 3, '12–15', '60 s'), ex('Mergulho nas paralelas assistido', 3, '8–10', '90 s') ] },
      { name: 'B · Costas e espessura', focus: 'Remadas e controle escapular', exercises: [
        ex('Barra fixa pronada', 5, '5–8', '120 s'), ex('Remada Pendlay', 4, '6–8', '120 s'),
        ex('Remada T-bar', 3, '8–10', '90 s'), ex('Pullover máquina', 3, '12', '60 s'), ex('Face pull com pausa', 3, '15', '45 s') ] },
      { name: 'C · Pernas · quadríceps', focus: 'Ênfase anterior com técnica rigorosa', exercises: [
        ex('Agachamento com pausa', 5, '5–6', '180 s'), ex('Agachamento búlgaro', 4, '8 por perna', '90 s'),
        ex('Leg press unilateral', 3, '10 por perna', '90 s'), ex('Extensora unilateral com pausa', 3, '12', '60 s'), ex('Panturrilha no smith', 4, '10–12', '60 s') ] },
      { name: 'D · Ombros e braços', focus: 'Deltoides, bíceps e tríceps', exercises: [
        ex('Desenvolvimento militar em pé', 5, '5–6', '150 s'), ex('Elevação lateral no cabo unilateral', 4, '12–15', '45 s'),
        ex('Rosca direta estrita', 4, '8', '75 s'), ex('Tríceps francês unilateral', 3, '10–12', '60 s'), ex('Rosca spider', 3, '12', '45 s') ] },
      { name: 'E · Posterior e core', focus: 'Cadeia posterior e estabilidade', exercises: [
        ex('Terra romeno pesado técnico', 5, '5–6', '150 s'), ex('Hip thrust com pausa', 4, '8', '120 s'),
        ex('Flexora nórdica assistida', 3, '6–8', '90 s'), ex('Ab wheel controlado', 3, '8–10', '60 s'), ex('Elevação de pernas suspensa', 3, '10–12', '60 s') ] },
    ],
  },
  {
    id: 'ultra-athlete', plan: 'Ultra', name: 'Atleta híbrido',
    tag: 'Força + condicionamento de elite', weeks: 8, frequency: '5 dias por semana', level: 'Avançado',
    goal: 'Combina força máxima, potência e condicionamento intervalado para performance e composição corporal.',
    progression: 'Aumente 2,5 kg nos compostos a cada semana em que completar todas as séries. Nas sessões de condicionamento, adicione 1 tiro por semana até a semana 6.',
    sessions: [
      { name: 'Força · Inferior', focus: 'Potência de pernas', exercises: [
        ex('Agachamento frontal com pausa', 5, '3–5', '180 s'), ex('Terra romeno com barra', 4, '6', '120 s'),
        ex('Passada caminhando com carga', 3, '10 por perna', '90 s'), ex('Step-up rápido controlado', 3, '8 por perna', '60 s') ] },
      { name: 'Força · Superior', focus: 'Empurrar e puxar pesado', exercises: [
        ex('Supino reto com pausa técnica', 5, '3–5', '180 s'), ex('Barra fixa estrita', 5, '5', '120 s'),
        ex('Desenvolvimento militar estrito', 4, '6', '120 s'), ex('Remada unilateral pesada', 4, '8', '90 s') ] },
      { name: 'Condicionamento · HIIT', focus: 'Tiros de alta intensidade', exercises: [
        ex('Air bike em tiros', 1, '10 × 20 s máximo', '40 s leve'), ex('Remo intervalado forte', 1, '6 × 250 m', '90 s'),
        ex('Burpee completo técnico', 4, '10', '60 s'), ex('Battle rope em ondas', 4, '30 s', '30 s') ] },
      { name: 'Hipertrofia · Corpo inteiro', focus: 'Volume complementar', exercises: [
        ex('Búlgaro com halteres', 4, '10 por perna', '90 s'), ex('Supino inclinado com barra', 4, '8–10', '90 s'),
        ex('Remada cavalinho', 4, '10', '90 s'), ex('Hip thrust com barra', 3, '10', '75 s'), ex('Abdominal na roda', 3, '10', '60 s') ] },
      { name: 'Motor · Zona 2', focus: 'Base aeróbica e recuperação', exercises: [
        ex('Corrida contínua moderada', 1, '35–45 min', '—'), ex('Mobilidade dinâmica', 1, '10 min', '—') ] },
    ],
  },
];
