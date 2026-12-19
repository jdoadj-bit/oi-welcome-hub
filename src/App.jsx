import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured, setRememberSession } from './lib/supabase.js';
import { loadUserAppData, saveUserAppData } from './lib/userDataSync.js';
import { todayKey, addDaysKey, normalizeWeightEntries, sortWeightEntries, formatIsoDate } from './lib/dates.js';
import { normalizeHabitDay, updateHabitLog, computeStreak, computeBestStreak } from './lib/habits.js';
import { calculateTargets, waterGoalFor } from './lib/nutrition.js';
import { canAccessProgram, canUseFeature, planIncludes, PAYMENTS_ACTIVE } from './lib/entitlements.js';
import { exclusiveWorkoutPrograms } from './data/exclusivePrograms.js';
import PlanBadge from './components/PlanBadge.jsx';
import RestTimer from './components/RestTimer.jsx';
import Celebration from './components/Celebration.jsx';
import CountUp from './components/CountUp.jsx';
import { Users, Gem, Star, Menu, Pencil, Lock, Palette, Activity, Apple, Bike, ArrowDownRight, Settings, UserRound, ShieldCheck, FileText, LogIn, Mail, Phone, Crown, Info, ArrowRight, Bell, CalendarDays, Check, ChevronDown, CircleHelp, Clock3, Dumbbell, Flame, Footprints, Heart, Leaf, Plus, Route, Scale, Settings2, Sparkles, Target, TrendingDown, Trophy, Utensils, Trash2, Waves, X } from 'lucide-react';
// A Comunidade é carregada só quando a aba é aberta (deixa o app inicial mais leve).
const Community = lazy(() => import('./components/Community.jsx'));
const PlanPerks = lazy(() => import('./components/PlanPerks.jsx'));
import { themeAllowed } from './lib/planPerks.js';

const initialHabits = [
  { id: 1, title: 'Beber 2L de água', detail: 'Hidratação em primeiro lugar', icon: Waves, done: false, tag: '8 copos' },
  { id: 2, title: 'Movimentar o corpo', detail: 'Uma caminhada já conta!', icon: Footprints, done: false, tag: '20 min' },
  { id: 3, title: 'Comer com atenção', detail: 'Respeite sua fome e saciedade', icon: Apple, done: false, tag: 'Hoje' },
  { id: 4, title: 'Ter um momento seu', detail: 'Pausa também é progresso', icon: Heart, done: false, tag: '10 min' },
];

const workoutTypes = [
  { id: 'full', label: 'Corpo inteiro', description: 'Treino equilibrado para o corpo todo.' },
  { id: 'upper', label: 'Membros superiores', description: 'Peito, costas, ombros e braços.' },
  { id: 'lower', label: 'Pernas e glúteos', description: 'Foco em pernas, glúteos e estabilidade.' },
  { id: 'conditioning', label: 'Condicionamento', description: 'Circuito de baixo impacto e resistência.' },
];
const workoutLevels = ['Iniciante','Iniciante+','Intermediário','Intermediário+','Avançado','Avançado+','Expert'];

const workoutLevelSettings = {
  'Iniciante': {sets:2,reps:'10–12',rest:'60–90 s',note:'Aprenda os movimentos e priorize a técnica.'},
  'Iniciante+': {sets:2,reps:'12–14',rest:'60–90 s',note:'Aumente gradualmente as repetições mantendo o controle.'},
  'Intermediário': {sets:3,reps:'10–12',rest:'60–90 s',note:'Mantenha ritmo consistente e execução estável.'},
  'Intermediário+': {sets:3,reps:'8–12',rest:'75–90 s',note:'Progrida apenas se a técnica permanecer confortável.'},
  'Avançado': {sets:4,reps:'8–10',rest:'90–120 s',note:'Use cargas adequadas e preserve a amplitude segura.'},
  'Avançado+': {sets:4,reps:'6–10',rest:'90–120 s',note:'Exige experiência e recuperação adequada.'},
  'Expert': {sets:4,reps:'6–8',rest:'120 s',note:'Faixa avançada; idealmente com acompanhamento profissional.'},
};

const workoutOptions = {
  full: [
    {id:'full-a',name:'Corpo inteiro A',description:'Movimentos fundamentais para todo o corpo.',exercises:[['Agachamento goblet','60–90 s'],['Supino máquina ou halteres','60–90 s'],['Puxada frontal','60–90 s'],['Elevação pélvica','60 s'],['Prancha','45–60 s']]},
    {id:'full-b',name:'Corpo inteiro B',description:'Ênfase em estabilidade, costas e cadeia posterior.',exercises:[['Leg press','60–90 s'],['Remada baixa','60–90 s'],['Desenvolvimento sentado','60–90 s'],['Mesa flexora','60 s'],['Dead bug','45–60 s']]},
    {id:'full-c',name:'Corpo inteiro C',description:'Alternativa equilibrada com halteres e máquinas.',exercises:[['Afundo apoiado','60–90 s'],['Supino inclinado máquina','60–90 s'],['Remada unilateral','60–90 s'],['Levantamento terra romeno leve','90 s'],['Prancha lateral','45–60 s']]},
  ],
  upper: [
    {id:'upper-a',name:'Superiores A — empurrar',description:'Peito, ombros e tríceps com equilíbrio.',exercises:[['Supino máquina','60–90 s'],['Desenvolvimento máquina','60–90 s'],['Crucifixo máquina','60 s'],['Elevação lateral','45–60 s'],['Tríceps na polia','45–60 s']]},
    {id:'upper-b',name:'Superiores B — puxar',description:'Costas, parte posterior dos ombros e bíceps.',exercises:[['Puxada frontal','60–90 s'],['Remada baixa','60–90 s'],['Face pull','60 s'],['Rosca direta','45–60 s'],['Rosca martelo','45–60 s']]},
    {id:'upper-c',name:'Superiores C — combinado',description:'Combinação de empurrar e puxar.',exercises:[['Supino com halteres','60–90 s'],['Remada unilateral','60–90 s'],['Desenvolvimento sentado','60–90 s'],['Pullover na polia','60 s'],['Tríceps corda','45–60 s']]},
  ],
  lower: [
    {id:'lower-a',name:'Pernas A — quadríceps',description:'Ênfase em coxas e estabilidade.',exercises:[['Agachamento goblet','90 s'],['Leg press','90 s'],['Cadeira extensora','60 s'],['Panturrilha em pé','45–60 s'],['Ponte de glúteos','60 s']]},
    {id:'lower-b',name:'Pernas B — posterior e glúteos',description:'Ênfase na cadeia posterior.',exercises:[['Levantamento terra romeno leve','90 s'],['Mesa flexora','60–90 s'],['Elevação pélvica','90 s'],['Afundo apoiado','60–90 s'],['Abdução de quadril','60 s']]},
    {id:'lower-c',name:'Pernas C — unilateral e estabilidade',description:'Controle, equilíbrio e força funcional.',exercises:[['Step-up baixo','60–90 s'],['Agachamento no banco','60–90 s'],['Cadeira flexora','60 s'],['Extensão de quadril na polia','60 s'],['Panturrilha sentada','45–60 s']]},
  ],
  conditioning: [
    {id:'conditioning-a',name:'Condicionamento A — baixo impacto',description:'Ritmo confortável e movimentos acessíveis.',exercises:[['Bicicleta ergométrica — ritmo leve','—'],['Caminhada na esteira','—'],['Marcha estacionária','45 s'],['Step baixo','45 s'],['Mobilidade dinâmica','—']]},
    {id:'conditioning-b',name:'Condicionamento B — intervalado leve',description:'Alternância controlada de esforço e recuperação.',exercises:[['Bicicleta — intervalos moderados','1 min leve'],['Caminhada inclinada leve','—'],['Remo ergométrico leve','1 min leve'],['Polichinelo sem salto','45–60 s'],['Caminhada de recuperação','—']]},
    {id:'conditioning-c',name:'Condicionamento C — circuito funcional',description:'Coordenação, resistência e condicionamento geral.',exercises:[['Agachamento até o banco','45–60 s'],['Marcha com joelhos baixos','45 s'],['Remada com elástico','45–60 s'],['Step alternado','45 s'],['Prancha inclinada','45–60 s']]},
  ],
};


const mealCategories = ['Todas', 'Café da manhã', 'Almoço', 'Lanche', 'Jantar'];
const mealSuggestions = [
  {id:'oats',name:'Aveia com banana e iogurte natural',category:'Café da manhã',portion:'Porção de referência',ingredients:[['Aveia em flocos',30],['Banana',80],['Iogurte natural',170]],calories:290,protein:14,carbs:46,fat:7,detail:'Fibras e proteína para começar o dia.',image:'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&auto=format&fit=crop&q=85'},
  {id:'eggs',name:'Ovos mexidos com pão integral',category:'Café da manhã',portion:'Porção de referência',ingredients:[['Ovos (2 unidades, sem casca)',100],['Pão integral',50],['Tomate',50]],calories:310,protein:19,carbs:31,fat:17,detail:'Proteínas e carboidratos para energia.',image:'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=900&auto=format&fit=crop&q=85'},
  {id:'tapioca',name:'Tapioca com queijo branco',category:'Café da manhã',portion:'Porção de referência',ingredients:[['Goma de tapioca',60],['Queijo branco',50],['Fruta à escolha',100]],calories:270,protein:12,carbs:43,fat:8,detail:'Opção simples; acrescente fruta se desejar.',image:'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=900&auto=format&fit=crop&q=85'},
  {id:'chicken-rice',name:'Frango grelhado, arroz e feijão',category:'Almoço',portion:'Porção de referência',ingredients:[['Peito de frango grelhado',120],['Arroz cozido',100],['Feijão cozido',100],['Salada variada',80]],calories:520,protein:39,carbs:58,fat:10,detail:'Refeição completa com proteína e fibras.',image:'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&auto=format&fit=crop&q=85'},
  {id:'fish',name:'Peixe assado, batata e legumes',category:'Almoço',portion:'Porção de referência',ingredients:[['Peixe assado',130],['Batata cozida',150],['Legumes cozidos',120],['Azeite',5]],calories:460,protein:34,carbs:48,fat:12,detail:'Proteína, vegetais e fonte de energia.',image:'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=900&auto=format&fit=crop&q=85'},
  {id:'lentils',name:'Lentilha, arroz integral e salada',category:'Almoço',portion:'Porção de referência',ingredients:[['Lentilha cozida',130],['Arroz integral cozido',100],['Salada variada',120],['Azeite',5]],calories:430,protein:19,carbs:62,fat:11,detail:'Alternativa vegetal rica em fibras.',image:'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900&auto=format&fit=crop&q=85'},
  {id:'fruit-yogurt',name:'Iogurte natural com fruta',category:'Lanche',portion:'Porção de referência',ingredients:[['Iogurte natural',170],['Maçã ou pera',130],['Chia',5]],calories:180,protein:10,carbs:25,fat:5,detail:'Lanche prático com fibras e proteína.',image:'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=900&auto=format&fit=crop&q=85'},
  {id:'nuts',name:'Banana com pasta de amendoim',category:'Lanche',portion:'Porção de referência',ingredients:[['Banana',100],['Pasta de amendoim',15]],calories:210,protein:6,carbs:25,fat:11,detail:'Combinação energética e saciante.',image:'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=900&auto=format&fit=crop&q=85'},
  {id:'sandwich',name:'Sanduíche integral de atum',category:'Lanche',portion:'Porção de referência',ingredients:[['Pão integral',50],['Atum em água escorrido',80],['Ricota',25],['Alface e tomate',40]],calories:260,protein:24,carbs:30,fat:7,detail:'Proteína e fibras em uma opção rápida.',image:'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=900&auto=format&fit=crop&q=85'},
  {id:'omelet',name:'Omelete com legumes e salada',category:'Jantar',portion:'Porção de referência',ingredients:[['Ovos (2 unidades, sem casca)',100],['Legumes picados',120],['Salada verde',80]],calories:300,protein:21,carbs:12,fat:18,detail:'Refeição leve, com proteína e vegetais.',image:'https://images.unsplash.com/photo-1525351484163-7529414344d8?w=900&auto=format&fit=crop&q=85'},
  {id:'soup',name:'Sopa de legumes com frango',category:'Jantar',portion:'Porção de referência',ingredients:[['Frango cozido desfiado',100],['Abóbora',120],['Cenoura',60],['Chuchu',80],['Caldo/água',200]],calories:320,protein:29,carbs:32,fat:8,detail:'Opção reconfortante e rica em vegetais.',image:'https://images.unsplash.com/photo-1547592180-85f173990554?w=900&auto=format&fit=crop&q=85'},
  {id:'chickpea',name:'Bowl de grão-de-bico e quinoa',category:'Jantar',portion:'Porção de referência',ingredients:[['Grão-de-bico cozido',100],['Quinoa cozida',100],['Pepino e tomate',100],['Azeite',5]],calories:390,protein:16,carbs:48,fat:10,detail:'Proteínas vegetais e fibras.',image:'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=900&auto=format&fit=crop&q=85'},
];

const planProgramNames = plan => exclusiveWorkoutPrograms.filter(program=>planIncludes(plan,program.plan)).map(program=>program.name);
const subscriptionPlans = [
  {id:'free',name:'Gratuito',monthlyPrice:'R$ 0',semiannualPrice:'R$ 0',annualPrice:'R$ 0',tag:'Para começar',description:'O essencial para criar constância sem pagar.',features:['Hábitos diários e acompanhamento básico','Biblioteca de treinos por nível','Sugestões de refeições e diário de calorias','Registro de peso no dispositivo','Acesso às funções essenciais'],highlight:false},
  {id:'basic',name:'Básico',monthlyPrice:'R$ 19,90',semiannualPrice:'R$ 109,90',semiannualEquivalent:'R$ 18,32/mês',annualPrice:'R$ 199,90',annualEquivalent:'R$ 16,66/mês',tag:'Mais econômico',description:'Mais organização para manter sua rotina em movimento.',features:['Tudo do Gratuito','Calendário de consistência (35 dias)','Medidas corporais com evolução','Diário de cargas com sugestão da próxima série','2 programas de treino exclusivos','Agenda semanal e histórico de treinos'],highlight:true},
  {id:'pro',name:'Pro',monthlyPrice:'R$ 39,90',semiannualPrice:'R$ 219,90',semiannualEquivalent:'R$ 36,65/mês',annualPrice:'R$ 399,90',annualEquivalent:'R$ 33,33/mês',tag:'Mais completo',description:'Mais personalização e ferramentas para acompanhar sua evolução.',features:['Tudo do Básico','Relatório semanal comparativo','Lista de compras automática','Tema exclusivo Neon','2 programas exclusivos de hipertrofia e definição','Planejador de refeições e metas de macros'],highlight:false},
  {id:'ultra',name:'Ultra',monthlyPrice:'R$ 59,90',semiannualPrice:'R$ 329,90',semiannualEquivalent:'R$ 54,98/mês',annualPrice:'R$ 599,90',annualEquivalent:'R$ 49,99/mês',tag:'Experiência avançada',description:'Ferramentas avançadas para acompanhar cada detalhe.',features:['Tudo do Pro','Plano do dia inteligente','Desafios de 30 dias com medalhas','Relatório de 30 dias para nutricionista/personal','Tema exclusivo Ouro','2 programas avançados (periodização e atleta híbrido)'],highlight:false},
];

// Chaves do navegador que guardam dados pessoais. São apagadas ao sair da
// conta, ao excluir a conta ou quando o visitante limpa os dados do aparelho.
// Preferências (tema, "manter conectado", contas recentes) são mantidas.
const personalDataKeys = ['murcheifit-habits','murcheifit-weight-entries','murcheifit-workout-schedule','murcheifit-workout-history','murcheifit-nutrition-profile','murcheifit-meal-plan','murcheifit-food-log','murcheifit-water-log','murcheifit-step-goal','murcheifit-step-entries','murcheifit-activity-log','murcheifit-activity-weight','murcheifit-data-owner','murcheifit-account','murcheifit-habit-log','murcheifit-local-updated-at','murcheifit-body-measurements','murcheifit-load-log','murcheifit-challenges'];
const guestProfile = {name:'Visitante',email:'',phone:'',plan:'Gratuito'};

const workoutProgramPools = {
  "full": {
    "Iniciante": [
      "Agachamento no banco",
      "Supino máquina",
      "Puxada frontal",
      "Ponte de glúteos",
      "Bird dog",
      "Leg press leve",
      "Remada máquina com apoio",
      "Flexão na parede",
      "Abdução de quadril",
      "Dead bug",
      "Caminhada inclinada leve",
      "Rosca com halteres",
      "Tríceps na polia",
      "Panturrilha sentada",
      "Marcha estacionária"
    ],
    "Iniciante+": [
      "Agachamento goblet leve",
      "Supino com halteres neutros",
      "Remada baixa",
      "Elevação pélvica",
      "Prancha inclinada",
      "Step-up baixo",
      "Puxada pegada neutra",
      "Desenvolvimento máquina",
      "Mesa flexora",
      "Pallof press",
      "Cadeira extensora",
      "Rosca martelo",
      "Tríceps corda",
      "Panturrilha em pé",
      "Bicicleta ergométrica"
    ],
    "Intermediário": [
      "Agachamento goblet",
      "Supino inclinado com halteres",
      "Remada unilateral",
      "Terra romeno com halteres",
      "Prancha",
      "Afundo reverso",
      "Puxada aberta",
      "Desenvolvimento sentado",
      "Mesa flexora",
      "Prancha lateral",
      "Leg press",
      "Crucifixo máquina",
      "Face pull",
      "Panturrilha no leg press",
      "Dead bug com extensão"
    ],
    "Intermediário+": [
      "Agachamento frontal com halteres",
      "Supino reto com barra",
      "Remada cavalinho apoiada",
      "Terra romeno com barra",
      "Prancha com toque no ombro",
      "Afundo caminhando",
      "Puxada supinada",
      "Desenvolvimento Arnold leve",
      "Hip thrust",
      "Abdominal na polia",
      "Step-up com halteres",
      "Crucifixo inclinado",
      "Remada baixa pegada aberta",
      "Panturrilha unilateral",
      "Mountain climber controlado"
    ],
    "Avançado": [
      "Agachamento frontal",
      "Supino reto com barra",
      "Remada curvada",
      "Terra romeno com barra",
      "Prancha com carga leve",
      "Agachamento búlgaro",
      "Barra fixa assistida",
      "Desenvolvimento com halteres",
      "Hip thrust com barra",
      "Abdominal roda parcial",
      "Passada com halteres",
      "Supino inclinado com barra",
      "Remada cavalinho",
      "Panturrilha unilateral em pé",
      "Elevação de pernas"
    ],
    "Avançado+": [
      "Agachamento com pausa",
      "Supino com halteres em banco baixo",
      "Remada curvada pronada",
      "Terra romeno unilateral",
      "Prancha com arrasto",
      "Búlgaro com halteres",
      "Barra fixa pronada",
      "Desenvolvimento em pé",
      "Hip thrust com pausa",
      "Abdominal na roda",
      "Passada reversa deficit",
      "Supino fechado",
      "Remada serrote pesada",
      "Panturrilha no smith",
      "Elevação de joelhos suspensa"
    ],
    "Expert": [
      "Agachamento frontal com pausa",
      "Supino reto com pausa técnica",
      "Remada Pendlay",
      "Terra romeno unilateral com halter",
      "Prancha com alcance alternado",
      "Agachamento búlgaro com pausa",
      "Barra fixa estrita",
      "Desenvolvimento militar em pé",
      "Hip thrust unilateral",
      "Ab wheel controlado",
      "Passada caminhando com carga",
      "Supino inclinado com halteres pesado",
      "Remada T-bar",
      "Panturrilha em pé com carga",
      "Elevação de pernas suspensa"
    ]
  },
  "upper": {
    "Iniciante": [
      "Supino máquina",
      "Puxada frontal neutra",
      "Desenvolvimento máquina",
      "Rosca alternada sentada",
      "Tríceps na polia",
      "Remada máquina com apoio",
      "Flexão na parede",
      "Crucifixo máquina leve",
      "Rosca martelo leve",
      "Tríceps corda",
      "Face pull leve",
      "Elevação lateral leve",
      "Pullover máquina",
      "Rosca concentrada",
      "Flexão inclinada"
    ],
    "Iniciante+": [
      "Supino com halteres neutros",
      "Remada baixa",
      "Desenvolvimento sentado",
      "Rosca martelo",
      "Tríceps corda",
      "Puxada supinada",
      "Supino inclinado máquina",
      "Elevação lateral",
      "Rosca alternada em pé",
      "Tríceps unilateral polia",
      "Face pull",
      "Crucifixo máquina",
      "Remada unilateral apoiada",
      "Rosca Scott máquina",
      "Flexão inclinada"
    ],
    "Intermediário": [
      "Supino reto com halteres",
      "Remada unilateral",
      "Desenvolvimento com halteres",
      "Rosca direta",
      "Tríceps testa com halteres",
      "Puxada aberta",
      "Supino inclinado com halteres",
      "Face pull",
      "Rosca martelo cruzada",
      "Tríceps francês",
      "Crucifixo inclinado",
      "Remada baixa aberta",
      "Elevação lateral sentada",
      "Rosca Scott",
      "Mergulho assistido"
    ],
    "Intermediário+": [
      "Supino reto com barra",
      "Remada cavalinho apoiada",
      "Desenvolvimento Arnold",
      "Rosca direta barra W",
      "Tríceps testa barra W",
      "Barra fixa assistida",
      "Supino inclinado com barra",
      "Remada curvada leve",
      "Rosca inclinada",
      "Tríceps na polia acima da cabeça",
      "Crucifixo no cabo",
      "Puxada supinada",
      "Elevação lateral no cabo",
      "Rosca spider",
      "Mergulho no banco controlado"
    ],
    "Avançado": [
      "Supino reto com barra",
      "Barra fixa pronada",
      "Desenvolvimento militar",
      "Remada curvada",
      "Tríceps paralelas assistido",
      "Supino inclinado com halteres",
      "Remada T-bar",
      "Elevação lateral no cabo",
      "Rosca direta barra",
      "Tríceps testa",
      "Crucifixo no cabo alto",
      "Puxada unilateral",
      "Rosca inclinada",
      "Mergulho nas paralelas assistido",
      "Face pull pesado controlado"
    ],
    "Avançado+": [
      "Supino com pausa",
      "Barra fixa com carga assistida",
      "Desenvolvimento em pé",
      "Remada Pendlay",
      "Supino fechado",
      "Supino inclinado com barra",
      "Remada cavalinho",
      "Elevação lateral parcial controlada",
      "Rosca Scott barra W",
      "Tríceps francês unilateral",
      "Crucifixo no cabo baixo",
      "Barra fixa pegada neutra",
      "Rosca martelo na corda",
      "Mergulho nas paralelas",
      "Face pull com pausa"
    ],
    "Expert": [
      "Supino reto com pausa técnica",
      "Barra fixa estrita",
      "Desenvolvimento militar estrito",
      "Remada Pendlay",
      "Supino fechado com barra",
      "Supino inclinado com halteres",
      "Remada unilateral pesada",
      "Elevação lateral no cabo unilateral",
      "Rosca direta estrita",
      "Tríceps testa com barra W",
      "Crucifixo no cabo unilateral",
      "Barra fixa supinada estrita",
      "Rosca spider",
      "Mergulho nas paralelas controlado",
      "Face pull com rotação externa"
    ]
  },
  "lower": {
    "Iniciante": [
      "Sentar e levantar do banco",
      "Leg press leve",
      "Cadeira extensora leve",
      "Mesa flexora leve",
      "Ponte de glúteos",
      "Panturrilha sentada",
      "Abdução de quadril máquina",
      "Step baixo com apoio",
      "Agachamento na parede",
      "Flexão de joelho em pé",
      "Extensão de quadril no solo",
      "Caminhada lateral com miniband",
      "Panturrilha em pé apoiada",
      "Marcha estacionária",
      "Mobilidade de quadril"
    ],
    "Iniciante+": [
      "Agachamento goblet leve",
      "Leg press",
      "Cadeira extensora",
      "Mesa flexora",
      "Elevação pélvica",
      "Panturrilha em pé",
      "Abdução de quadril",
      "Step-up baixo",
      "Afundo estático apoiado",
      "Terra romeno com halteres leves",
      "Ponte unilateral assistida",
      "Flexora sentada",
      "Extensão de quadril na polia",
      "Panturrilha sentada",
      "Caminhada lateral com miniband"
    ],
    "Intermediário": [
      "Agachamento goblet",
      "Afundo reverso",
      "Terra romeno com halteres",
      "Hip thrust",
      "Mesa flexora",
      "Panturrilha no leg press",
      "Leg press pés médios",
      "Step-up com halteres leves",
      "Cadeira extensora unilateral",
      "Abdução no cabo",
      "Agachamento sumô com halter",
      "Flexora sentada",
      "Extensão de quadril na polia",
      "Panturrilha unilateral",
      "Caminhada lateral com miniband"
    ],
    "Intermediário+": [
      "Agachamento frontal com halteres",
      "Búlgaro com apoio",
      "Terra romeno com barra leve",
      "Hip thrust com barra",
      "Flexora deitada",
      "Panturrilha em pé",
      "Leg press unilateral leve",
      "Passada caminhando",
      "Cadeira extensora unilateral",
      "Abdução máquina com pausa",
      "Agachamento sumô com barra",
      "Flexora sentada unilateral",
      "Coice na polia",
      "Panturrilha sentada com carga",
      "Step-down controlado"
    ],
    "Avançado": [
      "Agachamento frontal",
      "Agachamento búlgaro",
      "Terra romeno com barra",
      "Hip thrust com barra",
      "Flexora deitada",
      "Panturrilha unilateral em pé",
      "Leg press profundo confortável",
      "Passada com halteres",
      "Cadeira extensora unilateral",
      "Abdução no cabo",
      "Agachamento sumô com barra",
      "Flexora sentada",
      "Extensão de quadril na polia",
      "Panturrilha no smith",
      "Step-up alto controlado"
    ],
    "Avançado+": [
      "Agachamento com pausa",
      "Búlgaro com halteres",
      "Terra romeno pesado técnico",
      "Hip thrust com pausa",
      "Flexora unilateral",
      "Panturrilha em pé com carga",
      "Leg press unilateral",
      "Passada reversa deficit",
      "Extensora unilateral com pausa",
      "Abdução máquina com isometria",
      "Agachamento frontal",
      "Flexora nórdica assistida",
      "Coice na polia com pausa",
      "Panturrilha sentada pesada",
      "Step-down unilateral"
    ],
    "Expert": [
      "Agachamento frontal com pausa",
      "Búlgaro com pausa",
      "Terra romeno unilateral",
      "Hip thrust unilateral",
      "Nórdico assistido",
      "Panturrilha unilateral com carga",
      "Agachamento unilateral no banco",
      "Passada caminhando com carga",
      "Extensora unilateral controlada",
      "Abdução no cabo unilateral",
      "Agachamento sumô com pausa",
      "Flexora nórdica assistida",
      "Extensão de quadril unilateral",
      "Panturrilha no smith unilateral",
      "Step-up com carga controlada"
    ]
  },
  "conditioning": {
    "Iniciante": [
      "Caminhada confortável",
      "Bicicleta leve",
      "Marcha estacionária",
      "Step baixo alternado",
      "Remo ergométrico leve",
      "Caminhada lateral",
      "Mobilidade dinâmica",
      "Bicicleta reclinada",
      "Marcha com braços",
      "Step touch sem salto",
      "Caminhada em percurso plano",
      "Boxe sombra leve",
      "Dança de baixo impacto",
      "Subida baixa alternada",
      "Respiração e mobilidade"
    ],
    "Iniciante+": [
      "Caminhada com inclinação leve",
      "Bicicleta intervalada leve",
      "Remo leve intervalado",
      "Step alternado",
      "Marcha com joelhos baixos",
      "Caminhada lateral rápida",
      "Polichinelo sem salto",
      "Bicicleta reclinada intervalada",
      "Boxe sombra",
      "Step touch acelerado",
      "Caminhada em ritmo vivo",
      "Circuito de mobilidade ativa",
      "Subida baixa contínua",
      "Dança moderada",
      "Remo técnico"
    ],
    "Intermediário": [
      "Bicicleta intervalada moderada",
      "Esteira inclinada",
      "Remo ergométrico intervalado",
      "Step-up contínuo",
      "Polichinelo sem salto rápido",
      "Caminhada rápida",
      "Boxe sombra moderado",
      "Bicicleta em cadência",
      "Circuito de corda imaginária",
      "Subida em step",
      "Corrida leve intervalada",
      "Skater sem salto",
      "Mountain climber lento",
      "Battle rope leve",
      "Circuito funcional sem salto"
    ],
    "Intermediário+": [
      "Corrida intervalada leve",
      "Bicicleta intervalada",
      "Remo em tiros moderados",
      "Step-up com ritmo",
      "Polichinelo com baixo impacto",
      "Caminhada inclinada rápida",
      "Boxe sombra com deslocamento",
      "Corda naval intervalada leve",
      "Skater lateral",
      "Mountain climber controlado",
      "Corrida contínua moderada",
      "Circuito de agilidade",
      "Subida de escada controlada",
      "Burpee sem salto",
      "Ski erg leve"
    ],
    "Avançado": [
      "Corrida intervalada",
      "Bicicleta em tiros",
      "Remo intervalado",
      "Escada ergométrica",
      "Battle rope intervalada",
      "Skater com salto baixo",
      "Mountain climber",
      "Burpee sem flexão",
      "Corrida tempo",
      "Step-up com carga leve",
      "Boxe sombra intenso",
      "Ski erg intervalado",
      "Corda naval alternada",
      "Circuito de agilidade",
      "Corrida em subida leve"
    ],
    "Avançado+": [
      "Corrida intervalada progressiva",
      "Air bike em tiros",
      "Remo intervalado forte",
      "Escada em blocos",
      "Battle rope alternada",
      "Skater com salto",
      "Mountain climber rápido",
      "Burpee com passo atrás",
      "Corrida tempo progressiva",
      "Step-up rápido controlado",
      "Boxe sombra com combinações",
      "Ski erg forte",
      "Corda naval em ondas",
      "Shuttle run controlado",
      "Corrida em subida"
    ],
    "Expert": [
      "Corrida intervalada estruturada",
      "Air bike intervalada",
      "Remo intervalado estruturado",
      "Escada intervalada",
      "Battle rope em ondas",
      "Skater lateral com salto",
      "Mountain climber cruzado",
      "Burpee completo técnico",
      "Corrida tempo sustentada",
      "Step-up com carga moderada",
      "Boxe sombra avançado",
      "Ski erg intervalado forte",
      "Corda naval dupla",
      "Shuttle run progressivo",
      "Corrida em subida intervalada"
    ]
  }
};
const workoutExtraExercises = {
  full: [
    ['Supino inclinado com halteres','Remada baixa com pausa','Abdominal reverso','Panturrilha em pé unilateral'],
    ['Agachamento sumô com halter','Puxada supinada','Elevação lateral no cabo','Prancha lateral com alcance'],
    ['Afundo reverso com halteres','Supino fechado com barra','Remada unilateral apoiada','Abdominal bicicleta controlado']
  ],
  upper: [
    ['Supino declinado com halteres','Remada articulada','Crucifixo no cabo','Rosca inclinada'],
    ['Puxada unilateral na polia','Desenvolvimento Arnold','Tríceps francês unilateral','Rosca Scott'],
    ['Supino com pegada fechada','Remada cavalinho apoiada','Elevação lateral inclinada','Tríceps corda acima da cabeça']
  ],
  lower: [
    ['Agachamento sumô','Cadeira extensora unilateral','Flexora sentada unilateral','Panturrilha no leg press'],
    ['Afundo reverso com halteres','Terra romeno unilateral','Abdução no cabo','Panturrilha sentada unilateral'],
    ['Agachamento frontal com halteres','Passada lateral com halter','Flexora nórdica assistida','Hip thrust unilateral']
  ],
  conditioning: [
    ['Caminhada inclinada progressiva','Step-up alternado','Boxe sombra leve','Bicicleta em cadência'],
    ['Remo ergométrico intervalado','Step touch acelerado','Skater sem salto','Marcha com joelhos altos'],
    ['Corrida intervalada leve','Mountain climber controlado','Corda naval em ondas','Burpee sem salto']
  ]
};
const workoutProgramFor = (category, level, optionId) => {
  const pool = workoutProgramPools[category]?.[level] || workoutProgramPools[category]?.['Iniciante'] || [];
  const split = optionId.endsWith('-a') ? 0 : optionId.endsWith('-b') ? 1 : 2;
  const base = pool.slice(split * 5, split * 5 + 5);
  const intermediate = level === 'Intermediário' || level === 'Intermediário+';
  const advanced = ['Avançado','Avançado+','Expert'].includes(level);
  const extraCount = intermediate ? 2 : advanced ? 4 : 0;
  const extras = (workoutExtraExercises[category]?.[split] || []).slice(0, extraCount);
  return [...base, ...extras].map(name => [name, category === 'conditioning' ? '45–60 s' : '60–120 s']);
};


const movementType = name => {
  const n=name.toLowerCase();
  if(/prancha|dead bug/.test(n)) return 'core';
  if(/ponte|elevação pélvica|abdução/.test(n)) return 'bridge';
  if(/terra romeno|levantamento terra/.test(n)) return 'hinge';
  if(/agachamento|leg press|afundo|step-up|step baixo|extensora|flexora/.test(n)) return 'legs';
  if(/panturrilha/.test(n)) return 'calf';
  if(/rosca|tríceps|desenvolvimento|elevação lateral|supino|crucifixo/.test(n)) return 'push';
  if(/remada|puxada|face pull|pullover/.test(n)) return 'pull';
  if(/bicicleta|caminhada|esteira|remo|marcha|polichinelo|mobilidade/.test(n)) return 'cardio';
  return 'functional';
};
const exerciseImageIds = {
  'Puxada frontal neutra':'close-grip-lat-pulldown',
  'Puxada unilateral na polia':'lat-pulldown',
  'Pullover máquina':'machine-pullover',
  'Elevação de pernas suspensa':'hanging-leg-raise',
  'Supino com halteres em banco baixo':'dumbbell-chest-press',
  'Prancha com carga leve':'plank',
  'Leg press':'leg-press',
  'Supino com halteres':'dumbbell-chest-press',
  'Cadeira flexora':'seated-leg-curl',
  'Bicicleta ergométrica — ritmo leve':'stationary-bike',
  'Caminhada na esteira':'treadmill-incline-walk',
  'Step baixo':'step-ups',
  'Bicicleta — intervalos moderados':'stationary-bike',
  'Agachamento até o banco':'box-squat',
  'Remada com elástico':'band-row',
  'Supino reto':'bench-press',
  'Barra assistida ou puxada':'assisted-pull-up',
  'Bicicleta ergométrica':'stationary-bike',
  'Remo leve':'rowing-machine',
  'Remo ergométrico':'rowing-machine',
  'Esteira':'treadmill-run',
  'Circuito de step':'step-ups',
  "Agachamento no banco": "box-squat",
  "Agachamento goblet leve": "goblet-squat",
  "Agachamento goblet": "goblet-squat",
  "Agachamento livre": "squat",
  "Agachamento frontal": "front-squat",
  "Agachamento frontal com halteres": "front-squat",
  "Agachamento frontal com pausa": "front-squat",
  "Agachamento com pausa": "squat",
  "Agachamento sumô com halter": "sumo-squat",
  "Agachamento sumô com barra": "sumo-squat",
  "Agachamento sumô com pausa": "sumo-squat",
  "Agachamento unilateral no banco": "pistol-squat",
  "Sentar e levantar do banco": "box-squat",
  "Supino com halteres neutros": "dumbbell-chest-press",
  "Supino reto com barra": "bench-press",
  "Supino reto com pausa": "bench-press",
  "Supino reto com pausa técnica": "bench-press",
  "Supino inclinado com halteres": "incline-dumbbell-press",
  "Supino inclinado com barra": "incline-bench-press",
  "Supino inclinado com halteres pesado": "incline-dumbbell-press",
  "Supino fechado": "close-grip-bench-press",
  "Supino fechado com barra": "close-grip-bench-press",
  "Supino com pegada fechada": "close-grip-bench-press",
  "Supino máquina": "chest-press-machine",
  "Supino inclinado máquina": "smith-machine-incline-press",
  "Supino máquina ou halteres": "chest-press-machine",
  "Supino com pausa técnica": "bench-press",
  "Flexão na parede": "wall-push-up",
  "Flexão inclinada": "incline-push-up",
  "Remada máquina com apoio": "machine-row",
  "Remada baixa": "seated-cable-row",
  "Remada unilateral": "dumbbell-row",
  "Remada unilateral apoiada": "chest-supported-dumbbell-row",
  "Remada curvada": "bent-over-row",
  "Remada curvada pronada": "bent-over-row",
  "Remada cavalinho apoiada": "chest-supported-t-bar-row",
  "Remada cavalinho": "t-bar-row",
  "Remada T-bar": "t-bar-row",
  "Remada Pendlay": "pendlay-row",
  "Remada serrote pesada": "dumbbell-row",
  "Remada baixa pegada aberta": "seated-cable-row",
  "Remada curvada leve": "bent-over-row",
  "Remada unilateral pesada": "dumbbell-row",
  "Puxada frontal": "lat-pulldown",
  "Puxada aberta": "lat-pulldown",
  "Puxada pegada neutra": "lat-pulldown",
  "Puxada supinada": "reverse-grip-lat-pulldown",
  "Barra fixa assistida": "assisted-pull-up",
  "Barra fixa pronada": "pull-up",
  "Barra fixa estrita": "pull-up",
  "Barra fixa pegada neutra": "neutral-grip-pull-up",
  "Barra fixa supinada estrita": "chin-up",
  "Desenvolvimento sentado": "overhead-press",
  "Desenvolvimento máquina": "shoulder-press-machine",
  "Desenvolvimento com halteres": "dumbbell-shoulder-press",
  "Desenvolvimento Arnold": "arnold-press",
  "Desenvolvimento Arnold leve": "arnold-press",
  "Desenvolvimento em pé": "overhead-press",
  "Desenvolvimento militar em pé": "overhead-press",
  "Desenvolvimento militar": "overhead-press",
  "Desenvolvimento militar estrito": "overhead-press",
  "Rosca com halteres": "biceps-curl",
  "Rosca alternada sentada": "seated-dumbbell-curl",
  "Rosca alternada em pé": "alternating-dumbbell-curl",
  "Rosca direta": "barbell-curl",
  "Rosca direta barra": "barbell-curl",
  "Rosca direta barra W": "ez-bar-curl",
  "Rosca direta estrita": "barbell-curl",
  "Rosca martelo": "hammer-curls",
  "Rosca martelo leve": "hammer-curls",
  "Rosca martelo cruzada": "cross-body-hammer-curl",
  "Rosca Scott": "preacher-curl",
  "Rosca Scott máquina": "machine-preacher-curl",
  "Rosca Scott barra W": "ez-bar-curl",
  "Rosca concentrada": "concentration-curl",
  "Rosca inclinada": "incline-dumbbell-curl",
  "Rosca spider": "spider-curl",
  "Tríceps na polia": "tricep-pushdowns",
  "Tríceps corda": "tricep-pushdowns",
  "Tríceps unilateral polia": "tricep-pushdowns",
  "Tríceps testa": "skull-crushers",
  "Tríceps testa barra W": "skull-crushers",
  "Tríceps francês": "overhead-triceps-extension",
  "Tríceps francês unilateral": "overhead-triceps-extension",
  "Tríceps na polia acima da cabeça": "cable-overhead-triceps-extension",
  "Tríceps paralelas assistido": "assisted-dip-machine",
  "Mergulho assistido": "assisted-dip-machine",
  "Mergulho nas paralelas": "dips",
  "Mergulho nas paralelas assistido": "assisted-dip-machine",
  "Mergulho nas paralelas controlado": "dips",
  "Mergulho no banco controlado": "bench-dip",
  "Elevação lateral": "lateral-raises",
  "Elevação lateral leve": "lateral-raises",
  "Elevação lateral sentada": "lateral-raises",
  "Elevação lateral no cabo": "cable-lateral-raise",
  "Elevação lateral no cabo unilateral": "cable-lateral-raise",
  "Face pull": "face-pulls",
  "Face pull com rotação externa": "face-pulls",
  "Face pull leve": "face-pulls",
  "Face pull pesado controlado": "face-pulls",
  "Face pull com pausa": "face-pulls",
  "Crucifixo máquina": "pec-deck",
  "Crucifixo inclinado": "incline-dumbbell-fly",
  "Crucifixo no cabo": "cable-crossover",
  "Crucifixo no cabo alto": "cable-fly-high-to-low",
  "Crucifixo no cabo baixo": "cable-fly-low-to-high",
  "Crucifixo no cabo unilateral": "cable-crossover",
  "Pullover na polia": "straight-arm-pulldown",
  "Leg press leve": "leg-press",
  "Leg press pés médios": "leg-press",
  "Leg press profundo confortável": "leg-press",
  "Leg press unilateral leve": "single-leg-leg-press",
  "Leg press unilateral": "single-leg-leg-press",
  "Cadeira extensora": "leg-extension",
  "Cadeira extensora leve": "leg-extension",
  "Cadeira extensora unilateral": "leg-extension",
  "Extensora unilateral com pausa": "leg-extension",
  "Extensora unilateral controlada": "leg-extension",
  "Mesa flexora": "seated-leg-curl",
  "Mesa flexora leve": "seated-leg-curl",
  "Flexora deitada": "leg-curl",
  "Flexora sentada": "seated-leg-curl",
  "Flexora sentada unilateral": "seated-leg-curl",
  "Flexora unilateral": "leg-curl",
  "Flexora nórdica assistida": "nordic-hamstring-curl",
  "Nórdico assistido": "nordic-hamstring-curl",
  "Elevação pélvica": "hip-thrusts",
  "Elevação pélvica com barra": "hip-thrusts",
  "Hip thrust": "hip-thrusts",
  "Hip thrust com barra": "hip-thrusts",
  "Hip thrust com pausa": "hip-thrusts",
  "Hip thrust unilateral": "single-leg-glute-bridge",
  "Ponte de glúteos": "glute-bridge",
  "Ponte unilateral assistida": "single-leg-glute-bridge",
  "Terra romeno com halteres": "dumbbell-romanian-deadlift",
  "Terra romeno com halteres leves": "dumbbell-romanian-deadlift",
  "Terra romeno com barra": "romanian-deadlift",
  "Terra romeno com barra leve": "romanian-deadlift",
  "Terra romeno pesado técnico": "romanian-deadlift",
  "Terra romeno unilateral": "single-leg-romanian-deadlift",
  "Levantamento terra romeno": "romanian-deadlift",
  "Levantamento terra romeno leve": "romanian-deadlift",
  "Terra romeno unilateral com halter": "single-leg-romanian-deadlift",
  "Afundo apoiado": "reverse-lunge",
  "Afundo estático apoiado": "barbell-split-squat",
  "Afundo reverso": "reverse-lunge",
  "Afundo com halteres": "dumbbell-lunge",
  "Afundo caminhando": "dumbbell-lunge",
  "Passada com halteres": "dumbbell-lunge",
  "Passada reversa deficit": "dumbbell-reverse-lunge",
  "Passada caminhando com carga": "dumbbell-lunge",
  "Passada caminhando": "dumbbell-lunge",
  "Búlgaro com apoio": "bulgarian-split-squat",
  "Búlgaro com halteres": "bulgarian-split-squat",
  "Búlgaro com pausa": "bulgarian-split-squat",
  "Agachamento búlgaro": "bulgarian-split-squat",
  "Agachamento búlgaro com pausa": "bulgarian-split-squat",
  "Step-up baixo": "step-ups",
  "Step-up com halteres leves": "dumbbell-step-up",
  "Step-up com halteres": "dumbbell-step-up",
  "Step-up alto controlado": "dumbbell-step-up",
  "Step-up rápido controlado": "step-ups",
  "Step-up com carga moderada": "dumbbell-step-up",
  "Step-down controlado": "step-down",
  "Step-down unilateral": "step-down",
  "Panturrilha em pé": "standing-calf-raise-machine",
  "Panturrilha sentada": "seated-calf-raise",
  "Panturrilha no leg press": "leg-press-calf-raise",
  "Panturrilha unilateral": "single-leg-calf-raise",
  "Panturrilha unilateral em pé": "single-leg-calf-raise",
  "Panturrilha em pé com carga": "standing-calf-raise-machine",
  "Panturrilha no smith": "smith-machine-calf-raise",
  "Panturrilha sentada com carga": "seated-calf-raise",
  "Panturrilha sentada pesada": "seated-calf-raise",
  "Panturrilha no smith unilateral": "single-leg-calf-raise",
  "Abdução de quadril": "hip-abduction-machine",
  "Abdução máquina com pausa": "hip-abduction-machine",
  "Abdução máquina com isometria": "hip-abduction-machine",
  "Abdução no cabo": "standing-cable-hip-abduction",
  "Abdução no cabo unilateral": "standing-cable-hip-abduction",
  "Extensão de quadril na polia": "cable-kickback",
  "Coice na polia": "cable-kickback",
  "Coice na polia com pausa": "cable-kickback",
  "Extensão de quadril unilateral": "single-leg-glute-bridge",
  "Caminhada lateral com miniband": "band-lateral-walk",
  "Prancha": "plank",
  "Prancha inclinada": "knee-plank",
  "Prancha lateral": "side-plank",
  "Prancha com toque no ombro": "plank-shoulder-tap",
  "Prancha com arrasto": "plank-shoulder-tap",
  "Prancha com alcance alternado": "plank-shoulder-tap",
  "Prancha apoiada": "knee-plank",
  "Dead bug": "dead-bug",
  "Bird dog": "bird-dog",
  "Pallof press": "pallof-press",
  "Abdominal na polia": "cable-crunch",
  "Abdominal roda parcial": "ab-wheel-rollout",
  "Abdominal na roda": "ab-wheel-rollout",
  "Ab wheel controlado": "ab-wheel-rollout",
  "Elevação de pernas": "leg-raises",
  "Elevação de joelhos suspensa": "hanging-knee-raise",
  "Elevação de joelhos": "hanging-knee-raise",
  "Caminhada confortável": "treadmill-incline-walk",
  "Caminhada inclinada leve": "treadmill-incline-walk",
  "Caminhada com inclinação leve": "treadmill-incline-walk",
  "Caminhada rápida": "treadmill-incline-walk",
  "Caminhada em ritmo vivo": "treadmill-incline-walk",
  "Caminhada em percurso plano": "treadmill-incline-walk",
  "Caminhada de recuperação": "treadmill-incline-walk",
  "Caminhada lateral": "band-lateral-walk",
  "Caminhada lateral rápida": "band-lateral-walk",
  "Bicicleta leve": "stationary-bike",
  "Bicicleta intervalada leve": "stationary-bike",
  "Bicicleta reclinada": "stationary-bike",
  "Bicicleta reclinada intervalada": "stationary-bike",
  "Bicicleta em cadência": "stationary-bike",
  "Bicicleta intervalada moderada": "stationary-bike",
  "Bicicleta intervalada": "stationary-bike",
  "Bicicleta em tiros": "stationary-bike",
  "Air bike em tiros": "air-bike",
  "Air bike intervalada": "air-bike",
  "Remo leve intervalado": "rowing-machine",
  "Remo ergométrico leve": "rowing-machine",
  "Remo ergométrico intervalado": "rowing-machine",
  "Remo em tiros moderados": "rowing-machine",
  "Remo intervalado": "rowing-machine",
  "Remo intervalado forte": "rowing-machine",
  "Remo intervalado estruturado": "rowing-machine",
  "Remo técnico": "rowing-machine",
  "Esteira inclinada": "treadmill-incline-walk",
  "Corrida leve intervalada": "treadmill-run",
  "Corrida intervalada": "treadmill-run",
  "Corrida intervalada progressiva": "treadmill-run",
  "Corrida intervalada estruturada": "treadmill-run",
  "Corrida contínua moderada": "treadmill-run",
  "Corrida tempo": "treadmill-run",
  "Corrida tempo progressiva": "treadmill-run",
  "Corrida tempo sustentada": "treadmill-run",
  "Corrida em subida leve": "treadmill-incline-walk",
  "Corrida em subida": "treadmill-incline-walk",
  "Corrida em subida intervalada": "treadmill-incline-walk",
  "Marcha estacionária": "marching-in-place",
  "Marcha com braços": "marching-in-place",
  "Marcha com joelhos baixos": "marching-in-place",
  "Polichinelo sem salto": "step-jack",
  "Polichinelo sem salto rápido": "step-jack",
  "Polichinelo com baixo impacto": "step-jack",
  "Step alternado": "step-ups",
  "Step touch sem salto": "step-jack",
  "Step touch acelerado": "step-jack",
  "Subida baixa alternada": "step-ups",
  "Subida baixa contínua": "step-ups",
  "Subida em step": "step-ups",
  "Subida de escada controlada": "step-ups",
  "Boxe sombra leve": "shadow-boxing",
  "Boxe sombra moderado": "shadow-boxing",
  "Boxe sombra com deslocamento": "shadow-boxing",
  "Boxe sombra intenso": "shadow-boxing",
  "Boxe sombra com combinações": "shadow-boxing",
  "Dança de baixo impacto": "shadow-boxing",
  "Dança moderada": "shadow-boxing",
  "Skater sem salto": "skater-jump",
  "Skater lateral": "skater-jump",
  "Skater com salto baixo": "skater-jump",
  "Skater com salto": "skater-jump",
  "Mountain climber lento": "mountain-climbers",
  "Mountain climber controlado": "mountain-climbers",
  "Mountain climber": "mountain-climbers",
  "Mountain climber rápido": "mountain-climbers",
  "Mountain climber cruzado": "mountain-climbers",
  "Burpee sem salto": "burpees",
  "Burpee com passo atrás": "burpees",
  "Burpee completo técnico": "burpees",
  "Circuito de corda imaginária": "jump-rope",
  "Corda naval intervalada leve": "battle-rope-double-waves",
  "Corda naval alternada": "battle-rope-double-waves",
  "Corda naval em ondas": "battle-rope-double-waves",
  "Corda naval dupla": "battle-rope-double-waves",
  "Battle rope intervalada": "battle-rope-double-waves",
  "Battle rope alternada": "battle-rope-double-waves",
  "Battle rope em ondas": "battle-rope-double-waves",
  "Ski erg intervalado": "ski-machine",
  "Ski erg leve": "ski-machine",
  "Ski erg forte": "ski-machine",
  "Escada ergométrica": "step-ups",
  "Escada em blocos": "step-ups",
  "Escada intervalada": "step-ups",
  "Circuito de agilidade": "skater-jump",
  "Shuttle run controlado": "treadmill-run",
  "Shuttle run progressivo": "treadmill-run",
  "Circuito funcional sem salto": "bear-crawl",
  "Mobilidade dinâmica": "arm-circles",
  "Mobilidade de quadril": "adductor-rock-backs",
  "Respiração e mobilidade": "cat-cow",
  "Alongamento dinâmico": "cat-cow"
};
const exerciseAssetBase = 'https://cdn.jsdelivr.net/gh/hitmanrepo/open-exercise-illustrations@2786aefa4b36a08faeca8114e0d1eb0af3ef6732/images';

function ExerciseIllustration({name}) {
  const exerciseId=exerciseImageIds[name];
  if (exerciseId) {
    const isHold=['plank','side-plank','side-plank-hip-dip','knee-plank','stationary-bike','air-bike','treadmill-incline-walk','treadmill-run','elliptical'].includes(exerciseId);
    const first=isHold?'hold':'start';
    const second=isHold?'hold':'end';
    return <div className="exercise-illustration exercise-sequence" role="group" aria-label={`Demonstração ilustrada de ${name}`}>
      <div className="exercise-illustration-heading"><span>DEMONSTRAÇÃO DO EXERCÍCIO</span><strong>{name}</strong></div>
      <div className="exercise-sequence-frames">
        <figure><img src={`${exerciseAssetBase}/${exerciseId}/${first}.webp`} alt={`${name} — posição inicial`} loading="lazy"/><figcaption>{isHold?'POSIÇÃO DE SUSTENTAÇÃO':'1 · POSIÇÃO INICIAL'}</figcaption></figure>
        {!isHold&&<figure><img src={`${exerciseAssetBase}/${exerciseId}/end.webp`} alt={`${name} — posição final do movimento`} loading="lazy"/><figcaption>2 · MOVIMENTO</figcaption></figure>}
      </div>
      <small>Sequência ilustrativa CC0 1.0. As imagens são geradas por IA e não foram validadas por profissionais; confirme a técnica com um profissional de educação física.</small>
    </div>;
  }
  const type=movementType(name);
  const poses={
    legs:[['M90 48 L90 91','M90 60 L68 78 M90 60 L112 78','M90 91 L72 132 M90 91 L108 132'],['M90 54 L90 88','M90 63 L66 82 M90 63 L114 82','M90 88 L68 116 L60 134 M90 88 L112 116 L120 134']],
    push:[['M90 48 L90 96','M90 60 L66 82 M90 60 L114 82','M90 96 L74 134 M90 96 L106 134'],['M90 48 L90 96','M90 60 L66 40 L62 20 M90 60 L114 40 L118 20','M90 96 L74 134 M90 96 L106 134']],
    pull:[['M90 48 L90 96','M90 60 L66 40 L64 20 M90 60 L114 40 L116 20','M90 96 L74 134 M90 96 L106 134'],['M90 48 L90 96','M90 60 L68 78 L80 88 M90 60 L112 78 L100 88','M90 96 L74 134 M90 96 L106 134']],
    hinge:[['M90 48 L90 96','M90 60 L70 78 L66 104 M90 60 L110 78 L114 104','M90 96 L74 134 M90 96 L106 134'],['M90 55 L116 82','M98 66 L72 88 L68 110 M98 66 L124 88 L128 110','M116 82 L92 128 M116 82 L138 126']],
    bridge:[['M55 112 L94 112 L120 120','M64 112 L54 130 M64 112 L72 130','M120 120 L142 128 L150 130 M120 120 L104 130 L98 130'],['M55 112 L92 82 L120 112','M64 112 L54 130 M64 112 L72 130','M120 112 L142 128 L150 130 M120 112 L104 130 L98 130']],
    core:[['M52 90 L128 90','M70 90 L58 112 M70 90 L58 68','M128 90 L146 112 M128 90 L146 68'],['M52 90 L128 90','M70 90 L58 112 M70 90 L58 68','M128 90 L146 112 M128 90 L146 68']],
    calf:[['M90 48 L90 96','M90 60 L68 82 M90 60 L112 82','M90 96 L76 130 L70 136 M90 96 L104 130 L110 136'],['M90 48 L90 96','M90 60 L68 82 M90 60 L112 82','M90 96 L76 122 L70 128 M90 96 L104 122 L110 128']],
    cardio:[['M90 48 L90 94','M90 60 L68 78 M90 60 L112 78','M90 94 L72 116 L62 132 M90 94 L108 112 L122 126'],['M90 48 L90 94','M90 60 L70 48 M90 60 L110 78','M90 94 L76 118 L82 134 M90 94 L112 112 L124 130']],
    functional:[['M90 48 L90 96','M90 60 L68 80 M90 60 L112 80','M90 96 L74 134 M90 96 L106 134'],['M90 48 L90 96','M90 60 L68 80 M90 60 L112 80','M90 96 L68 118 L62 134 M90 96 L112 118 L118 134']]
  };
  const figure=(pose,x)=><g transform={`translate(${x} 0)`} fill="none" stroke="#F5D9FF" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"><circle cx="90" cy="30" r="12" fill="#FFAD70" stroke="none"/>{pose.map((path,i)=><path key={i} d={path}/>)}</g>;
  return <div className="exercise-illustration" role="img" aria-label={`Esquema ilustrativo de ${name}: posição inicial e movimento`}><div className="exercise-illustration-heading"><span>GUIA VISUAL DO MOVIMENTO</span><strong>{name}</strong></div><svg viewBox="0 0 360 170" aria-hidden="true"><rect x="4" y="4" width="168" height="158" rx="14" fill="#21172D"/><rect x="188" y="4" width="168" height="158" rx="14" fill="#21172D"/><path d="M14 139 H162 M198 139 H346" stroke="#695477" strokeWidth="2" strokeDasharray="4 4"/>{figure(poses[type][0],0)}{figure(poses[type][1],184)}<path d="M174 82 H185 M180 77 L185 82 L180 87" stroke="#FFAD70" strokeWidth="2" fill="none" strokeLinecap="round"/></svg><div className="exercise-illustration-labels"><span>1 · POSIÇÃO INICIAL</span><span>2 · MOVIMENTO</span></div><small>Esquema ilustrativo. Confira os ajustes do equipamento e respeite sua amplitude confortável.</small></div>;
}

const tierKey = plan => ({'Básico':'basic','Pro':'pro','Ultra':'ultra'})[plan] || 'free';

function ExerciseThumb({name}) {
  const exerciseId=exerciseImageIds[name];
  if(!exerciseId) return <span className="exercise-thumb exercise-thumb-empty"><Dumbbell size={18}/></span>;
  return <span className="exercise-thumb"><img src={`${exerciseAssetBase}/${exerciseId}/start.webp`} alt="" loading="lazy" onError={e=>{e.currentTarget.style.display='none';}}/></span>;
}

function LockedFeature({plan,title,onUpgrade}) {
  return <div className="panel locked-feature"><PlanBadge plan={plan}/><strong>{title}</strong><p>Disponível a partir do plano {plan}. Seus registros anteriores continuam salvos e voltam a aparecer ao assinar.</p><button type="button" className="btn-3d" onClick={onUpgrade}>Ver planos <ArrowRight size={15}/></button></div>;
}

export default function App() {
  const [habits,setHabits] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('murcheifit-habits') || 'null');
      if (!Array.isArray(saved)) return initialHabits;
      const builtIn = initialHabits.map(h => {
        const stored = saved.find(item => item.id === h.id);
        return normalizeHabitDay({ ...h, done: stored?.done ?? false, doneDate: stored?.doneDate }, todayKey());
      });
      const custom = saved
        .filter(item => !initialHabits.some(h => h.id === item.id) && typeof item.title === 'string')
        .map(item => normalizeHabitDay({ ...item, icon: Target, custom: true }, todayKey()));
      return [...builtIn, ...custom];
    } catch { return initialHabits; }
  });
  const [weight,setWeight] = useState('');
  const [entries,setEntries] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('murcheifit-weight-entries') || '[]');
      return normalizeWeightEntries(saved);
    } catch { return []; }
  });
  useEffect(() => {
    localStorage.setItem('murcheifit-habits', JSON.stringify(habits.map(({id,title,detail,done,doneDate,tag,custom}) => ({id,title,detail,done,doneDate,tag,custom:!!custom}))));
  }, [habits]);
  useEffect(() => {
    localStorage.setItem('murcheifit-weight-entries', JSON.stringify(entries));
  }, [entries]);
  // Histórico diário dos hábitos concluídos (base da sequência de dias).
  const [habitLog,setHabitLog] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-habit-log')||'{}'); return saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{}; } catch { return {}; } });
  const [currentDay,setCurrentDay] = useState(todayKey());
  useEffect(() => { const t=window.setInterval(()=>{ const now=todayKey(); setCurrentDay(old=>old===now?old:now); },30000); return ()=>window.clearInterval(t); }, []);
  // Virada do dia com o app aberto: hábitos voltam a ficar pendentes.
  useEffect(() => { setHabits(old=>old.map(h=>normalizeHabitDay(h,currentDay))); }, [currentDay]);
  useEffect(() => { setHabitLog(old=>{ const ids=habits.filter(h=>h.done&&h.doneDate===currentDay).map(h=>h.id); const prev=old[currentDay]||[]; if(prev.length===ids.length&&prev.every(id=>ids.includes(id))) return old; return updateHabitLog(old,currentDay,ids); }); }, [habits,currentDay]);
  useEffect(() => { localStorage.setItem('murcheifit-habit-log', JSON.stringify(habitLog)); }, [habitLog]);
  const habitStreak = computeStreak(habitLog,currentDay);
  const bestHabitStreak = Math.max(habitStreak,computeBestStreak(habitLog));
  const habitWeek = Array.from({length:7},(_,i)=>{ const date=addDaysKey(currentDay,i-6); return {date,count:(habitLog[date]||[]).length,label:new Date(date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'narrow'})}; });
  const [habitModal,setHabitModal] = useState(null);
  const [celebration,setCelebration] = useState({n:0,message:''});
  const celebrate = message => setCelebration(old=>({n:old.n+1,message}));
  const [moreMenuOpen,setMoreMenuOpen] = useState(false);
  const [notifOpen,setNotifOpen] = useState(false);
  const [selectedProgramId,setSelectedProgramId] = useState(null);
  const [openSessionIndex,setOpenSessionIndex] = useState(0);
  const [expandedProgramExercise,setExpandedProgramExercise] = useState(null);
  const [showWeight,setShowWeight] = useState(false);
  const [activeTab,setActiveTab] = useState('Início');
  const [authScreen,setAuthScreen] = useState(() => sessionStorage.getItem('murcheifit-guest') === '1' ? '' : 'login');
  const [authMode,setAuthMode] = useState('login');
  const [authMethod,setAuthMethod] = useState('email');
  const [authIdentifier,setAuthIdentifier] = useState('');
  const [savedLoginAccounts,setSavedLoginAccounts] = useState(() => { try { const items=JSON.parse(localStorage.getItem('murcheifit-login-accounts')||'[]'); return Array.isArray(items)?items.slice(0,5):[]; } catch { return []; } });
  const [authPassword,setAuthPassword] = useState('');
  const [rememberSession,setRememberSessionChoice] = useState(() => localStorage.getItem('murcheifit-remember-session') !== '0');
  const [authName,setAuthName] = useState('');
  const [privacyConsent,setPrivacyConsent] = useState(false);
  const [authOtp,setAuthOtp] = useState('');
  const [authNewPassword,setAuthNewPassword] = useState('');
  const [authBusy,setAuthBusy] = useState(false);
  const [authNotice,setAuthNotice] = useState('');
  const [authUser,setAuthUser] = useState(null);
  const [cloudSyncStatus,setCloudSyncStatus] = useState('Aguardando login');
  const [cloudSyncReady,setCloudSyncReady] = useState(false);
  // O plano exibido nunca é lido do navegador: começa como Gratuito e só muda
  // pela consulta get_my_plan() no Supabase (ver supabase/security-plans.sql).
  const [accountProfile,setAccountProfile] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-account') || 'null'); return saved ? {...guestProfile,...saved,plan:'Gratuito'} : guestProfile; } catch { return guestProfile; } });
  const [deleteConfirmText,setDeleteConfirmText] = useState('');
  const [accountActionBusy,setAccountActionBusy] = useState(false);
  const [settingsSection,setSettingsSection] = useState('principal');
  const [appTheme,setAppTheme] = useState(() => { const saved=localStorage.getItem('murcheifit-theme'); return ['night','day','aurora','neon','gold'].includes(saved)?saved:'night'; });
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    supabase.auth.getSession().then(({data}) => {
      if (data.session?.user) {
        setAuthUser(data.session.user);
        const user=data.session.user;
        const profile={name:user.user_metadata?.full_name || user.email?.split('@')[0] || user.phone || 'Minha conta',email:user.email || '',phone:user.phone || '',plan:'Gratuito'};
        setAccountProfile(profile); localStorage.setItem('murcheifit-account',JSON.stringify(profile));
        rememberLoginAccount(user);
        setAuthScreen('');
      }
    });
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
      setAuthUser(session?.user || null);
      if(session?.user) setAuthScreen('');
      if(_event==='PASSWORD_RECOVERY'){setAuthMode('newpassword');setAuthScreen('login');setAuthNotice('Defina uma nova senha para sua conta.');}
    });
    return ()=>subscription.unsubscribe();
  }, []);
  const rememberLoginAccount = (user) => { const identifier=user.email || user.phone || ''; if(!identifier)return; const account={identifier,method:user.email?'email':'phone',name:user.user_metadata?.full_name || user.email?.split('@')[0] || user.phone || 'Minha conta'}; setSavedLoginAccounts(current=>{const next=[account,...current.filter(item=>item.identifier.toLowerCase()!==identifier.toLowerCase())].slice(0,5);localStorage.setItem('murcheifit-login-accounts',JSON.stringify(next));return next;}); };
  const handleAuthSubmit = async (event) => {
    event?.preventDefault?.();
    if(!isSupabaseConfigured){setAuthNotice('A integração está pronta no código, mas falta configurar VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no ambiente de publicação.');return;}
    if(authBusy)return;
    setAuthBusy(true);setAuthNotice('');
    try {
      let result;
      const identifier=authIdentifier.trim();
      if(authMode==='login'){
        setRememberSession(rememberSession);
        result=authMethod==='email'?await supabase.auth.signInWithPassword({email:identifier,password:authPassword}):await supabase.auth.signInWithPassword({phone:identifier,password:authPassword});
        if(result.error)throw result.error;
        const user=result.data.user;
        const profile={name:user.user_metadata?.full_name || user.email?.split('@')[0] || user.phone || 'Minha conta',email:user.email || '',phone:user.phone || '',plan:'Gratuito'};
        setAccountProfile(profile);localStorage.setItem('murcheifit-account',JSON.stringify(profile));rememberLoginAccount(user);setAuthScreen('');sessionStorage.removeItem('murcheifit-guest');notify('Login realizado com sucesso!');
      } else if(authMode==='register'){
        if(authPassword.length<8)throw new Error('Use uma senha com pelo menos 8 caracteres.');
        if(!privacyConsent)throw new Error('Para criar a conta, aceite a Política de Privacidade e autorize o tratamento dos seus dados de saúde.');
        result=authMethod==='email'?await supabase.auth.signUp({email:identifier,password:authPassword,options:{data:{full_name:authName,privacy_consent_at:new Date().toISOString(),privacy_policy_version:'2026-12'},emailRedirectTo:window.location.origin+import.meta.env.BASE_URL}}):await supabase.auth.signUp({phone:identifier,password:authPassword,options:{data:{full_name:authName,privacy_consent_at:new Date().toISOString(),privacy_policy_version:'2026-12'}}});
        if(result.error)throw result.error;
        setAuthMode('verify');setAuthNotice('Código enviado. Confira seu e-mail ou SMS e informe o código abaixo.');
      } else if(authMode==='recover'){
        if(authMethod==='email'){
          result=await supabase.auth.resetPasswordForEmail(identifier,{redirectTo:window.location.origin+window.location.pathname});
          if(result.error)throw result.error;
          setAuthNotice('Se existir uma conta vinculada, enviaremos um link de recuperação para o e-mail informado.');
        } else {
          result=await supabase.auth.signInWithOtp({phone:identifier,options:{shouldCreateUser:false}});
          if(result.error)throw result.error;
          setAuthMode('recoververify');setAuthNotice('Se o telefone estiver cadastrado, enviaremos um código por SMS.');
        }
      } else if(authMode==='verify'){
        result=authMethod==='email'?await supabase.auth.verifyOtp({email:identifier,token:authOtp,type:'signup'}):await supabase.auth.verifyOtp({phone:identifier,token:authOtp,type:'sms'});
        if(result.error)throw result.error;
        setAuthNotice('Contato confirmado! Você já pode entrar.');setAuthMode('login');
      } else if(authMode==='recoververify'){
        result=await supabase.auth.verifyOtp({phone:identifier,token:authOtp,type:'sms'});
        if(result.error)throw result.error;
        setAuthMode('newpassword');setAuthNotice('Código validado. Escolha sua nova senha.');
      } else if(authMode==='newpassword'){
        if(authNewPassword.length<8)throw new Error('A nova senha precisa ter pelo menos 8 caracteres.');
        result=await supabase.auth.updateUser({password:authNewPassword});
        if(result.error)throw result.error;
        setAuthMode('login');setAuthNotice('Senha atualizada. Entre com sua nova senha.');
      }
    } catch(error){
      const code=String(error.code || '').toLowerCase();
      const message=String(error.message || '').toLowerCase();
      let friendlyMessage=error.message || 'Não foi possível concluir. Verifique os dados e tente novamente.';
      if(authMode==='login'){
        if(code==='user_not_found' || code==='email_not_found' || code==='phone_not_found' || message.includes('user not found') || message.includes('no user found')){
          friendlyMessage='Usuário inexistente no sistema. Confira o e-mail ou telefone ou crie sua conta.';
        } else if(code==='invalid_password' || code==='wrong_password' || message.includes('password is incorrect') || message.includes('invalid password')){
          friendlyMessage='Senha incorreta. Confira sua senha ou use “Esqueci minha senha”.';
        } else if(code==='email_not_confirmed' || message.includes('email not confirmed')){
          friendlyMessage='Seu e-mail ainda não foi confirmado. Confira sua caixa de entrada e confirme o cadastro.';
        } else if(code==='invalid_credentials' || message.includes('invalid login credentials')){
          // O Supabase usa a mesma resposta para usuário inexistente e senha incorreta.
          friendlyMessage='Não foi possível entrar com esses dados. Se ainda não possui cadastro, toque em “Criar uma conta”. Se já possui cadastro, confira sua senha ou use “Esqueci minha senha”.';
        } else if(code==='over_request_rate_limit' || message.includes('too many requests')){
          friendlyMessage='Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.';
        } else if(!navigator.onLine || message.includes('fetch') || message.includes('network')){
          friendlyMessage='Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.';
        }
      }
      setAuthNotice(friendlyMessage);
    }
    finally{setAuthBusy(false);}
  };
  const [legalSection,setLegalSection] = useState('');
  const [billingCycle,setBillingCycle] = useState('Mensal');
  // Temas exclusivos (Neon/Ouro) só aparecem com o plano confirmado pelo servidor;
  // a escolha salva é mantida e volta a valer quando o plano é carregado.
  const effectiveTheme = themeAllowed(appTheme, accountProfile.plan, Boolean(authUser)) ? appTheme : 'night';
  useEffect(() => { document.documentElement.dataset.theme = effectiveTheme; localStorage.setItem('murcheifit-theme',appTheme); }, [effectiveTheme, appTheme]);
  const [workoutType,setWorkoutType] = useState('full');
  const [workoutLevel,setWorkoutLevel] = useState('Iniciante');
  const [workoutOptionId,setWorkoutOptionId] = useState('full-a');
  const [workoutSchedule,setWorkoutSchedule] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-workout-schedule')||'[]'); return Array.isArray(saved)?saved:[]; } catch { return []; } });
  const [scheduleDate,setScheduleDate] = useState(todayKey());
  const [workoutHistory,setWorkoutHistory] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-workout-history')||'[]'); return Array.isArray(saved)?saved:[]; } catch { return []; } });
  useEffect(()=>localStorage.setItem('murcheifit-workout-history',JSON.stringify(workoutHistory)),[workoutHistory]);
  const saveCompletedWorkout = () => { const record={id:Date.now(),date:todayKey(),name:workoutOption.name,category:workoutTypes.find(type=>type.id===workoutType).label,level:workoutLevel,exercises:workoutExercises.map(item=>item.name)}; setWorkoutHistory(old=>[record,...old]); celebrate('Treino registrado! Mandou bem 💪'); };
  const removeWorkoutRecord = id => setWorkoutHistory(old=>old.filter(item=>item.id!==id));

  const exerciseGuide = name => {
    const n=name.toLowerCase();
    if(/face pull com rotação externa/.test(n)) return {steps:'1. Ajuste a polia na altura do rosto e prenda uma corda; fique de frente para o aparelho com base estável. 2. Segure as pontas da corda com pegada neutra e braços estendidos, mantendo os ombros baixos. 3. Puxe a corda em direção ao rosto, separando as mãos; ao final, gire os antebraços para que as mãos fiquem ao lado da cabeça, sem forçar os ombros. 4. Retorne lentamente, desfazendo a rotação e mantendo o tronco imóvel.',muscles:'Deltoide posterior, trapézio médio e inferior, romboides e músculos rotadores externos do ombro.',breathing:'Expire ao puxar e realizar a rotação; inspire ao retornar.',avoid:'Encolher os ombros, arquear a lombar, projetar a cabeça, usar impulso ou forçar a rotação externa.'};
    if(/supino com pegada fechada/.test(n)) return {steps:'1. Deite no banco com os pés firmes no chão e escápulas estáveis. 2. Segure a barra com pegada um pouco mais estreita que a largura dos ombros, sem encostar as mãos; mantenha os punhos alinhados. 3. Desça a barra de forma controlada em direção à parte inferior do peito, mantendo os cotovelos próximos ao tronco. 4. Empurre a barra para cima sem perder o alinhamento nem travar os cotovelos com força.',muscles:'Tríceps braquial, peitoral maior e deltoide anterior.',breathing:'Inspire ao descer a barra e expire ao empurrar.',avoid:'Usar pegada excessivamente estreita, dobrar os punhos, abrir demais os cotovelos ou quicar a barra no peito.'};
    if(/tríceps testa com barra w|tríceps testa barra w/.test(n)) return {steps:'1. Deite no banco com os pés apoiados e segure a barra W acima do peito, com punhos alinhados. 2. Mantenha os braços superiores estáveis e flexione os cotovelos, levando a barra de forma controlada em direção à testa ou ligeiramente atrás dela, conforme sua mobilidade. 3. Estenda os cotovelos para retornar à posição inicial sem movimentar excessivamente os ombros. 4. Controle a descida e não force a articulação.',muscles:'Tríceps braquial, com participação das três porções.',breathing:'Inspire ao flexionar os cotovelos e expire ao estendê-los.',avoid:'Abrir excessivamente os cotovelos, movimentar os braços superiores, deixar os punhos dobrarem ou usar carga que comprometa o controle.'};
    if(/puxada unilateral na polia/.test(n)) return {steps:'1. Ajuste a polia na posição alta e escolha uma alça individual; sente-se ou ajoelhe-se de forma estável, mantendo o tronco firme. 2. Comece com o braço elevado e o ombro controlado, sem deixar o tronco girar. 3. Puxe o cotovelo para baixo em direção à lateral do tronco ou ao quadril, sem inclinar o corpo para ganhar impulso. 4. Retorne devagar até estender o braço de forma confortável e repita antes de trocar o lado.',muscles:'Grande dorsal, redondo maior e bíceps; core atua na estabilização do tronco.',breathing:'Expire ao puxar a alça para baixo e inspire ao retornar.',avoid:'Girar ou inclinar o tronco, encolher o ombro, puxar com tranco ou forçar a amplitude do ombro.'};
    if(/supino declinado com halteres/.test(n)) return {steps:'1. Ajuste o banco declinado e prenda os pés nos apoios; mantenha cabeça e costas apoiadas. 2. Segure os halteres acima da região inferior do peito, com punhos alinhados. 3. Desça os halteres de forma controlada até uma amplitude confortável, mantendo os cotovelos levemente abaixo da linha dos ombros. 4. Empurre de volta sem bater os halteres nem travar os cotovelos.',muscles:'Peitoral maior (ênfase na região esternal/inferior), tríceps e deltoide anterior.',breathing:'Inspire ao descer os halteres e expire ao empurrar.',avoid:'Deixar os halteres se afastarem demais, dobrar os punhos, abrir excessivamente os cotovelos ou perder o apoio dos pés.'};
    if(/remada articulada/.test(n)) return {steps:'1. Ajuste o assento para que as alças fiquem ao alcance sem projetar os ombros; apoie o peito no encosto, se houver. 2. Segure as alças e mantenha coluna neutra, abdômen ativo e ombros afastados das orelhas. 3. Puxe os cotovelos para trás em direção às laterais do tronco, seguindo a trajetória natural da máquina. 4. Retorne lentamente até estender os braços sem arredondar os ombros.',muscles:'Grande dorsal, romboides, trapézio médio e bíceps.',breathing:'Expire ao puxar as alças e inspire ao retornar.',avoid:'Impulsionar o tronco, encolher os ombros, arredondar as costas ou usar amplitude que cause desconforto.'};
    if(/hip thrust/.test(n)) return {steps:'1. Apoie a parte superior das costas no banco, pés firmes e afastados na largura do quadril; posicione a carga sobre o quadril com proteção. 2. Ative o abdômen e mantenha o queixo levemente recolhido. 3. Empurre o chão com os calcanhares e eleve o quadril até alinhar tronco e coxas. 4. Contraia os glúteos no topo e desça com controle.',muscles:'Glúteo máximo, posteriores da coxa e core.',breathing:'Expire ao subir o quadril e inspire ao descer.',avoid:'Hiperestender a lombar no topo, apoiar o pescoço no banco ou deixar os joelhos caírem para dentro.'};
    if(/búlgaro|bulgaro|passada/.test(n)) return {steps:'1. Fique em base estável; no búlgaro, apoie o peito do pé de trás no banco. 2. Mantenha o tronco firme e levemente inclinado à frente. 3. Desça flexionando o joelho da frente até uma amplitude confortável, com o joelho alinhado ao pé. 4. Empurre o chão com o pé da frente para subir; na passada, alterne as pernas a cada passo.',muscles:'Quadríceps, glúteos e adutores; core para equilíbrio.',breathing:'Inspire ao descer e expire ao subir.',avoid:'Joelho da frente caindo para dentro, passo curto demais, tronco desabando ou impulso com a perna de trás.'};
    if(/barra fixa/.test(n)) return {steps:'1. Segure a barra com a pegada indicada e comece com braços estendidos e ombros ativos. 2. Contraia o abdômen e mantenha as pernas estáveis. 3. Puxe os cotovelos para baixo até o queixo passar a barra, sem balançar. 4. Desça devagar até estender os braços.',muscles:'Grande dorsal, redondo maior, bíceps e trapézio inferior.',breathing:'Expire ao subir e inspire ao descer.',avoid:'Balançar o corpo (kipping), encolher os ombros ou cortar a amplitude na descida.'};
    if(/mergulho|paralelas/.test(n)) return {steps:'1. Apoie as mãos nas barras com braços estendidos e ombros afastados das orelhas. 2. Incline levemente o tronco à frente e mantenha o core ativo. 3. Flexione os cotovelos até uma amplitude confortável para os ombros. 4. Empurre de volta à posição inicial sem travar os cotovelos.',muscles:'Tríceps, peitoral inferior e deltoide anterior.',breathing:'Inspire ao descer e expire ao empurrar.',avoid:'Descer além do conforto do ombro, deixar os ombros subirem ou abrir demais os cotovelos.'};
    if(/pallof/.test(n)) return {steps:'1. Ajuste a polia na altura do peito e fique de lado para o aparelho, pés na largura dos ombros. 2. Segure a alça junto ao peito com as duas mãos. 3. Estenda os braços à frente resistindo à rotação do tronco. 4. Pause 2 segundos e retorne; troque de lado.',muscles:'Oblíquos, transverso do abdômen e estabilizadores do quadril.',breathing:'Expire ao estender os braços e inspire ao retornar.',avoid:'Girar o tronco, arquear a lombar ou usar carga que tire você do alinhamento.'};
    if(/ab wheel|roda/.test(n)) return {steps:'1. Ajoelhe-se sobre um apoio macio e segure a roda abaixo dos ombros. 2. Contraia abdômen e glúteos, com a pelve levemente encaixada. 3. Role à frente até onde conseguir manter a lombar neutra. 4. Puxe de volta usando o abdômen.',muscles:'Reto abdominal, transverso, oblíquos e estabilizadores dos ombros.',breathing:'Inspire ao avançar e expire ao retornar.',avoid:'Deixar a lombar afundar, ir além do seu controle ou puxar com os braços.'};
    if(/elevação de pernas|elevação de joelhos/.test(n)) return {steps:'1. Pendure-se na barra ou apoie-se no equipamento com ombros ativos. 2. Contraia o abdômen antes de iniciar. 3. Eleve pernas ou joelhos de forma controlada, enrolando levemente a pelve. 4. Desça devagar, sem balançar.',muscles:'Reto abdominal (porção inferior), flexores do quadril e oblíquos.',breathing:'Expire ao elevar e inspire ao descer.',avoid:'Balançar o corpo, usar impulso ou soltar as pernas na descida.'};
    if(/air bike|bike|bicicleta/.test(n)) return {steps:'1. Ajuste o banco para que o joelho fique levemente flexionado no ponto mais baixo do pedal. 2. Aqueça 3–5 minutos em ritmo leve. 3. Nos tiros, acelere pernas (e braços, na air bike) mantendo o tronco estável. 4. Na recuperação, reduza bem o ritmo e respire.',muscles:'Quadríceps, glúteos, panturrilhas e sistema cardiorrespiratório; na air bike, também braços e ombros.',breathing:'Respiração ritmada; nos tiros, profunda e contínua.',avoid:'Começar sem aquecimento, banco mal ajustado ou manter intensidade máxima além do indicado.'};
    if(/battle rope|corda naval/.test(n)) return {steps:'1. Segure as pontas da corda com os pés na largura dos ombros e joelhos levemente flexionados. 2. Mantenha o tronco firme e o peito aberto. 3. Faça ondas com os braços (alternadas ou simultâneas) em ritmo constante. 4. Mantenha as ondas chegando até a ancoragem.',muscles:'Ombros, braços, core e sistema cardiorrespiratório.',breathing:'Respire continuamente, sem prender o ar.',avoid:'Arredondar as costas, travar os joelhos ou usar só os punhos.'};
    if(/burpee/.test(n)) return {steps:'1. De pé, agache e apoie as mãos no chão. 2. Leve os pés para trás até a posição de prancha, com o core firme. 3. Na versão completa, faça uma flexão; traga os pés de volta às mãos. 4. Levante-se e finalize com um salto suave (ou apenas fique de pé na versão sem salto).',muscles:'Corpo inteiro: pernas, peitoral, ombros, core e sistema cardiorrespiratório.',breathing:'Expire ao subir e ao saltar; mantenha a respiração contínua.',avoid:'Deixar o quadril cair na prancha, aterrissar com joelhos rígidos ou perder a técnica pela velocidade.'};
    if(/mountain climber/.test(n)) return {steps:'1. Fique em prancha alta, mãos abaixo dos ombros. 2. Mantenha o quadril alinhado ao tronco. 3. Leve um joelho em direção ao peito e alterne as pernas no ritmo indicado. 4. Diminua a velocidade se o quadril subir ou balançar.',muscles:'Core, flexores do quadril, ombros e sistema cardiorrespiratório.',breathing:'Respire de forma ritmada acompanhando as trocas de perna.',avoid:'Quadril muito alto, ombros à frente das mãos ou pressa que comprometa o alinhamento.'};
    if(/corrida|esteira|caminhada(?! lateral)/.test(n)) return {steps:'1. Aqueça com 5 minutos de caminhada ou trote leve. 2. Mantenha postura alta, ombros relaxados e passada curta. 3. Ajuste o ritmo à zona indicada (conversa possível na zona 2; difícil nos tiros). 4. Desacelere gradualmente no final.',muscles:'Pernas, glúteos, panturrilhas e sistema cardiorrespiratório.',breathing:'Respiração ritmada; na zona 2 você deve conseguir falar frases curtas.',avoid:'Aumentar distância ou intensidade de uma vez, ignorar dores articulares ou correr sem aquecimento.'};
    if(/agachamento|leg press|afundo|step-up|step baixo|extensora|flexora/.test(n)) return {steps:'1. Apoie os pés firmemente e alinhe joelhos com a direção dos pés. 2. Ative o abdômen e mantenha o tronco estável. 3. Flexione quadris e joelhos de forma controlada; no leg press, mantenha a lombar apoiada. 4. Empurre o chão ou a plataforma para voltar sem travar os joelhos.',muscles:'Quadríceps e glúteos; core e adutores como estabilizadores.',breathing:'Inspire na descida e solte o ar ao subir.',avoid:'Joelhos caindo para dentro, calcanhares levantando, lombar arredondando ou amplitude forçada.'};
    if(/supino|crucifixo/.test(n)) return {steps:'1. Ajuste o banco ou máquina e apoie os pés. 2. Mantenha as escápulas estáveis e punhos alinhados. 3. Empurre ou abra os braços lentamente, sem perder o controle. 4. Retorne até uma amplitude confortável.',muscles:'Peitoral, tríceps e deltoide anterior.',breathing:'Solte o ar ao empurrar; inspire ao retornar.',avoid:'Cotovelos excessivamente abertos, punhos dobrados ou lombar muito arqueada.'};
    if(/remada|puxada|face pull|pullover/.test(n)) return {steps:'1. Ajuste o banco e a pegada; estabilize pés e tronco. 2. Puxe os cotovelos em direção ao tronco ou conforme a trajetória do aparelho. 3. Aproxime as escápulas sem encolher os ombros. 4. Retorne lentamente.',muscles:'Costas (grande dorsal, romboides e trapézio) e bíceps, conforme a variação.',breathing:'Expire durante a puxada e inspire na volta.',avoid:'Balançar o tronco, usar trancos ou encolher os ombros.'};
    if(/terra romeno|levantamento terra/.test(n)) return {steps:'1. Fique em pé com pés na largura do quadril e peso próximo às pernas. 2. Destrave levemente os joelhos e leve o quadril para trás. 3. Desça com coluna neutra e peso próximo ao corpo. 4. Contraia os glúteos e leve o quadril à frente para retornar.',muscles:'Posteriores da coxa, glúteos e estabilizadores do tronco.',breathing:'Inspire antes de descer e expire ao retornar.',avoid:'Arredondar as costas, afastar o peso do corpo ou descer além da mobilidade.'};
    if(/elevação pélvica|ponte de glúteos/.test(n)) return {steps:'1. Deite de costas, joelhos flexionados e pés apoiados. 2. Ative o abdômen e pressione os pés contra o chão. 3. Eleve o quadril até alinhar tronco e coxas, sem arquear a lombar. 4. Pause e desça lentamente.',muscles:'Glúteo máximo, posteriores da coxa e core.',breathing:'Expire ao elevar e inspire ao descer.',avoid:'Impulsionar o movimento ou compensar arqueando a lombar.'};
    if(/prancha/.test(n)) return {steps:'1. Apoie antebraços ou mãos e ponta dos pés; use um banco firme na versão inclinada. 2. Alinhe cabeça, tronco e quadris. 3. Contraia abdômen e glúteos. 4. Sustente sem prender a respiração.',muscles:'Abdômen, oblíquos, glúteos e estabilizadores dos ombros.',breathing:'Respire continuamente durante a sustentação.',avoid:'Deixar o quadril cair ou subir demais, prender o ar ou sentir dor lombar.'};
    if(/dead bug/.test(n)) return {steps:'1. Deite de costas com braços para cima e quadris e joelhos a 90°. 2. Mantenha o abdômen ativo. 3. Estenda lentamente braço e perna opostos sem perder o controle do tronco. 4. Retorne e alterne os lados.',muscles:'Reto abdominal, transverso do abdômen e estabilizadores profundos.',breathing:'Expire ao estender e inspire ao retornar.',avoid:'Deixar a lombar arquear ou acelerar além do controle.'};
    if(/rosca/.test(n)) return {steps:'1. Fique estável, cotovelos próximos ao tronco e punhos alinhados. 2. Flexione os cotovelos para aproximar a carga dos ombros. 3. Pause brevemente. 4. Desça lentamente sem balançar o corpo.',muscles:'Bíceps braquial e músculos auxiliares do antebraço.',breathing:'Expire ao flexionar e inspire ao descer.',avoid:'Balançar o tronco, projetar cotovelos ou dobrar os punhos.'};
    if(/tríceps/.test(n)) return {steps:'1. Ajuste a polia ou apoio e mantenha cotovelos próximos ao corpo. 2. Estenda os cotovelos sem mover os ombros. 3. Contraia o tríceps sem travar a articulação. 4. Retorne devagar.',muscles:'Tríceps braquial.',breathing:'Expire ao estender e inspire no retorno.',avoid:'Abrir os cotovelos, inclinar o tronco ou usar carga excessiva.'};
    if(/desenvolvimento|elevação lateral/.test(n)) return {steps:'1. Estabilize o tronco e alinhe os punhos. 2. No desenvolvimento, empurre acima da cabeça; na elevação lateral, eleve os braços para os lados até próximo da altura dos ombros. 3. Retorne lentamente.',muscles:'Deltoides e estabilizadores do ombro; tríceps no desenvolvimento.',breathing:'Expire ao elevar e inspire ao retornar.',avoid:'Arquear a lombar, encolher os ombros ou usar impulso.'};
    if(/panturrilha/.test(n)) return {steps:'1. Apoie a parte da frente dos pés em superfície estável. 2. Eleve os calcanhares lentamente. 3. Pause no alto. 4. Desça com controle, sem quicar.',muscles:'Gastrocnêmio e sóleo.',breathing:'Expire ao subir e inspire ao descer.',avoid:'Quicar ou deixar os tornozelos tombarem.'};
    if(/bicicleta|caminhada|esteira|remo/.test(n)) return {steps:'1. Ajuste o equipamento e comece em ritmo leve. 2. Mantenha postura confortável e movimento fluido. 3. Aumente o ritmo gradualmente se estiver confortável. 4. Reduza a intensidade no final.',muscles:'Pernas e sistema cardiorrespiratório; no remo, também costas e braços.',breathing:'Mantenha respiração regular e controlada.',avoid:'Começar em alta intensidade ou ignorar tontura e falta de ar incomum.'};
    if(/marcha|polichinelo|step|mobilidade/.test(n)) return {steps:'1. Comece em base estável e com espaço livre. 2. Alterne os lados mantendo joelhos alinhados aos pés. 3. Pouse suavemente e mantenha ritmo controlado. 4. Reduza a amplitude ou use apoio se necessário.',muscles:'Pernas, glúteos e core, com participação cardiovascular.',breathing:'Respire continuamente, sem prender o ar.',avoid:'Impactos desnecessários, passos instáveis ou velocidade que prejudique a coordenação.'};
    if(/abdução/.test(n)) return {steps:'1. Ajuste a máquina ou faixa e estabilize o tronco. 2. Afaste os joelhos ou a perna para o lado sem girar o quadril. 3. Pause e retorne devagar.',muscles:'Glúteo médio e mínimo.',breathing:'Expire ao afastar e inspire ao retornar.',avoid:'Inclinar o tronco, usar impulso ou girar os quadris.'};
    return {steps:'1. Confira o ajuste do equipamento e a estabilidade da base. 2. Comece com carga leve e execute lentamente. 3. Mantenha articulações alinhadas e tronco controlado. 4. Retorne sem soltar a carga de uma vez.',muscles:'Varia conforme o exercício; peça ao profissional que confirme o foco muscular desta variação.',breathing:'Solte o ar na fase de esforço e inspire no retorno.',avoid:'Trancos, compensações, amplitude dolorosa ou carga que prejudique a técnica.'};
  };

  useEffect(()=>localStorage.setItem('murcheifit-workout-schedule',JSON.stringify(workoutSchedule)),[workoutSchedule]);
  const weekScheduleDays = (() => { const now=new Date(); const monday=new Date(now.getFullYear(),now.getMonth(),now.getDate()); monday.setDate(monday.getDate()-((monday.getDay()+6)%7)); return Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return {date:d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'),label:['SEG','TER','QUA','QUI','SEX','SÁB','DOM'][i],short:d.toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})};}); })();
  const currentWeekSchedule = workoutSchedule.filter(item=>weekScheduleDays.some(day=>day.date===item.date)).sort((a,b)=>a.date.localeCompare(b.date));
  const addWorkoutToSchedule = () => { if(workoutSchedule.some(item=>item.date===scheduleDate&&item.optionId===workoutOption.id)){return;} setWorkoutSchedule(old=>[...old,{id:Date.now(),date:scheduleDate,optionId:workoutOption.id,name:workoutOption.name,category:workoutTypes.find(type=>type.id===workoutType).label,level:workoutLevel,done:false}]); };
  const toggleScheduledWorkout = id => setWorkoutSchedule(old=>old.map(item=>item.id===id?{...item,done:!item.done}:item));
  const removeScheduledWorkout = id => setWorkoutSchedule(old=>old.filter(item=>item.id!==id));

  const workoutOption = (workoutOptions[workoutType]||[]).find(option=>option.id===workoutOptionId) || workoutOptions[workoutType][0];
  const workoutSettings = workoutLevelSettings[workoutLevel];
  const workoutExercises = workoutProgramFor(workoutType,workoutLevel,workoutOption.id).map(([name,rest],index)=>({name,sets:workoutType==='conditioning'?(workoutLevel==='Iniciante'?'2 x 30–40 s':workoutLevel==='Iniciante+'?'2 x 40–45 s':workoutLevel.includes('Intermediário')?'3 x 40–50 s':workoutLevel==='Avançado'?'4 x 40–50 s':workoutLevel==='Avançado+'?'4 x 45–60 s':'4 x 45–60 s'):(workoutSettings.sets+' x '+workoutSettings.reps),rest:rest}));
  const [mealCategory,setMealCategory] = useState('Todas');
  const [mealSearch,setMealSearch] = useState('');
  const [mealPlan,setMealPlan] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-meal-plan')||'[]'); return Array.isArray(saved)?saved:[]; } catch { return []; } });
  const [planDay,setPlanDay] = useState('Segunda-feira');
  const [planMealId,setPlanMealId] = useState('chicken-rice');
  const [selectedMedia,setSelectedMedia] = useState(null);

  const [nutritionProfile,setNutritionProfile] = useState(() => { try { return JSON.parse(localStorage.getItem('murcheifit-nutrition-profile')||'{}'); } catch { return {}; } });
  const [profileDraft,setProfileDraft] = useState(() => { try { return JSON.parse(localStorage.getItem('murcheifit-nutrition-profile')||'{}'); } catch { return {}; } });
  const profileReady = Number(nutritionProfile.age)>=18 && Number(nutritionProfile.height)>=100 && Number(nutritionProfile.weight)>=25 && Number(nutritionProfile.weight)<=350 && nutritionProfile.activity && nutritionProfile.goal;

  const [foodLog,setFoodLog] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-food-log')||'[]'); return Array.isArray(saved)?saved:[]; } catch { return []; } });
  const [waterLog,setWaterLog] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-water-log')||'[]'); return Array.isArray(saved)?saved.filter(x=>x.date&&Number.isFinite(x.ml)&&x.ml>0):[]; } catch { return []; } });
  const [waterAmount,setWaterAmount] = useState('250');
  const [manualMealName,setManualMealName] = useState('');
  const [manualMealCategory,setManualMealCategory] = useState('Almoço');
  const [manualMealCalories,setManualMealCalories] = useState('');
  const [toast,setToast] = useState('');
  const [stepGoal,setStepGoal] = useState(() => Number(localStorage.getItem('murcheifit-step-goal')) || 7000);
  const [stepInput,setStepInput] = useState('');
  const [stepEntries,setStepEntries] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-step-entries')||'[]'); return Array.isArray(saved)?saved.filter(x=>x.date&&Number.isFinite(x.steps)&&x.steps>0):[]; } catch { return []; } });
  const [activityLog,setActivityLog] = useState(() => { try { const saved=JSON.parse(localStorage.getItem('murcheifit-activity-log')||'[]'); return Array.isArray(saved)?saved:[]; } catch { return []; } });
  const [activityType,setActivityType] = useState('Caminhada');
  const [activityWeight,setActivityWeight] = useState(() => localStorage.getItem('murcheifit-activity-weight') || (entries.length?String(normalizeWeightEntries(entries).sort((a,b)=>a.date.localeCompare(b.date)).pop().value):''));
  const [activityMinutes,setActivityMinutes] = useState('30');
  const [activityDistance,setActivityDistance] = useState('');
  const [activityNote,setActivityNote] = useState('');
  const todaySteps = stepEntries.filter(x=>x.date===todayKey()).reduce((sum,x)=>sum+x.steps,0);
  const todayActivities = activityLog.filter(x=>x.date===todayKey());
  const todayActiveMinutes = todayActivities.reduce((sum,x)=>sum+(Number(x.minutes)||0),0);
  const todayDistance = todayActivities.filter(x=>['Caminhada','Corrida','Bicicleta'].includes(x.type)).reduce((sum,x)=>sum+(Number(x.distance)||0),0);
  const metByType = {'Academia':5,'Corrida':8,'Bicicleta':7,'Caminhada':3.5};
  const estimateCalories = (type,minutes,weightKg) => Math.round((metByType[type]||5)*3.5*weightKg/200*minutes);
  const caloriesByType = ['Academia','Corrida','Bicicleta','Caminhada'].map(type=>({type,calories:todayActivities.filter(x=>x.type===type).reduce((sum,x)=>sum+(Number(x.calories)||estimateCalories(type,Number(x.minutes)||0,Number(x.weightKg)||Number(activityWeight)||70)),0)}));
  const todayActivityCalories = caloriesByType.reduce((sum,x)=>sum+x.calories,0);
  useEffect(()=>localStorage.setItem('murcheifit-step-entries',JSON.stringify(stepEntries)),[stepEntries]);
  useEffect(()=>localStorage.setItem('murcheifit-activity-log',JSON.stringify(activityLog)),[activityLog]);
  const loadList = key => { try { const saved=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(saved)?saved:[]; } catch { return []; } };
  const [bodyMeasurements,setBodyMeasurements] = useState(() => loadList('murcheifit-body-measurements'));
  const [loadLog,setLoadLog] = useState(() => loadList('murcheifit-load-log'));
  const [challenges,setChallenges] = useState(() => loadList('murcheifit-challenges'));
  useEffect(()=>localStorage.setItem('murcheifit-body-measurements',JSON.stringify(bodyMeasurements)),[bodyMeasurements]);
  useEffect(()=>localStorage.setItem('murcheifit-load-log',JSON.stringify(loadLog)),[loadLog]);
  useEffect(()=>localStorage.setItem('murcheifit-challenges',JSON.stringify(challenges)),[challenges]);
  useEffect(()=>localStorage.setItem('murcheifit-step-goal',String(stepGoal)),[stepGoal]);
  const addSteps = e => { e.preventDefault(); const n=Math.floor(Number(stepInput)); if(!Number.isFinite(n)||n<1||n>100000){notify('Informe uma quantidade válida de passos.');return;} setStepEntries(old=>[...old,{id:Date.now(),date:todayKey(),steps:n}]); setStepInput(''); notify(n.toLocaleString('pt-BR')+' passos registrados!'); };
  const addActivity = e => { e.preventDefault(); const minutes=Number(activityMinutes); const distance=activityDistance===''?0:Number(activityDistance.replace(',','.')); const kg=Number(String(activityWeight).replace(',','.')); if(!Number.isFinite(minutes)||minutes<1||minutes>1440||!Number.isFinite(distance)||distance<0||distance>500||!Number.isFinite(kg)||kg<25||kg>300){notify('Informe um peso válido (25 a 300 kg), duração e distância.');return;} const calories=estimateCalories(activityType,minutes,kg); localStorage.setItem('murcheifit-activity-weight',String(kg)); setActivityLog(old=>[{id:Date.now(),type:activityType,minutes,distance,calories,weightKg:kg,date:todayKey(),note:activityNote.trim().slice(0,80)},...old]); setActivityDistance(''); setActivityNote(''); notify('Atividade registrada: cerca de '+calories+' kcal estimadas.'); };
  const removeActivity = id => setActivityLog(old=>old.filter(x=>x.id!==id));
  const completed = habits.filter(h=>h.done).length;
  const progress = Math.round(completed/habits.length*100);
  // Ordenação estável: mesma data mantém a ordem de registro.
  const sortedWeights = entries.slice().sort((a,b)=>a.date.localeCompare(b.date));
  const latestWeight = sortedWeights.length ? sortedWeights[sortedWeights.length-1].value : null;
  const todayMeals = foodLog.filter(item=>item.date===todayKey());
  const caloriesToday = todayMeals.reduce((sum,item)=>sum+item.calories,0);
  const todayWater = waterLog.filter(item=>item.date===todayKey()).reduce((sum,item)=>sum+item.ml,0);
  const nutritionTargets = calculateTargets(nutritionProfile);
  const waterGoal = waterGoalFor(nutritionProfile.weight || latestWeight);
  useEffect(()=>localStorage.setItem('murcheifit-food-log',JSON.stringify(foodLog)),[foodLog]);
  useEffect(()=>localStorage.setItem('murcheifit-meal-plan',JSON.stringify(mealPlan)),[mealPlan]);
  useEffect(()=>localStorage.setItem('murcheifit-water-log',JSON.stringify(waterLog)),[waterLog]);
  const addWater = () => { const ml=Number(waterAmount); if(!Number.isInteger(ml)||ml<50||ml>2000){notify('Informe uma quantidade entre 50 e 2.000 ml.');return;} setWaterLog(old=>[{id:Date.now()+Math.random(),ml,date:todayKey()},...old]); notify(ml+' ml de água registrados!'); };
  const removeWater = id => setWaterLog(old=>old.filter(item=>item.id!==id));
  const addManualMeal = e => { e.preventDefault(); const name=manualMealName.trim(); const calories=Number(manualMealCalories); if(!name||!Number.isFinite(calories)||calories<0||calories>5000){notify('Informe o nome e calorias válidas da refeição.');return;} addMeal({id:'custom-'+Date.now(),name,category:manualMealCategory,portion:'Registro manual',ingredients:[],calories}); setManualMealName('');setManualMealCalories(''); };
  const saveNutritionProfile = e => { e.preventDefault(); const age=Number(profileDraft.age),height=Number(String(profileDraft.height||'').replace(',','.')),weightValue=Number(String(profileDraft.weight||'').replace(',','.')); if(Number.isInteger(age)&&age<18){notify('O perfil nutricional é destinado a maiores de 18 anos.');return;} if(!Number.isInteger(age)||age<18||age>100||!Number.isFinite(height)||height<100||height>230||!Number.isFinite(weightValue)||weightValue<25||weightValue>350||!profileDraft.activity||!profileDraft.goal){notify('Confira idade, altura, peso, rotina e objetivo.');return;} const saved={...profileDraft,age,height,weight:weightValue}; setNutritionProfile(saved); setProfileDraft(saved); localStorage.setItem('murcheifit-nutrition-profile',JSON.stringify(saved)); notify('Perfil salvo neste dispositivo!'); };
  const addMeal = meal => { setFoodLog(old=>[...old,{...meal,logId:Date.now()+Math.random(),date:todayKey()}]); notify(meal.name+' adicionado ao diário!'); };
  const addPlannedMeal = e => { e.preventDefault(); const meal=mealSuggestions.find(item=>item.id===planMealId); if(!meal)return; setMealPlan(old=>[...old,{id:Date.now()+Math.random(),day:planDay,mealId:meal.id,name:meal.name,category:meal.category,calories:meal.calories}]); notify('Refeição adicionada ao planejamento semanal!'); };
  const removePlannedMeal = id => setMealPlan(old=>old.filter(item=>item.id!==id));
  const addPlannedToDiary = item => { const meal=mealSuggestions.find(x=>x.id===item.mealId); if(meal)addMeal(meal); };
  const removeMeal = logId => setFoodLog(old=>old.filter(item=>item.logId!==logId));
  const notify = (msg) => { setToast(msg); window.setTimeout(()=>setToast(''),2600); };
  const toggleHabit = id => {
    const today=todayKey();
    const next=habits.map(h=>h.id===id?{...h,done:!h.done,doneDate:h.done?null:today}:h);
    setHabits(next);
    const target=next.find(h=>h.id===id);
    if(target?.done && next.every(h=>h.done)) celebrate('Todos os hábitos de hoje concluídos! 🎉');
  };
  const removeCustomHabit = id => { const habit=habits.find(h=>h.id===id); if(!habit?.custom) return; if(!window.confirm('Remover o hábito “'+habit.title+'”?')) return; setHabits(old=>old.filter(h=>h.id!==id)); notify('Hábito removido.'); };
  const saveHabitModal = e => {
    e.preventDefault();
    const title=(habitModal?.title||'').trim().slice(0,42);
    if(!title){notify('Dê um nome ao seu hábito.');return;}
    const detail=(habitModal.detail||'').trim().slice(0,60)||'Um pequeno passo no seu ritmo';
    const tag=(habitModal.tag||'').trim().slice(0,14)||'Personalizado';
    if(habitModal.id){ setHabits(old=>old.map(h=>h.id===habitModal.id?{...h,title,detail,tag}:h)); notify('Hábito atualizado!'); }
    else { setHabits(old=>[...old,{id:Date.now(),title,detail,icon:Target,done:false,doneDate:null,tag,custom:true}]); notify('Seu novo hábito foi adicionado!'); }
    setHabitModal(null);
  };
  const addCustomHabit = () => setHabitModal({title:'',detail:'',tag:''});
  const addWeight = e => { e.preventDefault(); const n=Number(weight.replace(',','.')); if(!n || n<20 || n>350) return; setEntries(old=>[...old,{value:n,date:todayKey(),createdAt:Date.now()}]); setWeight(''); setShowWeight(false); notify('Registro salvo. Cada passo conta!'); };
  const progressDays = Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(6-i));const date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');return {date,label:d.toLocaleDateString('pt-BR',{weekday:'short'}).replace('.',''),calories:activityLog.filter(x=>x.date===date).reduce((s,x)=>s+(Number(x.calories)||0),0),distance:activityLog.filter(x=>x.date===date).reduce((s,x)=>s+(Number(x.distance)||0),0),workouts:workoutHistory.filter(x=>x.date===date).length};});
  const movementWeek = weekScheduleDays.map(day=>({...day,minutes:activityLog.filter(x=>x.date===day.date).reduce((sum,x)=>sum+(Number(x.minutes)||0),0),workouts:workoutHistory.filter(x=>x.date===day.date).length,isToday:day.date===todayKey()}));
  const movementMax = Math.max(1,...movementWeek.map(day=>day.minutes));
  const movementTotalMinutes = movementWeek.reduce((sum,day)=>sum+day.minutes,0);
  const movementActiveDays = movementWeek.filter(day=>day.minutes>0||day.workouts>0).length;
  const weeklyCalories=progressDays.reduce((s,x)=>s+x.calories,0);
  const weeklyDistance=progressDays.reduce((s,x)=>s+x.distance,0);
  const weeklyWorkouts=progressDays.reduce((s,x)=>s+x.workouts,0);
  const recentWeights=sortedWeights.slice(-7);
  const weightMin=recentWeights.length?Math.min(...recentWeights.map(x=>x.value)):0;
  const weightMax=recentWeights.length?Math.max(...recentWeights.map(x=>x.value)):0;
  const allowFeature = feature => canUseFeature(accountProfile.plan, feature);
  const selectedProgram = exclusiveWorkoutPrograms.find(program=>program.id===selectedProgramId) || null;
  const programUnlocked = program => Boolean(authUser) && canAccessProgram(accountProfile.plan, program);
  const completeProgramSession = (program, session) => { setWorkoutHistory(old=>[{id:Date.now(),date:todayKey(),name:program.name+' — '+session.name,category:'Programa '+program.plan,level:program.level,exercises:session.exercises.map(item=>item.name)},...old]); celebrate('Sessão '+session.name+' concluída! 🔥'); };
  const mobilePrimaryTabs = ['Início','Hábitos','Treinos','Comunidade'];
  // Lembretes reais do dia (sino do topo), calculados a partir dos registros.
  // Esc fecha janelas, menus e a foto ampliada (acessibilidade e teclado).
  useEffect(()=>{
    const onKey = e => { if(e.key!=='Escape') return; setSelectedMedia(null); setShowWeight(false); setHabitModal(null); setMoreMenuOpen(false); setNotifOpen(false); };
    window.addEventListener('keydown',onKey); return ()=>window.removeEventListener('keydown',onKey);
  },[]);
  const reminders = [
    habits.length && completed<habits.length ? {id:'habits',text:'Faltam '+(habits.length-completed)+' hábito(s) para fechar o dia',tab:'Hábitos'} : null,
    todayWater<waterGoal ? {id:'water',text:'Água: '+todayWater.toLocaleString('pt-BR')+' de '+waterGoal.toLocaleString('pt-BR')+' ml',tab:'Alimentação'} : null,
    todaySteps<stepGoal ? {id:'steps',text:'Passos: '+todaySteps.toLocaleString('pt-BR')+' de '+stepGoal.toLocaleString('pt-BR'),tab:'Atividades'} : null,
    !workoutHistory.some(x=>x.date===todayKey()) ? {id:'workout',text:'Nenhum treino registrado hoje',tab:'Treinos'} : null,
  ].filter(Boolean);
  const perkExercises = useMemo(()=>[...new Set([...exclusiveWorkoutPrograms.flatMap(p=>p.sessions.flatMap(s=>s.exercises.map(e=>e.name))),...Object.keys(exerciseImageIds)])].sort((a,b)=>a.localeCompare(b,'pt-BR')),[]);
  const todayCommunityStats = {
    habits: habits.length && completed ? completed+'/'+habits.length : '',
    streak: habitStreak,
    steps: todaySteps,
    workouts: workoutHistory.filter(x=>x.date===todayKey()).length,
    water: todayWater,
    kcal: todayActivityCalories,
    minutes: activityLog.filter(x=>x.date===todayKey()).reduce((sum,x)=>sum+(Number(x.minutes)||0),0),
    weight: latestWeight || undefined,
  };
  const nav = [{label:'Início',icon:Activity},{label:'Hábitos',icon:Target},{label:'Atividades',icon:Footprints},{label:'Treinos',icon:Dumbbell},{label:'Alimentação',icon:Utensils},{label:'Comunidade',icon:Users},{label:'Planos',icon:Sparkles},{label:'Exclusivos',icon:Crown},{label:'Configurações',icon:Settings},{label:'Progresso',icon:TrendingDown}];
  // Marca quando os dados locais mudaram, para decidir no login qual versão
  // (aparelho ou nuvem) é a mais recente. Mudanças vindas da nuvem não marcam.
  const skipLocalStampRef = useRef(true);
  const cloudData = useMemo(() => ({
    habits: habits.map(({id,title,detail,done,doneDate,tag,custom}) => ({id,title,detail,done,doneDate,tag,custom:!!custom})),
    habitLog,
    weightEntries: entries,
    workoutHistory,
    workoutSchedule,
    nutritionProfile,
    foodLog,
    mealPlan,
    waterLog,
    stepGoal,
    stepEntries,
    activityLog,
    bodyMeasurements,
    loadLog,
    challenges,
  }), [habits,habitLog,entries,workoutHistory,workoutSchedule,nutritionProfile,foodLog,mealPlan,waterLog,stepGoal,stepEntries,activityLog,bodyMeasurements,loadLog,challenges]);

  // Só marca quando o conteúdo realmente muda (ajustes automáticos que geram
  // os mesmos dados, como a normalização dos hábitos ao abrir, não contam).
  const lastDataJsonRef = useRef(null);
  useEffect(() => {
    const json = JSON.stringify(cloudData);
    if (lastDataJsonRef.current === null || skipLocalStampRef.current) { lastDataJsonRef.current = json; skipLocalStampRef.current = false; return; }
    if (json === lastDataJsonRef.current) return;
    lastDataJsonRef.current = json;
    try { localStorage.setItem('murcheifit-local-updated-at', String(Date.now())); } catch {}
  }, [cloudData]);

  const emptySnapshot = () => ({
    habits: initialHabits.map(({id,title,detail,tag})=>({id,title,detail,done:false,doneDate:null,tag,custom:false})), habitLog:{},
    weightEntries: [], workoutHistory: [], workoutSchedule: [], nutritionProfile: {},
    foodLog: [], mealPlan: [], waterLog: [], stepGoal: 7000, stepEntries: [], activityLog: [],
    bodyMeasurements: [], loadLog: [], challenges: [],
  });
  const resetPersonalState = () => {
    setHabits(initialHabits); setHabitLog({}); setEntries([]); setWorkoutHistory([]); setWorkoutSchedule([]);
    setNutritionProfile({}); setProfileDraft({}); setFoodLog([]); setMealPlan([]); setWaterLog([]);
    setStepGoal(7000); setStepEntries([]); setActivityLog([]);
    setBodyMeasurements([]); setLoadLog([]); setChallenges([]);
  };
  const applyCloudData = saved => {
    skipLocalStampRef.current = true;
    const today=todayKey();
    if (Array.isArray(saved.habits)) setHabits(saved.habits.map(item=>normalizeHabitDay({...item,icon:initialHabits.find(h=>h.id===item.id)?.icon || Target},today)));
    setHabitLog(saved.habitLog && typeof saved.habitLog==='object' && !Array.isArray(saved.habitLog) ? saved.habitLog : {});
    if (Array.isArray(saved.weightEntries)) setEntries(normalizeWeightEntries(saved.weightEntries));
    if (Array.isArray(saved.workoutHistory)) setWorkoutHistory(saved.workoutHistory);
    if (Array.isArray(saved.workoutSchedule)) setWorkoutSchedule(saved.workoutSchedule);
    if (saved.nutritionProfile && typeof saved.nutritionProfile==='object') {setNutritionProfile(saved.nutritionProfile);setProfileDraft(saved.nutritionProfile);}
    if (Array.isArray(saved.foodLog)) setFoodLog(saved.foodLog);
    if (Array.isArray(saved.mealPlan)) setMealPlan(saved.mealPlan);
    if (Array.isArray(saved.waterLog)) setWaterLog(saved.waterLog);
    if (Number.isFinite(saved.stepGoal)) setStepGoal(saved.stepGoal);
    if (Array.isArray(saved.stepEntries)) setStepEntries(saved.stepEntries);
    if (Array.isArray(saved.activityLog)) setActivityLog(saved.activityLog);
    setBodyMeasurements(Array.isArray(saved.bodyMeasurements) ? saved.bodyMeasurements : []);
    setLoadLog(Array.isArray(saved.loadLog) ? saved.loadLog : []);
    setChallenges(Array.isArray(saved.challenges) ? saved.challenges : []);
  };

  // Ao entrar, recupera os dados da conta. Regras:
  // - dados locais de OUTRA conta nunca são enviados nem exibidos;
  // - se os dados deste aparelho (da mesma conta) foram alterados depois da
  //   última gravação na nuvem (ex.: uso offline), eles são enviados;
  // - caso contrário, a versão da nuvem é aplicada.
  useEffect(() => {
    let cancelled = false;
    if (!authUser?.id || !isSupabaseConfigured) {
      setCloudSyncReady(false);
      setCloudSyncStatus('Entre na sua conta para sincronizar');
      return;
    }
    setCloudSyncReady(false);
    setCloudSyncStatus('Sincronizando seus dados...');
    const localOwner = localStorage.getItem('murcheifit-data-owner');
    const belongsToAnotherAccount = Boolean(localOwner && localOwner !== authUser.id);
    if (belongsToAnotherAccount) resetPersonalState();
    (async () => {
      try {
        const remote = await loadUserAppData(authUser.id);
        if (cancelled) return;
        const localStamp = Number(localStorage.getItem('murcheifit-local-updated-at')) || 0;
        const localIsNewer = !belongsToAnotherAccount && localOwner === authUser.id && remote && localStamp > (remote.updatedAt || 0);
        if (remote?.data && typeof remote.data === 'object' && !localIsNewer) {
          applyCloudData(remote.data);
          setCloudSyncStatus('Dados recuperados da nuvem');
        } else {
          const snapshot = belongsToAnotherAccount ? emptySnapshot() : cloudData;
          await saveUserAppData(authUser.id, snapshot);
          if (!cancelled) setCloudSyncStatus(localIsNewer ? 'Alterações deste aparelho enviadas para a nuvem' : belongsToAnotherAccount ? 'Conta nova preparada com dados separados' : 'Dados deste dispositivo enviados para a nuvem');
        }
        localStorage.setItem('murcheifit-data-owner', authUser.id);
        if (!cancelled) setCloudSyncReady(true);
      } catch(error) {
        if (!cancelled) setCloudSyncStatus('Falha na sincronização: '+(error.message||'verifique a conexão'));
      }
    })();
    return () => {cancelled=true;};
  }, [authUser?.id]);

  // Salva alterações automaticamente depois da primeira recuperação/migração.
  useEffect(() => {
    if (!authUser?.id || !cloudSyncReady) return;
    const timer=window.setTimeout(async () => {
      try {
        await saveUserAppData(authUser.id, cloudData);
        setCloudSyncStatus('Sincronizado agora');
      } catch(error) {
        setCloudSyncStatus('Não foi possível sincronizar: '+(error.message||'verifique a conexão'));
      }
    },900);
    return () => window.clearTimeout(timer);
  }, [authUser?.id,cloudSyncReady,cloudData]);

  // Consulta o plano vigente no servidor sempre que a conta muda.
  useEffect(() => {
    let cancelled=false;
    if (!authUser?.id || !isSupabaseConfigured) { setAccountProfile(old=>old.plan==='Gratuito'?old:{...old,plan:'Gratuito'}); return; }
    (async () => {
      try {
        const {data,error}=await supabase.rpc('get_my_plan');
        if (error) throw error;
        const plan=['Básico','Pro','Ultra'].includes(data)?data:'Gratuito';
        if (!cancelled) setAccountProfile(old=>({...old,plan}));
      } catch {
        // Sem a função no banco (ou offline), o app permanece no Gratuito.
        if (!cancelled) setAccountProfile(old=>({...old,plan:'Gratuito'}));
      }
    })();
    return () => {cancelled=true;};
  }, [authUser?.id]);

  // Apaga os dados pessoais deste navegador e volta ao estado inicial.
  // Deve ser chamada só depois de authUser ser limpo, para que o salvamento
  // automático não envie dados vazios para a nuvem.
  const clearLocalPersonalData = () => {
    personalDataKeys.forEach(key => { try { localStorage.removeItem(key); } catch {} });
    skipLocalStampRef.current = true;
    resetPersonalState(); setActivityWeight('');
  };
  const finishSignedOut = (message) => {
    setCloudSyncReady(false); setAuthUser(null);
    clearLocalPersonalData();
    setAccountProfile(guestProfile); setDeleteConfirmText('');
    sessionStorage.removeItem('murcheifit-guest');
    setAuthMode('login'); setAuthIdentifier(''); setAuthPassword(''); setAuthNotice(''); setAuthScreen('login');
    notify(message);
  };
  const signOutAccount = async () => {
    if (accountActionBusy) return;
    setAccountActionBusy(true);
    try {
      if (isSupabaseConfigured && authUser?.id) {
        // Garante que as últimas alterações estejam na nuvem antes de limpar o aparelho.
        if (cloudSyncReady) {
          const saveError=await saveUserAppData(authUser.id,cloudData).then(()=>null,error=>error);
          if (saveError && !window.confirm('Não foi possível salvar suas últimas alterações na nuvem. Se sair agora, elas serão perdidas neste aparelho. Deseja sair mesmo assim?')) return;
        } else if (!window.confirm('Seus dados ainda não foram sincronizados com a nuvem. Se sair agora, as alterações feitas neste aparelho serão perdidas. Deseja sair mesmo assim?')) return;
        const {error}=await supabase.auth.signOut();
        if (error) throw error;
      }
      finishSignedOut('Você saiu da sua conta e os dados deste aparelho foram removidos.');
    } catch(error) {
      notify(error.message || 'Não foi possível sair da conta. Tente novamente.');
    } finally { setAccountActionBusy(false); }
  };
  const deleteAccount = async () => {
    if (accountActionBusy || deleteConfirmText.trim().toUpperCase()!=='EXCLUIR' || !authUser?.id) return;
    if (!window.confirm('Excluir sua conta apaga definitivamente seu login e todos os seus registros na nuvem. Essa ação não pode ser desfeita. Continuar?')) return;
    setAccountActionBusy(true);
    try {
      const {data,error}=await supabase.functions.invoke('delete-account',{method:'POST'});
      if (error || !data?.deleted) throw error || new Error('Resposta inesperada do servidor.');
      await supabase.auth.signOut({scope:'local'}).catch(()=>{});
      setSavedLoginAccounts(current=>{const identifier=(authUser.email||authUser.phone||'').toLowerCase();const next=current.filter(item=>item.identifier.toLowerCase()!==identifier);localStorage.setItem('murcheifit-login-accounts',JSON.stringify(next));return next;});
      finishSignedOut('Sua conta e seus dados foram excluídos.');
    } catch {
      notify('Não foi possível excluir a conta agora. Tente novamente mais tarde ou fale com o suporte.');
    } finally { setAccountActionBusy(false); }
  };
  const clearGuestData = () => {
    if (!window.confirm('Apagar todos os registros salvos neste aparelho (hábitos, peso, treinos, alimentação e atividades)? Essa ação não pode ser desfeita.')) return;
    clearLocalPersonalData();
    notify('Os dados deste aparelho foram apagados.');
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-mark"><Leaf size={22}/></span><span>murchei<span className="brand-light">fit</span><small>LEVEZA NO SEU RITMO</small></span></a>
      <div className="side-label">MENU PRINCIPAL</div>
      <nav>{nav.map(({label,icon:Icon})=><button key={label} className={activeTab===label?'nav-item active':'nav-item'} onClick={()=>setActiveTab(label)}><Icon size={19}/>{label}{activeTab===label&&<span className="nav-dot"/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="help-icon"><CircleHelp size={20}/></div><strong>Um dia de cada vez.</strong><p>Pequenas escolhas criam grandes mudanças.</p><button onClick={()=>setActiveTab('Comunidade')}>Ver a comunidade <ArrowRight size={14}/></button></div>
      <button className="profile profile-button" onClick={()=>setActiveTab("Configurações")}><div className="avatar">{(accountProfile.name||'M').charAt(0).toUpperCase()}</div><div><strong>{accountProfile.name || "Minha jornada"}</strong><PlanBadge plan={accountProfile.plan || "Gratuito"} size="sm"/></div><ChevronDown size={16}/></button>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="breadcrumb">Meu espaço <span>/</span> <b>{activeTab}</b></div><div className="top-actions"><span className="today"><CalendarDays size={16}/> {new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'long'})}</span><div className="notif-wrap"><button className="icon-btn" aria-label={'Lembretes do dia'+(reminders.length?' ('+reminders.length+')':'')} aria-expanded={notifOpen} onClick={()=>setNotifOpen(o=>!o)}><Bell size={19}/>{reminders.length>0&&<i/>}</button>{notifOpen&&<div className="notif-panel" role="dialog" aria-label="Lembretes do dia"><strong>Lembretes de hoje</strong>{reminders.length?reminders.map(r=><button key={r.id} onClick={()=>{setActiveTab(r.tab);setNotifOpen(false);}}>{r.text}<ArrowRight size={13}/></button>):<p>🎉 Tudo em dia! Que tal postar seu resultado na comunidade?</p>}<button className="notif-community" onClick={()=>{setActiveTab('Comunidade');setNotifOpen(false);}}><Users size={14}/> Ver a comunidade</button></div>}</div><button className="avatar small top-avatar" onClick={()=>setActiveTab('Configurações')} aria-label="Abrir configurações da conta">{(accountProfile.name||'M').charAt(0).toUpperCase()}</button></div></header>
      <div className="tab-view" key={activeTab}>
      {activeTab==='Exclusivos' ? <section className="subpage perks-page-wrap"><Suspense fallback={<div className="card cm-skeleton" aria-busy="true"><span/><span/><span/></div>}><PlanPerks plan={accountProfile.plan} loggedIn={Boolean(authUser)} today={todayKey()} accountName={accountProfile.name}
        data={{habitLog,workoutHistory,activityLog,waterLog,foodLog,stepEntries,weightEntries:entries,nutritionProfile,bodyMeasurements}} waterGoal={waterGoal} targets={nutritionTargets}
        onPlans={()=>setActiveTab('Planos')} onGoMeals={()=>setActiveTab('Alimentação')} notify={notify} celebrate={celebrate} theme={appTheme} setTheme={setAppTheme}
        measurements={bodyMeasurements} setMeasurements={setBodyMeasurements} loadLog={loadLog} setLoadLog={setLoadLog} challenges={challenges} setChallenges={setChallenges}
        exercises={perkExercises} mealPlan={mealPlan} recipes={mealSuggestions}
        coachInput={{today:todayKey(),workoutHistory,activityLog,targets:nutritionTargets,eatenToday:caloriesToday,waterToday:todayWater,waterGoal,stepsToday:todaySteps,stepGoal,habitsPending:habits.length-completed}}/></Suspense></section> : activeTab==='Comunidade' ? <section className="subpage community-page"><Suspense fallback={<div className="card cm-skeleton" aria-busy="true"><span/><span/><span/></div>}><Community authUser={authUser} configured={isSupabaseConfigured} plan={accountProfile.plan} accountName={accountProfile.name} todayStats={todayCommunityStats} notify={notify} onLogin={()=>{setAuthScreen('login');setAuthMode('login');}}/></Suspense></section> : activeTab==='Configurações' ? <section className="subpage settings-page">
        <div className="eyebrow"><Settings size={15}/> CENTRAL DO APLICATIVO</div><h1>Configurações <span>do MurcheiFit.</span></h1>
        <p className="sub-intro">Gerencie sua conta, personalize o aplicativo e consulte informações importantes.</p>
        <div className="settings-grid">
          <button className="settings-tile" onClick={()=>setSettingsSection('temas')}><span><Palette/></span><strong>Temas do aplicativo</strong><small>Escolha as cores e a aparência</small><ArrowRight/></button>
          <button className="settings-tile" onClick={()=>setSettingsSection('conta')}><span><UserRound/></span><strong>Conta utilizada</strong><small>{accountProfile.email || accountProfile.phone || 'Conta de visitante'}</small><ArrowRight/></button>
          <button className="settings-tile" onClick={()=>setActiveTab('Planos')}><span><Crown/></span><strong>Planos</strong><small className="tile-badge">Plano atual: <PlanBadge plan={accountProfile.plan || 'Gratuito'} size="sm"/></small><ArrowRight/></button>
          <button className="settings-tile" onClick={()=>setSettingsSection('sobre')}><span><Info/></span><strong>Sobre o aplicativo</strong><small>Criação, versão e direitos</small><ArrowRight/></button>
          <button className="settings-tile" onClick={()=>setSettingsSection('privacidade')}><span><ShieldCheck/></span><strong>Privacidade e segurança</strong><small>Dados, proteção e políticas</small><ArrowRight/></button>
        </div>
        {settingsSection==='temas' ? <div className="panel settings-detail"><div className="panel-heading"><div><span className="eyebrow">PERSONALIZAÇÃO</span><h3>Temas do aplicativo</h3></div><Palette/></div><p>Escolha a aparência que combina com você. A alteração é aplicada imediatamente e fica salva neste dispositivo.</p><div className="theme-options"><button type="button" className={'theme-option '+(appTheme==='day'?'chosen':'')} onClick={()=>setAppTheme('day')}><span className="theme-swatch day-swatch"><i/><i/><i/></span><span className="theme-option-copy"><strong>Tema claro</strong><small>Visual claro, suave e confortável durante o dia.</small></span>{appTheme==='day'&&<Check className="theme-check" size={20}/>}</button><button type="button" className={'theme-option '+(appTheme==='night'?'chosen':'')} onClick={()=>setAppTheme('night')}><span className="theme-swatch night-swatch"><i/><i/><i/></span><span className="theme-option-copy"><strong>Tema noturno</strong><small>Fundo escuro com detalhes roxos e laranja.</small></span>{appTheme==='night'&&<Check className="theme-check" size={20}/>}</button><button type="button" className={'theme-option '+(appTheme==='aurora'?'chosen':'')} onClick={()=>setAppTheme('aurora')}><span className="theme-swatch aurora-swatch"><i/><i/><i/></span><span className="theme-option-copy"><strong>Tema aurora</strong><small>Tons verde-água e azul para uma experiência diferente.</small></span>{appTheme==='aurora'&&<Check className="theme-check" size={20}/>}</button>{[['neon','Tema Neon','Rosa e ciano vibrantes.','Pro'],['gold','Tema Ouro','Preto e dourado premium.','Ultra']].map(([id,name,desc,need])=>{const ok=themeAllowed(id,accountProfile.plan,Boolean(authUser));return <button key={id} type="button" className={'theme-option '+(appTheme===id?'chosen':'')+(ok?'':' theme-locked')} onClick={()=>{if(ok)setAppTheme(id);else{notify(name+' é exclusivo do plano '+need+'.');setActiveTab('Exclusivos');}}}><span className={'theme-swatch '+id+'-swatch'}><i/><i/><i/></span><span className="theme-option-copy"><strong>{name} <PlanBadge plan={need} size="sm" showLabel={false}/></strong><small>{ok?desc:'Exclusivo do plano '+need+'.'}</small></span>{appTheme===id&&ok?<Check className="theme-check" size={20}/>:!ok&&<Lock className="theme-check" size={18}/>}</button>;})}</div><div className="theme-tip"><Sparkles size={18}/><p><strong>Personalize quando quiser.</strong> Você pode voltar a esta aba e trocar de tema a qualquer momento.</p></div></div>  : settingsSection==='principal' ? <div className="settings-note"><ShieldCheck size={18}/><p><strong>Sincronização da sua conta.</strong><br/>{authUser ? cloudSyncStatus : "Entre na sua conta para sincronizar seus registros com segurança."} Os dados pessoais são separados por usuário e protegidos pelas políticas de acesso do banco.</p></div> :
        settingsSection==='conta' ? <div className="panel settings-detail"><div className="panel-heading"><div><span className="eyebrow">PERFIL</span><h3>Conta utilizada</h3></div><UserRound/></div><div className="account-summary"><div className="avatar">{(accountProfile.name||'M').charAt(0).toUpperCase()}</div><div><strong>{accountProfile.name || 'Visitante'}</strong><small>{accountProfile.email || accountProfile.phone || 'Nenhum contato vinculado'}</small><PlanBadge plan={accountProfile.plan || 'Gratuito'} size="sm"/></div></div>
          {authUser ? <>
            <button className="settings-text-button" disabled={accountActionBusy} onClick={signOutAccount}>{accountActionBusy?'Aguarde...':'Sair da conta'}</button>
            <p className="activity-hint">Ao sair, seus registros continuam salvos na sua conta e são removidos deste aparelho.</p>
            <div className="danger-zone"><strong><Trash2 size={15}/> Excluir conta</strong><p>Apaga definitivamente seu login e todos os seus registros (hábitos, peso, treinos, alimentação, atividades e assinaturas vinculadas). Essa ação não pode ser desfeita.</p><label htmlFor="delete-confirm">Digite EXCLUIR para confirmar</label><input id="delete-confirm" value={deleteConfirmText} onChange={e=>setDeleteConfirmText(e.target.value)} autoComplete="off" placeholder="EXCLUIR"/><button type="button" className="danger-button" disabled={accountActionBusy || deleteConfirmText.trim().toUpperCase()!=='EXCLUIR'} onClick={deleteAccount}>Excluir minha conta definitivamente</button></div>
          </> : <>
            <button className="primary-small" onClick={()=>{setAuthScreen('login');setAuthMode('login');}}>Entrar ou criar conta <LogIn size={15}/></button>
            <p className="activity-hint">No modo visitante, seus registros ficam apenas neste aparelho.</p>
            <button className="settings-text-button" onClick={clearGuestData}>Apagar dados deste aparelho</button>
          </>}
        </div> :
        settingsSection==='sobre' ? <div className="panel settings-detail"><div className="panel-heading"><div><span className="eyebrow">IDENTIDADE</span><h3>Sobre o MurcheiFit</h3></div><Info/></div><p>MurcheiFit é um aplicativo de bem-estar, hábitos, alimentação e atividade física, criado para ajudar pessoas a organizar sua rotina e acompanhar sua evolução.</p><p><strong>Criação e desenvolvimento:</strong> projeto independente MurcheiFit, desenvolvido por seu criador no repositório oi-welcome-hub.</p><p><strong>Direitos autorais:</strong> © 2026 MurcheiFit. Os elementos originais do aplicativo são protegidos por direitos autorais. Marcas, bibliotecas e imagens de terceiros pertencem aos respectivos titulares.</p><p><strong>Versão:</strong> 1.1 · <strong>Plataforma:</strong> aplicativo web instalável (PWA), preparado para Android.</p><p className="activity-hint">O nome legal do responsável, CNPJ e endereço de contato devem ser preenchidos pelo proprietário antes da publicação comercial.</p></div> :
        <div className="panel settings-detail"><div className="panel-heading"><div><span className="eyebrow">SEUS DIREITOS</span><h3>Privacidade e segurança</h3></div><ShieldCheck/></div><p>Hábitos, peso, treinos, alimentação, hidratação, passos e atividades podem ser sincronizados com a conta autenticada no Supabase. O acesso aos registros é limitado ao próprio usuário por políticas de segurança no banco (RLS).</p><p><strong>Senhas:</strong> as senhas são gerenciadas pelo Supabase Auth e não são armazenadas nos registros de dados do aplicativo.</p><p><strong>LGPD:</strong> antes do lançamento, publique uma política completa com identificação do controlador, finalidade e base legal do tratamento, compartilhamentos, retenção, direitos do titular e canal para solicitações.</p><div className="legal-links"><button onClick={()=>setLegalSection(legalSection==='privacy'?'':'privacy')}><FileText size={16}/> Política de privacidade <ChevronDown size={15}/></button>{legalSection==='privacy'&&<p>Tratamos dados de conta (nome, e-mail ou telefone) e dados de saúde que você registra (peso, hábitos, alimentação, atividades e treinos) apenas para o funcionamento do app, com seu consentimento. Os dados ficam no Supabase com acesso restrito à sua conta; não vendemos dados nem usamos para publicidade. Você pode excluir sua conta e todos os dados em Configurações → Conta utilizada. <a href={import.meta.env.BASE_URL+'privacidade.html'} target="_blank" rel="noreferrer">Ler a política completa</a>.</p>}<button onClick={()=>setLegalSection(legalSection==='terms'?'':'terms')}><FileText size={16}/> Termos de uso <ChevronDown size={15}/></button>{legalSection==='terms'&&<p>O MurcheiFit oferece ferramentas informativas de organização e bem-estar, não substitui orientação médica, nutricional ou profissional de educação física. O usuário deve utilizar os recursos de forma responsável e respeitar as leis aplicáveis.</p>}</div><p className="activity-hint">Antes da publicação comercial, preencha os dados do controlador na página de privacidade e faça uma revisão jurídica.</p></div>}
      </section> : activeTab==='Início' ? <>
        <section className="welcome-row"><div><div className="eyebrow"><Sparkles size={15}/> SEU ESPAÇO DE BEM-ESTAR</div><h1>Oi! Que bom ter você <span>por aqui.</span></h1><p>Seu progresso não precisa ser perfeito. Só precisa ser seu. 💚</p></div><div className="date-pill"><span>HOJE É UM BOM DIA</span><strong>para recomeçar</strong><Leaf size={26}/></div></section>
        <section className="hero-card"><div className="hero-copy"><span className="hero-kicker"><Flame size={15}/> SUA JORNADA, SEU TEMPO</span><h2>O segredo é continuar,<br/>mesmo que <em>devagar.</em></h2><p>Cuide dos seus hábitos, celebre suas pequenas vitórias e construa uma rotina que faz sentido para você.</p><button className="hero-btn" onClick={()=>setActiveTab('Hábitos')}>Ver meus hábitos <ArrowRight size={17}/></button></div><div className="hero-art"><div className="sun-shape"/><div className="plant plant-one">✳</div><div className="plant plant-two">✦</div><div className="art-card"><span>LEMBRETE DO DIA</span><strong>Você já está<br/>fazendo acontecer.</strong><Heart size={19} fill="currentColor"/></div><div className="art-circle">♡</div></div></section>
        <div className="section-heading"><div><span className="eyebrow">SEU DIA EM EQUILÍBRIO</span><h2>Seu resumo de hoje</h2></div><button className="text-btn" onClick={()=>setActiveTab('Progresso')}>Ver progresso <ArrowRight size={15}/></button></div>
        <section className="stats-grid">
          <article className="stat-card progress-stat"><div className="stat-top"><span>Hábitos concluídos</span><span className="stat-icon mint"><Check size={18}/></span></div><div className="stat-value"><CountUp value={completed}/><small> / {habits.length}</small></div><div className="progress-track"><span style={{width:progress+'%'}}/></div><div className="stat-foot"><b>{progress}%</b> do seu dia concluído</div></article>
          <article className="stat-card"><div className="stat-top"><span>Sequência atual</span><span className="stat-icon peach"><Flame size={18}/></span></div><div className="stat-value"><CountUp value={habitStreak}/> <small>{habitStreak===1?'dia':'dias'}</small></div><div className="stat-foot"><span className="positive"><Flame size={14}/> {habitStreak?'Recorde: '+bestHabitStreak+(bestHabitStreak===1?' dia':' dias'):'Conclua um hábito hoje para começar'}</span></div></article>
          <article className="stat-card"><div className="stat-top"><span>Último peso registrado</span><span className="stat-icon lilac"><Scale size={18}/></span></div><div className="stat-value">{latestWeight ? latestWeight.toLocaleString('pt-BR') : '—'} <small>{latestWeight?'kg':'kg'}</small></div><div className="stat-foot"><button className="inline-action" onClick={()=>setShowWeight(true)}>{latestWeight?'Atualizar registro':'Adicionar registro'} <Plus size={13}/></button></div></article>
        </section>
        <section className="lower-grid"><div className="panel habits-panel"><div className="panel-heading"><div><span className="eyebrow">PASSO A PASSO</span><h3>Seus hábitos de hoje</h3></div><button className="round-arrow" onClick={()=>setActiveTab('Hábitos')}><ArrowRight size={17}/></button></div><div className="habit-list">{habits.map(({id,title,detail,icon:Icon,done,tag})=><button className={'habit-row '+(done?'habit-done':'')} key={id} onClick={()=>toggleHabit(id)}><span className="habit-icon"><Icon size={19}/></span><span className="habit-text"><strong>{title}</strong><small>{detail}</small></span><span className="habit-tag">{tag}</span><span className={'check-circle '+(done?'checked':'')}>{done&&<Check size={14}/>}</span></button>)}</div><button className="all-habits" onClick={()=>setActiveTab('Hábitos')}>Ver todos os hábitos <ArrowRight size={15}/></button></div>
        <div className="panel week-panel"><div className="panel-heading"><div><span className="eyebrow">CONSISTÊNCIA É TUDO</span><h3>Movimento da semana</h3></div><span className="week-badge"><Activity size={14}/> Esta semana</span></div><div className="week-chart">{movementWeek.map(day=><div className="day-column" key={day.date} title={day.short+': '+day.minutes+' min de atividade'+(day.workouts?' · '+day.workouts+(day.workouts>1?' treinos':' treino'):'')}><div className="bar-wrap"><div className={'bar '+(day.isToday?'bar-highlight':'')} style={{height:(day.minutes?Math.max(8,day.minutes/movementMax*100):0)+'%'}}>{day.workouts>0&&<span>✓</span>}</div></div><small>{day.label}</small></div>)}</div><div className="week-note"><span className="note-icon"><Trophy size={16}/></span><p>{movementActiveDays?<><strong>{movementTotalMinutes} min de atividade em {movementActiveDays} {movementActiveDays>1?'dias':'dia'}.</strong><br/>Barras mostram minutos registrados; ✓ indica treino concluído.</>:<><strong>Nenhuma atividade registrada nesta semana.</strong><br/>Registre caminhadas, treinos e outras atividades para ver seu ritmo aqui.</>}</p></div></div></section>
      </> : activeTab==='Atividades' ? <section className="subpage activity-page">
        <div className="eyebrow"><Footprints size={15}/> MOVIMENTO NO SEU RITMO</div>
        <h1>Cada passo <span>conta.</span></h1>
        <p className="sub-intro">Registre seus passos, caminhadas e pedaladas. Acompanhe o que você fez hoje e celebre a constância.</p>
        <div className="activity-stats">
          <article className="stat-card calorie-stat"><div className="stat-top"><span>Calorias em atividades</span><span className="stat-icon peach"><Flame size={18}/></span></div><div className="stat-value">{todayActivityCalories.toLocaleString('pt-BR')} <small>kcal</small></div><div className="stat-foot">Gasto estimado nos exercícios de hoje</div></article>
          <article className="stat-card step-card"><div className="stat-top"><span>Passos de hoje</span><span className="stat-icon mint"><Footprints size={18}/></span></div><div className="stat-value"><CountUp value={todaySteps}/> <small>passos</small></div><div className="progress-track"><span style={{width:Math.min(100,todaySteps/stepGoal*100)+'%'}}/></div><div className="stat-foot">{Math.round(todaySteps/stepGoal*100)}% da meta diária</div></article>
          <article className="stat-card"><div className="stat-top"><span>Tempo em movimento</span><span className="stat-icon peach"><Clock3 size={18}/></span></div><div className="stat-value">{todayActiveMinutes} <small>min</small></div><div className="stat-foot">Atividades registradas hoje</div></article>
          <article className="stat-card"><div className="stat-top"><span>Distância registrada</span><span className="stat-icon lilac"><Route size={18}/></span></div><div className="stat-value">{todayDistance.toLocaleString('pt-BR',{maximumFractionDigits:1})} <small>km</small></div><div className="stat-foot">Soma das atividades de hoje</div></article>
        </div>
        <div className="panel step-panel">
          <div className="panel-heading"><div><span className="eyebrow">SUA META DIÁRIA</span><h3>Passos que viram conquista</h3></div><span className="week-badge"><Target size={14}/> Meta</span></div>
          <label className="activity-label" htmlFor="step-goal">Meta de passos por dia</label>
          <div className="step-goal-row"><input id="step-goal" type="number" min="500" max="50000" step="500" value={stepGoal} onChange={e=>setStepGoal(Math.max(500,Math.min(50000,Number(e.target.value)||500)))}/><span>passos</span></div>
          <form className="step-entry-form" onSubmit={addSteps}><label className="activity-label" htmlFor="step-count">Adicionar passos feitos hoje</label><div className="activity-form-row"><input id="step-count" type="number" min="1" max="100000" placeholder="Ex.: 2500" value={stepInput} onChange={e=>setStepInput(e.target.value)} required/><button className="primary-small" type="submit"><Plus size={15}/> Registrar</button></div></form>
          <p className="activity-hint">Você pode registrar os passos manualmente. A contagem automática depende de integração com sensores ou aplicativos de saúde, ainda não disponível.</p>
        </div>
        <div className="panel activity-breakdown"><div className="panel-heading"><div><span className="eyebrow">GASTO ESTIMADO POR MODALIDADE</span><h3>Onde você se movimentou</h3></div><span className="week-badge"><Flame size={14}/> kcal</span></div><div className="calorie-breakdown">{caloriesByType.map(item=><div className="calorie-breakdown-row" key={item.type}><span>{item.type}</span><strong>{item.calories.toLocaleString('pt-BR')} kcal</strong></div>)}</div><p className="activity-hint">Estimativas calculadas por MET, duração e peso informado. O gasto real varia conforme intensidade, condicionamento e características individuais.</p></div>
        <div className="panel activity-form-panel">
          <div className="panel-heading"><div><span className="eyebrow">ESCOLHA UMA DAS QUATRO ATIVIDADES</span><h3>Registrar atividade</h3></div><span className="week-badge"><Activity size={14}/> Hoje</span></div>
          <form onSubmit={addActivity}>
            <div className="activity-type-grid">
              <button type="button" className={activityType==='Academia'?'activity-type selected':'activity-type'} onClick={()=>setActivityType('Academia')}><Dumbbell size={19}/><strong>Academia</strong></button>
              <button type="button" className={activityType==='Corrida'?'activity-type selected':'activity-type'} onClick={()=>setActivityType('Corrida')}><Activity size={19}/><strong>Corrida</strong></button>
              <button type="button" className={activityType==='Bicicleta'?'activity-type selected':'activity-type'} onClick={()=>setActivityType('Bicicleta')}><Bike size={19}/><strong>Bike</strong></button>
              <button type="button" className={activityType==='Caminhada'?'activity-type selected':'activity-type'} onClick={()=>setActivityType('Caminhada')}><Footprints size={19}/><strong>Caminhada</strong></button>
            </div>
            <div className="activity-fields"><div><label className="activity-label" htmlFor="activity-weight">Seu peso para estimar calorias (kg)</label><input id="activity-weight" inputMode="decimal" placeholder="Ex.: 70" value={activityWeight} onChange={e=>setActivityWeight(e.target.value)} required/></div><div><label className="activity-label" htmlFor="activity-minutes">Duração (minutos)</label><input id="activity-minutes" type="number" min="1" max="1440" value={activityMinutes} onChange={e=>setActivityMinutes(e.target.value)} required/></div><div><label className="activity-label" htmlFor="activity-distance">Distância (km, opcional)</label><input id="activity-distance" inputMode="decimal" placeholder="Ex.: 3,5" value={activityDistance} onChange={e=>setActivityDistance(e.target.value)}/></div></div>
            <label className="activity-label" htmlFor="activity-note">Observação (opcional)</label><input id="activity-note" maxLength="80" placeholder="Como foi sua atividade?" value={activityNote} onChange={e=>setActivityNote(e.target.value)}/>
            <button className="submit-btn activity-submit" type="submit"><Plus size={16}/> Salvar atividade</button>
          </form>
        </div>
        <div className="panel activity-history"><div className="panel-heading"><div><span className="eyebrow">SEU HISTÓRICO</span><h3>Atividades registradas hoje</h3></div><span className="week-badge">{todayActivities.length} registros</span></div>
          {todayActivities.length ? todayActivities.map(item=><div className="activity-history-row" key={item.id}><span className="activity-history-icon">{item.type==='Bicicleta'?<Bike size={18}/>:item.type==='Caminhada'?<Footprints size={18}/>:item.type==='Academia'?<Dumbbell size={18}/>:<Activity size={18}/>}</span><div><strong>{item.type}</strong><small>{item.minutes} min · {item.distance?item.distance.toLocaleString('pt-BR')+' km':'distância não informada'} · {Number(item.calories)||estimateCalories(item.type,item.minutes,Number(item.weightKg)||Number(activityWeight)||70)} kcal estimadas{item.note?' · '+item.note:''}</small></div><button type="button" onClick={()=>removeActivity(item.id)} aria-label="Remover atividade"><Trash2 size={15}/></button></div>) : <div className="diary-empty"><Activity size={22}/><strong>Sua primeira atividade começa aqui.</strong><span>Registre uma caminhada ou pedalada para acompanhar sua evolução.</span></div>}
          <p className="activity-hint">Os dados ficam salvos neste navegador. Distâncias e passos são informados manualmente; o app não rastreia GPS. Calorias são estimativas, não medições.</p>
        </div>
        <p className="workout-disclaimer">Comece de forma confortável, respeite seus limites e aumente o ritmo gradualmente. Interrompa a atividade se sentir dor, tontura ou mal-estar. Se tiver condições de saúde ou dúvidas sobre a prática, procure orientação profissional.</p>
      </section> : activeTab==='Alimentação' ? <section className="subpage nutrition-page">
        <div className="eyebrow"><Utensils size={15}/> ALIMENTAÇÃO COM EQUILÍBRIO</div>
        <h1>Boas escolhas, <span>sem complicação.</span></h1>
        <p className="sub-intro">Explore ideias de refeições, veja estimativas de calorias por porção e registre o que comeu ao longo do dia.</p>
        <div className="calorie-summary panel">
          <div><span className="eyebrow">CONSUMO REGISTRADO HOJE</span><div className="calorie-total">{caloriesToday.toLocaleString('pt-BR')} <small>kcal</small></div><p>{todayMeals.length} {todayMeals.length===1?'item registrado':'itens registrados'} hoje</p></div>
          <span className="calorie-icon"><Flame size={25}/></span>
        </div>
        <div className="nutrition-disclaimer"><Heart size={16}/><p>As calorias são estimativas e variam conforme marcas, preparo e tamanho das porções. As metas exibidas são estimativas de referência (equação de Mifflin-St Jeor) e não substituem a orientação de um nutricionista.</p></div>
        {nutritionTargets?<div className="panel nutrition-targets">
          <div className="panel-heading"><div><span className="eyebrow">SUA META ESTIMADA</span><h3>{nutritionProfile.goal==='Emagrecer'?'Déficit leve para emagrecer':nutritionProfile.goal==='Ganhar massa'?'Superávit leve para ganhar massa':'Equilíbrio do dia'}</h3></div><span className="week-badge"><Target size={14}/> {nutritionTargets.calories.toLocaleString('pt-BR')} kcal/dia</span></div>
          <div className="target-ring-row"><div className={'target-ring'+(caloriesToday>nutritionTargets.calories?' over':'')} style={{'--pct':Math.min(100,caloriesToday/nutritionTargets.calories*100)+'%'}}><div><strong><CountUp value={Math.max(0,nutritionTargets.calories-caloriesToday)}/></strong><small>{caloriesToday>nutritionTargets.calories?'kcal acima':'kcal restantes'}</small></div></div>
          <div className="macro-targets">{[['Proteína',nutritionTargets.protein,todayMeals.reduce((n,m)=>n+(Number(m.protein)||0),0),'protein'],['Carboidratos',nutritionTargets.carbs,todayMeals.reduce((n,m)=>n+(Number(m.carbs)||0),0),'carbs'],['Gorduras',nutritionTargets.fat,todayMeals.reduce((n,m)=>n+(Number(m.fat)||0),0),'fat']].map(([label,goal,eaten,key])=><div className={'macro-target macro-'+key} key={key}><div><span>{label}</span><b>{Math.round(eaten)} / {goal} g</b></div><div className="macro-bar"><i style={{width:Math.min(100,goal?eaten/goal*100:0)+'%'}}/></div></div>)}
          <p className="activity-hint">Gasto basal ≈ {nutritionTargets.bmr.toLocaleString('pt-BR')} kcal · gasto diário estimado ≈ {nutritionTargets.tdee.toLocaleString('pt-BR')} kcal. Registros manuais não informam macronutrientes. Meta de água: {waterGoal.toLocaleString('pt-BR')} ml.</p></div></div>
        </div>:<div className="panel nutrition-targets nutrition-targets-empty"><Target size={20}/><div><strong>Descubra sua meta diária</strong><p>Preencha seu perfil alimentar abaixo para ver uma estimativa de calorias, proteínas, carboidratos, gorduras e água.</p></div></div>}
        <div className="panel nutrition-profile">
          <div className="panel-heading"><div><span className="eyebrow">PERSONALIZE SEU CONTEXTO</span><h3>Meu perfil alimentar</h3></div><span className="week-badge">{profileReady?'Perfil salvo':'Preencha seus dados'}</span></div>
          <p className="profile-intro">Informe seus dados para deixar seu contexto registrado e facilitar uma orientação nutricional mais adequada.</p>
          <form className="nutrition-profile-form" onSubmit={saveNutritionProfile}>
            <div><label htmlFor="nutrition-age">Idade (anos)</label><input id="nutrition-age" type="number" min="18" max="100" placeholder="Ex.: 30" value={profileDraft.age||''} onChange={e=>setProfileDraft(old=>({...old,age:e.target.value}))} required/></div>
            <div><label htmlFor="nutrition-height">Altura (cm)</label><input id="nutrition-height" type="number" min="100" max="230" placeholder="Ex.: 170" value={profileDraft.height||''} onChange={e=>setProfileDraft(old=>({...old,height:e.target.value}))} required/></div>
            <div><label htmlFor="nutrition-weight">Peso (kg)</label><input id="nutrition-weight" inputMode="decimal" placeholder="Ex.: 72,5" value={profileDraft.weight||''} onChange={e=>setProfileDraft(old=>({...old,weight:e.target.value}))} required/></div>
            <div><label htmlFor="nutrition-sex">Sexo biológico (para o cálculo)</label><select id="nutrition-sex" value={profileDraft.sex||''} onChange={e=>setProfileDraft(old=>({...old,sex:e.target.value}))}><option value="">Prefiro não informar</option><option value="Feminino">Feminino</option><option value="Masculino">Masculino</option></select></div>
            <div><label htmlFor="nutrition-activity">Nível de atividade</label><select id="nutrition-activity" value={profileDraft.activity||''} onChange={e=>setProfileDraft(old=>({...old,activity:e.target.value}))} required><option value="">Selecione</option><option value="Baixo">Baixo — rotina mais sentada</option><option value="Leve">Leve — movimento ocasional</option><option value="Moderado">Moderado — exercícios regulares</option><option value="Alto">Alto — treinos frequentes</option></select></div>
            <div className="profile-goal"><label htmlFor="nutrition-goal">Objetivo</label><select id="nutrition-goal" value={profileDraft.goal||''} onChange={e=>setProfileDraft(old=>({...old,goal:e.target.value}))} required><option value="">Selecione</option><option value="Emagrecer">Emagrecer</option><option value="Manter">Manter o peso</option><option value="Ganhar massa">Ganhar massa muscular</option><option value="Melhorar hábitos">Melhorar hábitos</option></select></div>
            <button className="primary-small profile-save" type="submit"><Check size={15}/> Salvar perfil</button>
          </form>
          {profileReady&&<p className="profile-saved-note">Perfil registrado: {nutritionProfile.age} anos · {nutritionProfile.height} cm · {nutritionProfile.weight} kg · atividade {nutritionProfile.activity.toLowerCase()} · objetivo: {nutritionProfile.goal.toLowerCase()}.</p>}
          <p className="activity-hint">{authUser?'Seus dados ficam salvos na sua conta e sincronizados entre aparelhos.':'No modo visitante, seus dados ficam salvos somente neste aparelho.'} A meta estimada não é uma dieta nem uma prescrição de porções. Para ajustar quantidades ao seu corpo, rotina e saúde com segurança, procure um nutricionista. Para menores de 18 anos, as porções devem ser orientadas por profissional.</p>
        </div>
        <div className="panel meal-library">
          <div className="panel-heading"><div><span className="eyebrow">IDEIAS PARA SUAS REFEIÇÕES</span><h3>Escolha o que combina com você</h3></div></div>
          <input className="meal-search" type="search" value={mealSearch} onChange={e=>setMealSearch(e.target.value)} placeholder="Pesquisar refeição ou alimento..." aria-label="Pesquisar refeição ou alimento"/>
          <div className="meal-categories">{mealCategories.map(category=><button key={category} className={mealCategory===category?'meal-category active':'meal-category'} onClick={()=>setMealCategory(category)}>{category}</button>)}</div>
          <div className="meal-grid">{mealSuggestions.filter(meal=>(mealCategory==='Todas'||meal.category===mealCategory)&&(!mealSearch.trim()||(meal.name+' '+meal.ingredients.map(x=>x[0]).join(' ')).toLocaleLowerCase('pt-BR').includes(mealSearch.toLocaleLowerCase('pt-BR')))).map(meal=><article className="meal-card" key={meal.id}><button type="button" className="meal-photo-button" onClick={()=>setSelectedMedia({src:meal.image,title:meal.name,caption:meal.category+' · imagem ilustrativa'})} aria-label={'Ampliar imagem de '+meal.name}><img className="meal-photo" src={meal.image} alt={meal.name} loading="lazy"/><span>Ver foto <span aria-hidden="true">↗</span></span></button><div className="meal-card-top"><span className="meal-category-label">{meal.category}</span><strong>{meal.calories} <small>kcal*</small></strong></div><h4>{meal.name}</h4><p>{meal.detail}</p><div className="meal-ingredients"><strong>Quantidade de cada alimento</strong>{meal.ingredients.map(([ingredient,grams])=><div key={ingredient}><span>{ingredient}</span><b>{grams} g</b></div>)}</div><div className="meal-macros"><span><b>{meal.protein}g</b> proteína</span><span><b>{meal.carbs}g</b> carboidratos</span><span><b>{meal.fat}g</b> gorduras</span></div><div className="meal-card-bottom"><span>{meal.portion}</span><button onClick={()=>addMeal(meal)} aria-label={'Adicionar '+meal.name}><Plus size={16}/> Adicionar</button></div></article>)}</div>
          {!mealSuggestions.some(meal=>(mealCategory==='Todas'||meal.category===mealCategory)&&(!mealSearch.trim()||(meal.name+' '+meal.ingredients.map(x=>x[0]).join(' ')).toLocaleLowerCase('pt-BR').includes(mealSearch.toLocaleLowerCase('pt-BR'))))&&<p className="activity-hint">Nenhuma refeição encontrada. Tente outro alimento ou termo.</p>}
          <p className="activity-hint">* Calorias e macronutrientes são estimativas por receita. Pesos de arroz, feijão, carnes, legumes e grãos referem-se ao alimento pronto/cozido, salvo indicação contrária. As quantidades são exemplos gerais para adultos, não uma dieta individualizada; ajuste individual exige avaliação nutricional.</p>
        </div>
        {allowFeature('mealPlanner')?<><div className="panel meal-planner-panel"><div className="panel-heading"><div><span className="eyebrow">ORGANIZE SUA ROTINA</span><h3>Planejamento semanal de refeições</h3></div><span className="week-badge">{mealPlan.length} planejadas</span></div><form className="meal-planner-form" onSubmit={addPlannedMeal}><select aria-label="Dia da semana" value={planDay} onChange={e=>setPlanDay(e.target.value)}>{['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'].map(day=><option key={day}>{day}</option>)}</select><select aria-label="Refeição planejada" value={planMealId} onChange={e=>setPlanMealId(e.target.value)}>{mealSuggestions.map(meal=><option key={meal.id} value={meal.id}>{meal.category} · {meal.name}</option>)}</select><button className="primary-small" type="submit"><Plus size={15}/> Planejar refeição</button></form><div className="meal-plan-list">{['Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado','Domingo'].map(day=>{const items=mealPlan.filter(item=>item.day===day);return <div className="meal-plan-day" key={day}><strong>{day}</strong>{items.length?items.map(item=><div className="meal-plan-item" key={item.id}><span>{item.category} · {item.name}<small>{item.calories} kcal estimadas</small></span><button type="button" onClick={()=>addPlannedToDiary(item)} title="Adicionar ao diário"><Check size={15}/></button><button type="button" onClick={()=>removePlannedMeal(item.id)} title="Remover do planejamento"><Trash2 size={15}/></button></div>):<small className="meal-plan-empty">Nenhuma refeição planejada</small>}</div>})}</div><p className="activity-hint">O planejamento é uma ferramenta de organização, não uma prescrição nutricional. Você pode adicionar a refeição ao diário no dia em que consumi-la.</p></div></>:<LockedFeature plan="Pro" title="Planejamento semanal de refeições" onUpgrade={()=>setActiveTab('Planos')}/>}
        <div className="panel water-panel">
          <div className="panel-heading"><div><span className="eyebrow">HIDRATAÇÃO</span><h3>Água ao longo do dia</h3></div><span className="week-badge">{todayWater.toLocaleString('pt-BR')} / {waterGoal.toLocaleString('pt-BR')} ml</span></div>
          <div className="water-progress"><div style={{width:Math.min(100,todayWater/waterGoal*100)+'%'}}/></div>
          <p className="activity-hint">Referência visual de 2 litros; sua necessidade pode variar conforme clima, atividade e orientação profissional.</p>
          <div className="water-controls"><select aria-label="Quantidade de água" value={waterAmount} onChange={e=>setWaterAmount(e.target.value)}><option value="150">150 ml</option><option value="200">200 ml</option><option value="250">250 ml</option><option value="300">300 ml</option><option value="500">500 ml</option><option value="750">750 ml</option><option value="1000">1.000 ml</option></select><button className="primary-small" type="button" onClick={addWater}><Plus size={15}/> Registrar água</button></div>
          <div className="water-history">{waterLog.filter(item=>item.date===todayKey()).map(item=><div key={item.id}><span><Waves size={14}/> {item.ml} ml</span><button type="button" onClick={()=>removeWater(item.id)} aria-label="Remover registro de água"><Trash2 size={14}/></button></div>)}</div>
        </div>
        <div className="panel manual-meal-panel">
          <div className="panel-heading"><div><span className="eyebrow">REGISTRO LIVRE</span><h3>Adicionar outra refeição</h3></div></div>
          <form className="manual-meal-form" onSubmit={addManualMeal}>
            <input aria-label="Nome da refeição" placeholder="Ex.: Pão com queijo" value={manualMealName} onChange={e=>setManualMealName(e.target.value)} maxLength={70} required/>
            <select aria-label="Categoria da refeição" value={manualMealCategory} onChange={e=>setManualMealCategory(e.target.value)}>{mealCategories.filter(x=>x!=='Todas').map(x=><option key={x}>{x}</option>)}</select>
            <input aria-label="Calorias aproximadas" type="number" min="0" max="5000" placeholder="Calorias (kcal)" value={manualMealCalories} onChange={e=>setManualMealCalories(e.target.value)} required/>
            <button className="primary-small" type="submit"><Plus size={15}/> Adicionar ao diário</button>
          </form>
          <p className="activity-hint">Use este registro para refeições que não aparecem nas sugestões. As calorias são informadas por você e não são verificadas automaticamente.</p>
        </div>
        <div className="panel food-diary">
          <div className="panel-heading"><div><span className="eyebrow">SEU DIÁRIO</span><h3>O que você consumiu hoje</h3></div><span className="week-badge">{caloriesToday.toLocaleString('pt-BR')} kcal</span></div>
          {todayMeals.length ? todayMeals.map(item=><div className="diary-row" key={item.logId}><div><strong>{item.name}</strong><small>{item.category} · {item.portion}</small></div><b>{item.calories} kcal</b><button onClick={()=>removeMeal(item.logId)} aria-label={'Remover '+item.name}><Trash2 size={15}/></button></div>) : <div className="diary-empty"><Utensils size={22}/><strong>Seu diário está vazio.</strong><span>Adicione uma refeição acima para começar a acompanhar.</span></div>}
        </div>
        <p className="workout-disclaimer">As sugestões são exemplos gerais, não uma dieta individualizada. Necessidades nutricionais variam conforme idade, rotina, saúde, preferências e objetivos. Para um plano adequado, procure um nutricionista, especialmente se tiver alguma condição de saúde, estiver grávida ou tiver histórico de transtorno alimentar.</p>
      </section> : activeTab==='Planos' ? <section className="subpage plans-page">
        <div className="eyebrow"><Sparkles size={15}/> ESCOLHA SUA JORNADA</div>
        <h1>Seu progresso merece <span>o plano certo.</span></h1>
        <p className="sub-intro">Cada plano tem seu selo e seus treinos exclusivos. O Gratuito continua disponível; a contratação de Básico, Pro e Ultra será liberada assim que os pagamentos seguros estiverem ativos.</p>
        <div className="billing-toggle" aria-label="Periodicidade de cobrança"><button className={billingCycle==='Mensal'?'active':''} onClick={()=>setBillingCycle('Mensal')}>Mensal</button><button className={billingCycle==='Semestral'?'active':''} onClick={()=>setBillingCycle('Semestral')}>Semestral</button><button className={billingCycle==='Anual'?'active':''} onClick={()=>setBillingCycle('Anual')}>Anual</button></div>
        <div className="plans-grid">{subscriptionPlans.map(plan=><article className={'plan-card tier-'+tierKey(plan.name)+(plan.highlight?' plan-featured':'')+((accountProfile.plan||'Gratuito')===plan.name?' current-plan':'')} key={plan.id}>{(accountProfile.plan||'Gratuito')===plan.name&&<span className="current-plan-ribbon">Seu plano</span>}
          <span className="plan-tag">{plan.tag}</span><div className="plan-title"><h3>{plan.name}</h3><PlanBadge plan={plan.name} size="md" showLabel={false}/></div><p>{plan.description}</p>
          <div className="plan-price">{billingCycle==='Anual'?plan.annualPrice:billingCycle==='Semestral'?plan.semiannualPrice:plan.monthlyPrice}<small>{plan.id==='free'?'':billingCycle==='Anual'?' à vista / ano':billingCycle==='Semestral'?' à vista / 6 meses':' por mês'}</small>{billingCycle==='Anual'&&plan.annualEquivalent&&<small className="plan-price-equivalent">Equivale a {plan.annualEquivalent}</small>}{billingCycle==='Semestral'&&plan.semiannualEquivalent&&<small className="plan-price-equivalent">Equivale a {plan.semiannualEquivalent}</small>}</div>
          <div className="plan-divider"/>
          <strong className="plan-includes">O que está incluído</strong>
          <ul>{plan.features.map(feature=><li key={feature}><Check size={15}/><span>{feature}</span></li>)}</ul>{plan.id!=='free'&&<div className="plan-programs"><strong><Dumbbell size={14}/> Treinos exclusivos</strong><div>{planProgramNames(plan.name).map(name=><span key={name}>{name}</span>)}</div></div>}
          <button type="button" className={plan.id==='free'?'plan-cta current':'plan-cta'} disabled={plan.id!=='free'} onClick={()=>plan.id==='free'&&notify('Você já pode aproveitar o plano Gratuito!')}>{plan.id==='free'?'Plano gratuito disponível':<><Lock size={15}/> Assinatura bloqueada</>}</button>
        </article>)}</div>
        <div className="plans-footnote"><Heart size={16}/><p>O MurcheiFit oferece ferramentas de organização e acompanhamento, sem promessas milagrosas. Valores sugeridos: cobrança mensal recorrente, semestral à vista (6 meses) ou anual à vista. A contratação será ativada após a integração segura dos pagamentos.</p></div>
      </section> : activeTab==='Treinos' ? <section className="subpage workout-page">
        <div className="eyebrow"><Dumbbell size={15}/> TREINE NO SEU RITMO</div>
        <h1>Seu próximo treino <span>começa aqui.</span></h1>
        <p className="sub-intro">Escolha o tipo de treino e seu nível. Use as sugestões como ponto de partida e ajuste cargas e movimentos com orientação profissional.</p>
        <div className="exclusive-programs">
          <div className="panel-heading"><div><span className="eyebrow">PROGRAMAS PREMIUM</span><h3>Treinos exclusivos por assinatura</h3></div><span className="week-badge"><Sparkles size={14}/> {exclusiveWorkoutPrograms.length} programas</span></div>
          <p className="sub-intro">Cada plano tem programas próprios com progressão semanal. Planos superiores incluem os programas dos anteriores.</p>
          <div className="exclusive-program-grid">{exclusiveWorkoutPrograms.map(program=>{const unlocked=programUnlocked(program);const totalExercises=program.sessions.reduce((n,x)=>n+x.exercises.length,0);return <article className={'panel exclusive-program-card tier-'+tierKey(program.plan)+(unlocked?' unlocked':'')+(selectedProgramId===program.id?' selected':'')} key={program.id}>
            <div className="exclusive-program-top"><PlanBadge plan={program.plan}/>{unlocked?<span className="exclusive-unlocked"><Check size={14}/> Liberado</span>:<span className="exclusive-lock"><Lock size={14}/> Exclusivo</span>}</div>
            <h3>{program.name}</h3><span className="exclusive-tagline">{program.tag}</span><p>{program.goal}</p>
            <div className="exclusive-program-meta"><span><Target size={12}/> {program.level}</span><span><CalendarDays size={12}/> {program.frequency}</span><span><Clock3 size={12}/> {program.weeks} semanas</span><span><Dumbbell size={12}/> {totalExercises} exercícios</span></div>
            <ul className={'exclusive-session-preview'+(unlocked?'':' locked')}>{program.sessions.map(session=><li key={session.name}><strong>{session.name}</strong><small>{session.focus}</small></li>)}</ul>
            {unlocked?<button type="button" className="btn-3d" onClick={()=>{setSelectedProgramId(selectedProgramId===program.id?null:program.id);setOpenSessionIndex(0);setExpandedProgramExercise(null);}}>{selectedProgramId===program.id?'Fechar programa':'Abrir programa'} <ArrowRight size={15}/></button>:<button type="button" className="btn-3d btn-3d-ghost" onClick={()=>setActiveTab('Planos')}><Lock size={15}/> Disponível no plano {program.plan}</button>}
          </article>;})}</div>
          {selectedProgram&&programUnlocked(selectedProgram)&&(()=>{const session=selectedProgram.sessions[openSessionIndex]||selectedProgram.sessions[0];return <div className={'panel program-viewer tier-'+tierKey(selectedProgram.plan)}>
            <div className="panel-heading"><div><span className="eyebrow">PROGRAMA {selectedProgram.plan.toUpperCase()} · {selectedProgram.weeks} SEMANAS</span><h3>{selectedProgram.name}</h3></div><PlanBadge plan={selectedProgram.plan} size="lg" showLabel={false}/></div>
            <p className="program-progression"><Sparkles size={15}/><span><strong>Progressão:</strong> {selectedProgram.progression}</span></p>
            <div className="session-tabs" role="tablist">{selectedProgram.sessions.map((item,index)=><button type="button" role="tab" aria-selected={openSessionIndex===index} key={item.name} className={openSessionIndex===index?'active':''} onClick={()=>{setOpenSessionIndex(index);setExpandedProgramExercise(null);}}>{item.name}</button>)}</div>
            <p className="program-session-focus"><Target size={14}/> {session.focus}</p>
            <div className="program-exercises">{session.exercises.map((item,index)=>{const key=session.name+'-'+index;const open=expandedProgramExercise===key;const guide=exerciseGuide(item.name);return <div className={'program-exercise'+(open?' open':'')} key={key}>
              <button type="button" className="program-exercise-main" onClick={()=>setExpandedProgramExercise(open?null:key)} aria-expanded={open}><ExerciseThumb name={item.name}/><span className="program-exercise-copy">{item.group&&<span className="exercise-group">{item.group}</span>}<strong>{item.name}</strong><small>{item.sets>1?item.sets+' × '+item.reps:item.reps} · descanso {item.rest}</small></span><ChevronDown size={16} className="program-exercise-chevron"/></button>
              <RestTimer rest={item.rest}/>
              {open&&<div className="program-exercise-detail"><ExerciseIllustration name={item.name}/><p><strong>Como executar:</strong> {guide.steps}</p><p><strong>Músculos:</strong> {guide.muscles}</p><p><strong>Respiração:</strong> {guide.breathing}</p><p><strong>Evite:</strong> {guide.avoid}</p></div>}
            </div>;})}</div>
            <button type="button" className="btn-3d btn-3d-success" onClick={()=>completeProgramSession(selectedProgram,session)}><Check size={16}/> Concluir sessão {session.name}</button>
          </div>;})()}
          <p className="workout-note"><ShieldCheck size={15}/> {PAYMENTS_ACTIVE?'Os programas são liberados conforme a assinatura confirmada pelo servidor.':'A liberação dos programas depende de uma assinatura confirmada pelo servidor. Nenhum acesso é liberado por dados salvos no navegador.'}</p>
        </div>
        <div className="workout-filters workout-filter-grid">
          <div><label htmlFor="workout-type">Categoria</label><select id="workout-type" value={workoutType} onChange={e=>{const next=e.target.value;setWorkoutType(next);setWorkoutOptionId(workoutOptions[next][0].id);}}>{workoutTypes.map(type=><option key={type.id} value={type.id}>{type.label}</option>)}</select></div>
          <div><label htmlFor="workout-level">Nível de dificuldade</label><select id="workout-level" value={workoutLevel} onChange={e=>setWorkoutLevel(e.target.value)}>{workoutLevels.map(level=><option key={level}>{level}</option>)}</select></div>
        </div>
        <div className="workout-choice-grid">{workoutOptions[workoutType].map(option=><button type="button" key={option.id} className={'workout-choice '+(workoutOption.id===option.id?'selected':'')} onClick={()=>setWorkoutOptionId(option.id)}><strong>{option.name}</strong><small>{option.description}</small></button>)}</div>
        <div className="workout-intro panel">
          <span className="workout-symbol"><Dumbbell size={22}/></span>
          <div><span className="eyebrow">{workoutLevel.toUpperCase()} · {workoutOption.name.toUpperCase()}</span><h3>{workoutTypes.find(type=>type.id===workoutType).label}</h3><p>{workoutOption.description}</p></div>
          <span className={'level-pill '+(workoutLevel.includes('Avançado')||workoutLevel==='Expert'?'avancado':workoutLevel.toLowerCase())}>{workoutLevel}</span>
        </div>
        <div className="panel workout-list">
          <div className="panel-heading"><div><span className="eyebrow">SÉRIE SUGERIDA</span><h3>{workoutOption.name}</h3></div><span className="week-badge">{workoutExercises.length} exercícios</span></div>
          {workoutExercises.map(({name,sets,rest},index)=>{const guide=exerciseGuide(name);return <article className="exercise-guide-card" key={name}><ExerciseIllustration name={name}/><div className="exercise-row"><span className="exercise-number">{String(index+1).padStart(2,'0')}</span><div className="exercise-name"><strong>{name}</strong><small>{sets}</small></div><span className="exercise-rest">Descanso<strong>{rest}</strong></span></div><RestTimer rest={rest}/><div className="exercise-guide-copy"><p><strong>Como executar:</strong> {guide.steps}</p><p><strong>Músculos trabalhados:</strong> {guide.muscles}</p><p><strong>Respiração:</strong> {guide.breathing}</p><p><strong>Erros a evitar:</strong> {guide.avoid}</p><a href={'https://www.youtube.com/results?search_query='+encodeURIComponent(name+' execução correta exercício') } target="_blank" rel="noreferrer"> <span aria-hidden="true">▶</span> Assistir demonstrações em vídeo</a></div></article>})}
          <div className="workout-note"><Sparkles size={16}/><p><strong>Orientação para {workoutLevel}:</strong> {workoutSettings.note} Faça aquecimento, priorize a técnica e interrompa se sentir dor, tontura ou mal-estar.</p></div>
          <button type="button" className="primary-small workout-complete" onClick={saveCompletedWorkout}><Check size={16}/> Registrar treino como realizado</button>
        </div>
        {allowFeature('workoutHistory')?<><div className="panel workout-history">
          <div className="panel-heading"><div><span className="eyebrow">SUA EVOLUÇÃO</span><h3>Histórico de treinos realizados</h3></div><span className="week-badge">{workoutHistory.length} registros</span></div>
          {workoutHistory.length?workoutHistory.slice(0,20).map(item=><div className="workout-history-item" key={item.id}><div className="history-date"><strong>{new Date(item.date+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</strong><small>{new Date(item.date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short'})}</small></div><div className="history-workout-copy"><strong>{item.name}</strong><small>{item.category} · {item.level} · {item.exercises?.length||0} exercícios</small></div><button type="button" className="planner-remove" onClick={()=>removeWorkoutRecord(item.id)} aria-label="Remover registro"><Trash2 size={15}/></button></div>):<div className="planner-empty"><Trophy size={21}/><span>Quando concluir um treino, toque em “Registrar treino como realizado” para começar seu histórico.</span></div>}
          {workoutHistory.length>20&&<p className="activity-hint">Mostrando os 20 registros mais recentes. Todos permanecem salvos neste dispositivo.</p>}
        </div></>:<LockedFeature plan="Básico" title="Histórico de treinos realizados" onUpgrade={()=>setActiveTab('Planos')}/>}
        {allowFeature('workoutSchedule')?<><div className="panel workout-planner">
          <div className="panel-heading"><div><span className="eyebrow">ORGANIZE SUA SEMANA</span><h3>Minha agenda de treinos</h3></div><span className="week-badge">{currentWeekSchedule.filter(item=>item.done).length}/{currentWeekSchedule.length} concluídos</span></div>
          <p className="planner-intro">Selecione um dia e adicione o treino escolhido à sua programação. Sua agenda fica salva neste dispositivo.</p>
          <div className="planner-days">{weekScheduleDays.map(day=><button type="button" key={day.date} className={'planner-day '+(scheduleDate===day.date?'selected':'')+(day.date===todayKey()?' today':'')} onClick={()=>setScheduleDate(day.date)}><strong>{day.label}</strong><span>{day.short}</span><i>{currentWeekSchedule.some(item=>item.date===day.date)?'•':''}</i></button>)}</div>
          <button type="button" className="primary-small planner-add" onClick={addWorkoutToSchedule}><Plus size={15}/> Adicionar {workoutOption.name} em {new Date(scheduleDate+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</button>
          <div className="planner-list">{currentWeekSchedule.length?currentWeekSchedule.map(item=><div className={'planner-item '+(item.done?'completed':'')} key={item.id}><button type="button" className="planner-check" onClick={()=>toggleScheduledWorkout(item.id)} aria-label={item.done?'Marcar como pendente':'Marcar como concluído'}>{item.done?<Check size={15}/>:<span/>}</button><div><strong>{item.name}</strong><small>{new Date(item.date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'2-digit'})} · {item.category} · {item.level}</small></div><button type="button" className="planner-remove" onClick={()=>removeScheduledWorkout(item.id)} aria-label="Remover treino da agenda"><Trash2 size={15}/></button></div>):<div className="planner-empty"><CalendarDays size={21}/><span>Nenhum treino programado nesta semana. Monte sua rotina acima!</span></div>}</div>
        </div></>:<LockedFeature plan="Básico" title="Agenda semanal de treinos" onUpgrade={()=>setActiveTab('Planos')}/>}
        <p className="workout-disclaimer">Os níveis são referências gerais, não uma avaliação física. Se você está começando, tem lesões, condições de saúde ou dúvidas sobre a execução, peça orientação a um profissional de educação física antes de realizar os exercícios.</p>
      </section> : activeTab==='Hábitos' ? <section className="subpage habits-page"><div className="eyebrow"><Target size={15}/> CONSTRUA SUA ROTINA</div><h1>Pequenos hábitos,<br/><span>grandes conquistas.</span></h1><p className="sub-intro">Marque cada hábito ao concluir. Eles recomeçam a cada dia, e sua sequência mostra a constância.</p>
        <div className="habit-overview">
          <div className="habit-ring" style={{'--pct':progress+'%'}}><div><strong><CountUp value={progress}/>%</strong><small>{completed} de {habits.length} hoje</small></div></div>
          <div className="habit-streak-card"><span className="streak-flame"><Flame size={24}/></span><div><strong><CountUp value={habitStreak}/> {habitStreak===1?'dia':'dias'}</strong><small>sequência atual · recorde de {bestHabitStreak} {bestHabitStreak===1?'dia':'dias'}</small></div></div>
          <div className="habit-week" aria-label="Hábitos concluídos nos últimos 7 dias">{habitWeek.map(day=><div key={day.date} className={'habit-week-day'+(day.count?' active':'')+(day.date===currentDay?' today':'')} title={new Date(day.date+'T12:00:00').toLocaleDateString('pt-BR')+': '+day.count+' concluído(s)'}><i style={{'--fill':Math.min(1,day.count/Math.max(1,habits.length))}}/><small>{day.label}</small></div>)}</div>
        </div>
        <div className="panel full-habits">{habits.map(({id,title,detail,icon:Icon,done,tag,custom})=><div className="habit-row-wrap" key={id}><button className={'habit-row '+(done?'habit-done':'')} onClick={()=>toggleHabit(id)}><span className="habit-icon"><Icon size={19}/></span><span className="habit-text"><strong>{title}</strong><small>{detail}</small></span><span className="habit-tag">{tag}</span><span className={'check-circle '+(done?'checked':'')}>{done&&<Check size={14}/>}</span></button>{custom&&<div className="habit-actions"><button type="button" aria-label={'Editar '+title} onClick={()=>setHabitModal({id,title,detail,tag})}><Pencil size={14}/></button><button type="button" aria-label={'Remover '+title} onClick={()=>removeCustomHabit(id)}><Trash2 size={14}/></button></div>}</div>)}</div>
        <button className="add-habit" onClick={addCustomHabit}><Plus size={17}/> Criar hábito personalizado</button></section> : <section className="subpage progress-page">
        <div className="eyebrow"><TrendingDown size={15}/> PAINEL DE EVOLUÇÃO</div>
        <h1>Sua evolução <span>em movimento.</span></h1>
        <p className="sub-intro">Um panorama dos seus registros recentes. Cada dado representa um passo da sua jornada.</p>
        <div className="stats-grid progress-cards">
          <article className="stat-card"><div className="stat-top"><span>Treinos na semana</span><Dumbbell size={18}/></div><div className="stat-value">{weeklyWorkouts}<small> sessões</small></div><div className="stat-foot">Treinos marcados como realizados</div></article>
          <article className="stat-card"><div className="stat-top"><span>Calorias em exercícios</span><Flame size={18}/></div><div className="stat-value">{Math.round(weeklyCalories).toLocaleString('pt-BR')}<small> kcal</small></div><div className="stat-foot">Estimativa dos exercícios registrados</div></article>
          <article className="stat-card"><div className="stat-top"><span>Distância percorrida</span><Route size={18}/></div><div className="stat-value">{weeklyDistance.toLocaleString('pt-BR',{maximumFractionDigits:1})}<small> km</small></div><div className="stat-foot">Corrida, caminhada e bicicleta</div></article>
          <article className="stat-card"><div className="stat-top"><span>Último peso</span><Scale size={18}/></div><div className="stat-value">{latestWeight?latestWeight.toLocaleString('pt-BR'):'—'}<small> kg</small></div><button className="inline-action" onClick={()=>setShowWeight(true)}>Registrar peso <Plus size={13}/></button></article>
        </div>
        <div className="panel evolution-panel">
          <div className="panel-heading"><div><span className="eyebrow">ÚLTIMOS 7 DIAS</span><h3>Atividades por dia</h3></div><span className="week-badge">{weeklyWorkouts} treinos</span></div>
          <div className="evolution-chart">
            {progressDays.map(day=><div className="evolution-day" key={day.date}><div className="evolution-bars"><span className="evolution-calories" style={{height:(weeklyCalories?Math.max(4,day.calories/Math.max(...progressDays.map(x=>x.calories),1)*100):4)+'%'}} title={day.calories+' kcal'}></span><span className="evolution-workouts" style={{height:(weeklyWorkouts?Math.max(4,day.workouts/Math.max(...progressDays.map(x=>x.workouts),1)*100):4)+'%'}} title={day.workouts+' treinos'}></span></div><small>{day.label}</small></div>)}
          </div>
          <div className="chart-legend"><span><i className="legend-calories"></i>Calorias estimadas</span><span><i className="legend-workouts"></i>Treinos concluídos</span></div>
          <p className="activity-hint">Os gráficos usam somente atividades e treinos registrados no aplicativo. Calorias são estimativas do exercício, não o gasto energético total do dia.</p>
        </div>
        <div className="panel evolution-panel">
          <div className="panel-heading"><div><span className="eyebrow">ACOMPANHAMENTO CORPORAL</span><h3>Histórico de peso</h3></div><button className="primary-small" onClick={()=>setShowWeight(true)}><Plus size={15}/> Novo registro</button></div>
          {recentWeights.length>0?<><div className="weight-trend-chart">{recentWeights.map((entry,index)=><div className="weight-point" key={entry.date+'-'+index}><strong>{entry.value.toLocaleString('pt-BR')}</strong><span style={{height:(weightMax===weightMin?50:25+(entry.value-weightMin)/(weightMax-weightMin)*65)+'%'}}></span><small>{entry.date.slice(5).split('-').reverse().join('/')}</small></div>)}</div><p className="activity-hint">{recentWeights.length} registros recentes · variação de {(recentWeights[recentWeights.length-1].value-recentWeights[0].value).toLocaleString('pt-BR',{maximumFractionDigits:1})} kg entre o primeiro e o último ponto exibido.</p></>:<div className="empty-state"><span className="empty-icon"><Scale size={23}/></span><strong>Sua evolução começa com um registro.</strong><p>Adicione seu peso quando desejar acompanhar essa informação.</p><button className="primary-small" onClick={()=>setShowWeight(true)}><Plus size={15}/> Registrar peso</button></div>}
        </div>
        <div className="panel evolution-panel">
          <div className="panel-heading"><div><span className="eyebrow">CONSISTÊNCIA</span><h3>Histórico de treinos</h3></div><span className="week-badge">{workoutHistory.length} no total</span></div>
          {workoutHistory.length?workoutHistory.slice(0,8).map(item=><div className="workout-history-item" key={item.id}><div className="history-date"><strong>{new Date(item.date+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}</strong><small>{new Date(item.date+'T12:00:00').toLocaleDateString('pt-BR',{weekday:'short'})}</small></div><div className="history-workout-copy"><strong>{item.name}</strong><small>{item.category} · {item.level}</small></div><Dumbbell size={16}/></div>):<div className="planner-empty"><Trophy size={21}/><span>Quando registrar treinos concluídos, eles aparecerão aqui.</span></div>}
        </div>
        <div className="panel history-panel"><div className="panel-heading"><div><span className="eyebrow">SEUS REGISTROS</span><h3>Todos os registros de peso</h3></div></div>{sortedWeights.length?sortedWeights.slice().reverse().map((e,i)=><div className="history-row" key={e.date+'-'+(e.createdAt||i)}><span className="history-dot"/><span>{formatIsoDate(e.date)}</span><strong>{e.value.toLocaleString('pt-BR')} kg</strong></div>):<p className="activity-hint">Nenhum peso registrado até agora.</p>}</div>
      </section>}
      </div>
      <footer className="footer"><span>© 2026 MurcheiFit</span><span>Feito com cuidado, para sua jornada. <Heart size={13} fill="currentColor"/></span><span>Seu ritmo é o ritmo certo.</span></footer>
    </main>
    {selectedMedia&&<div className="media-lightbox" role="dialog" aria-modal="true" aria-label={selectedMedia.title} onClick={()=>setSelectedMedia(null)}><div className="media-lightbox-card" onClick={e=>e.stopPropagation()}><button type="button" className="media-lightbox-close" onClick={()=>setSelectedMedia(null)} aria-label="Fechar imagem"><X size={20}/></button><img src={selectedMedia.src} alt={selectedMedia.title}/><div><strong>{selectedMedia.title}</strong><p>{selectedMedia.caption}</p></div></div></div>}
    <nav className="mobile-nav">{nav.filter(item=>mobilePrimaryTabs.includes(item.label)).map(({label,icon:Icon})=><button key={label} className={activeTab===label&&!moreMenuOpen?'selected':''} onClick={()=>{setActiveTab(label);setMoreMenuOpen(false);}}><Icon size={20}/><span>{label}</span></button>)}<button className={moreMenuOpen||!mobilePrimaryTabs.includes(activeTab)?'selected':''} onClick={()=>setMoreMenuOpen(open=>!open)} aria-expanded={moreMenuOpen} aria-label="Mais opções"><Menu size={20}/><span>Mais</span></button></nav>
    {authScreen&&<div className="auth-screen"><form className="auth-card" onSubmit={handleAuthSubmit}><div className="auth-brand"><span className="brand-mark"><Leaf size={24}/></span><strong>murchei<span>fit</span></strong></div><span className="eyebrow">BEM-VINDO À SUA JORNADA</span>
      <h1>{authMode==='login'?'Que bom ter você de volta.':authMode==='register'?'Crie sua conta.':authMode==='recover'?'Recupere seu acesso.':authMode==='verify'?'Confirme seu contato.':authMode==='newpassword'?'Nova senha.':'Digite o código recebido.'}</h1>
      <p>{authMode==='login'?'Entre com seu e-mail ou telefone e senha.':authMode==='register'?'Cadastre seus dados para começar a usar o MurcheiFit.':authMode==='recover'?'Informe o contato vinculado à sua conta.':authMode==='verify'?'Enviamos um código para confirmar que o contato é seu.':authMode==='newpassword'?'Crie uma senha segura para continuar.':'Informe o código recebido por SMS.'}</p>
      {authMode==='login'&&savedLoginAccounts.length>0&&<div className="saved-accounts"><span className="saved-accounts-title">CONTAS USADAS ANTERIORMENTE</span>{savedLoginAccounts.map(account=><button type="button" className={'saved-account'+(authIdentifier===account.identifier?' selected':'')} key={account.identifier} onClick={()=>{setAuthMethod(account.method);setAuthIdentifier(account.identifier);setAuthNotice('');}}><span className="saved-account-avatar">{account.name?.trim()?.charAt(0)?.toUpperCase()||'U'}</span><span><strong>{account.name}</strong><small>{account.identifier}</small></span><span className="saved-account-action">Usar</span></button>)}</div>}{authMode==='register'&&<label>Nome completo<input value={authName} onChange={e=>setAuthName(e.target.value)} placeholder="Como podemos chamar você?" required/></label>}
      {authMode==='register'&&<label className="remember-session-option consent-option"><input type="checkbox" checked={privacyConsent} onChange={e=>setPrivacyConsent(e.target.checked)}/><span className="remember-session-check"><Check size={14}/></span><span><strong>Tenho 18 anos ou mais e aceito a <a href={import.meta.env.BASE_URL+'privacidade.html'} target="_blank" rel="noreferrer">Política de Privacidade</a></strong><small>Autorizo o tratamento dos meus dados de saúde (peso, alimentação, atividades e treinos) para uso no aplicativo. Posso revogar excluindo a conta.</small></span></label>}
      {['login','register','recover'].includes(authMode)&&<><div className="auth-method"><button type="button" className={authMethod==='email'?'active':''} onClick={()=>setAuthMethod('email')}><Mail size={15}/> E-mail</button><button type="button" className={authMethod==='phone'?'active':''} onClick={()=>setAuthMethod('phone')}><Phone size={15}/> Telefone</button></div><label>{authMethod==='email'?'E-mail':'Número de telefone'}<input value={authIdentifier} onChange={e=>setAuthIdentifier(e.target.value)} type={authMethod==='email'?'email':'tel'} placeholder={authMethod==='email'?'voce@email.com':'+55 11 99999-9999'} required/></label></>}
      {['login','register'].includes(authMode)&&<label>Senha<input value={authPassword} onChange={e=>setAuthPassword(e.target.value)} type="password" placeholder="Mínimo de 8 caracteres" autoComplete={authMode==='login'?'current-password':'new-password'} required/></label>}
      {['verify','recoververify'].includes(authMode)&&<label>Código de confirmação<input value={authOtp} onChange={e=>setAuthOtp(e.target.value)} inputMode="numeric" autoComplete="one-time-code" placeholder="Digite o código recebido" required/></label>}
      {authMode==='newpassword'&&<label>Nova senha<input value={authNewPassword} onChange={e=>setAuthNewPassword(e.target.value)} type="password" autoComplete="new-password" placeholder="Mínimo de 8 caracteres" required/></label>}

       {authMode==='login'&&<label className="remember-session-option"><input type="checkbox" checked={rememberSession} onChange={e=>setRememberSessionChoice(e.target.checked)}/><span className="remember-session-check"><Check size={14}/></span><span><strong>Manter conectado neste dispositivo</strong><small>{rememberSession?'Sua sessão ficará salva para os próximos acessos.':'Você precisará entrar novamente após fechar o navegador.'}</small></span></label>}
       <button className="submit-btn" type="submit" disabled={authBusy}>{authBusy?'Aguarde...':authMode==='login'?'Entrar':authMode==='register'?'Criar conta e enviar código':authMode==='recover'?'Enviar instruções de recuperação':authMode==='newpassword'?'Salvar nova senha':'Confirmar código'} <ArrowRight size={16}/></button>
      {authNotice&&<p className="auth-notice" role="status">{authNotice}</p>}
      <div className="auth-links">{authMode==='login'&&<><button type="button" onClick={()=>{setAuthMode('recover');setAuthNotice('');}}>Esqueci minha senha</button><button type="button" onClick={()=>{setAuthMode('register');setAuthNotice('');}}>Criar uma conta</button></>}{authMode!=='login'&&<button type="button" onClick={()=>{setAuthMode('login');setAuthNotice('');}}>Voltar para entrar</button>}</div>
      <div className="auth-security"><ShieldCheck size={16}/><span>{isSupabaseConfigured?'Conexão de autenticação configurada. Seus dados de senha são gerenciados pelo provedor seguro.':'Falta conectar as variáveis do Supabase para ativar a autenticação.'}</span></div>
      <button type="button" className="guest-entry" onClick={()=>{setAuthScreen('');sessionStorage.setItem('murcheifit-guest','1');}}>Continuar como visitante por enquanto</button>
    </form></div>}
    {showWeight&&<div className="modal-backdrop" onClick={()=>setShowWeight(false)}><div className="modal" onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowWeight(false)}><X size={19}/></button><span className="eyebrow"><Scale size={14}/> REGISTRO PESSOAL</span><h2>Um novo passo na sua jornada.</h2><p>O peso é só um dado entre tantos. Registre se fizer sentido para você.</p><form onSubmit={addWeight}><label htmlFor="weight">Seu peso de hoje (kg)</label><input id="weight" inputMode="decimal" placeholder="Ex.: 72,5" value={weight} onChange={e=>setWeight(e.target.value)} autoFocus/><button className="submit-btn" type="submit">Salvar registro <ArrowRight size={16}/></button></form><small className="privacy-note">Seus registros ficam salvos neste dispositivo, neste navegador.</small></div></div>}
    {moreMenuOpen&&<div className="more-sheet-backdrop" onClick={()=>setMoreMenuOpen(false)}><div className="more-sheet" onClick={e=>e.stopPropagation()}><span className="more-sheet-handle"/><strong>Mais opções</strong><div className="more-sheet-grid">{nav.filter(item=>!mobilePrimaryTabs.includes(item.label)).map(({label,icon:Icon})=><button key={label} className={activeTab===label?'selected':''} onClick={()=>{setActiveTab(label);setMoreMenuOpen(false);}}><span><Icon size={22}/></span>{label}</button>)}</div></div></div>}
    {habitModal&&<div className="modal-backdrop" onClick={()=>setHabitModal(null)}><div className="modal habit-modal" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="habit-modal-title"><button className="modal-close" onClick={()=>setHabitModal(null)} aria-label="Fechar"><X size={19}/></button><span className="eyebrow"><Target size={14}/> {habitModal.id?'EDITAR HÁBITO':'NOVO HÁBITO'}</span><h2 id="habit-modal-title">{habitModal.id?'Ajuste seu hábito.':'Qual hábito você quer criar?'}</h2><form onSubmit={saveHabitModal}><label htmlFor="habit-title">Nome do hábito</label><input id="habit-title" autoFocus maxLength={42} placeholder="Ex.: Dormir 8 horas" value={habitModal.title} onChange={e=>setHabitModal(old=>({...old,title:e.target.value}))}/><label htmlFor="habit-detail">Descrição (opcional)</label><input id="habit-detail" maxLength={60} placeholder="Ex.: Desligar as telas às 22h" value={habitModal.detail} onChange={e=>setHabitModal(old=>({...old,detail:e.target.value}))}/><label htmlFor="habit-tag">Etiqueta (opcional)</label><input id="habit-tag" maxLength={14} placeholder="Ex.: Noite" value={habitModal.tag} onChange={e=>setHabitModal(old=>({...old,tag:e.target.value}))}/><div className="habit-suggestions">{['Dormir 8 horas','Comer uma fruta','Alongar 5 minutos','Sem refrigerante','Ler 10 páginas'].map(title=><button type="button" key={title} onClick={()=>setHabitModal(old=>({...old,title}))}>{title}</button>)}</div><button type="submit" className="submit-btn">{habitModal.id?'Salvar alterações':'Adicionar hábito'} <Check size={16}/></button></form></div></div>}
    <Celebration trigger={celebration.n} message={celebration.message}/>
    {toast&&<div className="toast"><Check size={17}/>{toast}</div>}
  </div>;
}