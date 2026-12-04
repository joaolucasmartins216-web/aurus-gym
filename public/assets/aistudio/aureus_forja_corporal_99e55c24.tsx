import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithCustomToken,
  signInAnonymously,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  collection,
  onSnapshot,
  addDoc,
  deleteDoc
} from 'firebase/firestore';
import {
  Activity,
  Award,
  BarChart3,
  Bot,
  BrainCircuit,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Cpu,
  Dumbbell,
  Eye,
  Flame,
  Layers,
  Menu,
  MessageSquare,
  Minus,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Ruler,
  Save,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  User,
  UserCheck,
  Wand2,
  X,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Download,
  Upload,
  Smartphone,
  Repeat
} from 'lucide-react';

// ==========================================
// CONFIGURAÇÃO E INICIALIZAÇÃO DO FIREBASE
// ==========================================
const appId = typeof __app_id !== 'undefined' ? __app_id : 'aureus-forja-corporal';
const firebaseConfig = typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : {};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Constante Matemática da Proporção Áurea (Phi)
const PHI = 1.618;

// Lista Completa dos Dias da Semana para o Seletor Interativo
const ALL_WEEK_DAYS = [
  { id: 'seg', short: 'SEG', label: 'Segunda', full: 'Segunda-feira' },
  { id: 'ter', short: 'TER', label: 'Terça', full: 'Terça-feira' },
  { id: 'qua', short: 'QUA', label: 'Quarta', full: 'Quarta-feira' },
  { id: 'qui', short: 'QUI', label: 'Quinta', full: 'Quinta-feira' },
  { id: 'sex', short: 'SEX', label: 'Sexta', full: 'Sexta-feira' },
  { id: 'sab', short: 'SÁB', label: 'Sábado', full: 'Sábado' },
  { id: 'dom', short: 'DOM', label: 'Domingo', full: 'Domingo' }
];

// Chips Rápidos de Reformulação de Treino para o Dia a Dia na Academia
const AI_REFORMULATION_PRESETS = [
  {
    id: 'dias',
    label: 'Adaptar divisão aos meus dias marcados',
    scope: 'week',
    prompt: 'Redistribua todo o volume semanal perfeitamente apenas nos dias da semana que marquei como ativos, priorizando meus pontos vermelhos do Avatar 3D.'
  },
  {
    id: 'lotada',
    label: 'Academia lotada: só halteres e peso livre',
    scope: 'day',
    prompt: 'A academia está lotada hoje. Substitua as máquinas e polias disputadas deste treino por variações equivalentes usando apenas halteres, barras livres ou peso corporal, mantendo o foco biomecânico.'
  },
  {
    id: 'rapido',
    label: 'Treino expresso de 40 min (Alta densidade)',
    scope: 'day',
    prompt: 'Tenho apenas 40 minutos hoje. Reformule o treino de hoje com exercícios compostos de alto recrutamento, descansos de 45-60s e técnicas agonista/antagonista sem perder estímulo hipertrófico.'
  },
  {
    id: 'esporte',
    label: 'Jogo amanhã: poupar fadiga nas pernas',
    scope: 'day',
    prompt: 'Tenho partida intensa do meu esporte complementar amanhã. Reduza o dano muscular excêntrico nos membros inferiores hoje, foque em potência limpa, estabilidade articular, mobilidade de quadril/tornozelo e estímulo na parte superior.'
  },
  {
    id: 'articular',
    label: 'Desconforto articular: baixo impacto',
    scope: 'day',
    prompt: 'Estou sentindo leve fadiga articular hoje. Substitua exercícios de alta compressão axial ou estresse nos tendões por variações mais ergonômicas, cadência controlada e isometria.'
  }
];

// Perfil e Medidas Padrão Realistas
const DEFAULT_PROFILE = {
  nome: 'Atleta Aureus',
  experiencia: 'Intermediário',
  diasSemana: 5,
  diasSelecionados: ['seg', 'ter', 'qua', 'qui', 'sex'],
  esporteComplementar: 'Futsal / Futebol & Vôlei',
  focoMobilidade: 'Quadril, Tornozelo e Estabilidade de Joelho',
  objetivoPrincipal: 'Estética Áurea (V-Taper) + Performance Atlética'
};

const DEFAULT_METRICS = {
  idade: 26,
  peso: 79.5,
  altura: 178,
  pulso: 17.5, // Âncora óssea de McCallum
  ombros: 120.0, // Meta ~129.6 (Delta Vermelho para demonstrar foco)
  peito: 106.5, // Meta ~113.8 (Delta Vermelho)
  cintura: 83.5, // Meta ~80.1 (Delta Vermelho/Laranja para secar)
  quadril: 96.5, // Meta ~96.7 (Verde - OK!)
  braco: 39.2, // Meta ~41.0 (Âmbar - Quase lá)
  coxa: 59.8, // Meta ~60.3 (Verde - OK!)
  panturrilha: 38.4, // Meta ~38.7 (Verde - OK!)
  pescoco: 41.8 // Meta ~42.1 (Verde - OK!)
};

// Banco de Exercícios Base para a Divisão Híbrida A/B/C/D/E
const HYBRID_WORKOUT_TEMPLATE = [
  {
    id: 'seg',
    dayName: 'Segunda-feira',
    shortDay: 'SEG',
    title: 'Treino A // Dominância V-Taper & Adônis',
    subtitle: 'Expansão de Deltoides, Grande Dorsal e Peitoral Superior',
    focusGroups: ['ombros', 'peito'],
    mobility: [
      { id: 'm_seg_1', name: 'Dislocamento de Ombros com Bastão/Elástico', duration: '2x 15 reps', focus: 'Cápsula articular do ombro e peitoral menor' },
      { id: 'm_seg_2', name: 'Rotação Externa de Manguito no Cabo', duration: '2x 12 reps', focus: 'Estabilidade glenoumeral para cargas altas' },
      { id: 'm_seg_3', name: 'Extensão e Rotação Torácica em 4 Apoios', duration: '10 reps/lado', focus: 'Mobilidade escapular e postura em V' }
    ],
    exercises: [
      { id: 'ex_a1', name: 'Desenvolvimento Militar com Halteres', targetGroup: 'ombros', baseSets: 3, reps: '8-10', rest: 90, cadence: '3-0-1-0', defaultWeight: 24, tip: 'Desça controlando em 3s até a linha do queixo mantendo escápulas firmes.' },
      { id: 'ex_a2', name: 'Barra Fixa Pronada Aberta ou Puxada Alta', targetGroup: 'ombros', baseSets: 3, reps: '8-12', rest: 90, cadence: '2-1-1-1', defaultWeight: 65, tip: 'Puxe os cotovelos em direção ao quadril para expandir a largura dorsal (V-Taper).' },
      { id: 'ex_a3', name: 'Supino Inclinado com Halteres (30°)', targetGroup: 'peito', baseSets: 3, reps: '8-10', rest: 90, cadence: '3-1-1-0', defaultWeight: 28, tip: 'Foco na porção clavicular para preencher o topo da caixa torácica.' },
      { id: 'ex_a4', name: 'Elevação Lateral na Polia Baixa (Tensão Contínua)', targetGroup: 'ombros', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-1', defaultWeight: 10, tip: 'Crucial para expandir a medida lateral dos ombros rumo ao Índice 1.618.' },
      { id: 'ex_a5', name: 'Crucifixo Inverso na Máquina (Deltoide Posterior)', targetGroup: 'ombros', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-1', defaultWeight: 45, tip: 'Cria o aspecto tridimensional do ombro e protege a articulação.' }
    ]
  },
  {
    id: 'ter',
    dayName: 'Terça-feira',
    shortDay: 'TER',
    title: 'Treino B // Base Atlética & Membros Inferiores',
    subtitle: 'Força Estrutural de Quadríceps, Posterior, Panturrilhas e Blindagem Articular',
    focusGroups: ['coxa', 'panturrilha'],
    mobility: [
      { id: 'm_ter_1', name: 'Mobilidade de Dorsiflexão de Tornozelo na Parede', duration: '2x 12 reps/perna', focus: 'Amplitude profunda no agachamento e absorção de impacto' },
      { id: 'm_ter_2', name: 'Transição 90/90 de Quadril Dinâmica', duration: '2x 10 transições', focus: 'Rotação interna e externa femoroacetabular' },
      { id: 'm_ter_3', name: 'Ativação de Glúteo Médio e Tibial Anterior', duration: '2x 15 reps', focus: 'Estabilidade de joelho para esportes de quadra/areia' }
    ],
    exercises: [
      { id: 'ex_b1', name: 'Agachamento Livre ou Hack Machine Profundo', targetGroup: 'coxa', baseSets: 3, reps: '6-10', rest: 120, cadence: '3-1-1-0', defaultWeight: 90, tip: 'Mantenha o core travado e desça em 3 segundos sem perder a curvatura lombar.' },
      { id: 'ex_b2', name: 'Levantamento Terra Romeno (RDL) com Barra', targetGroup: 'coxa', baseSets: 3, reps: '8-10', rest: 90, cadence: '3-1-1-0', defaultWeight: 80, tip: 'Empurre o quadril para trás sentindo o alongamento máximo dos posteriores.' },
      { id: 'ex_b3', name: 'Leg Press 45° (Amplitude Completa)', targetGroup: 'coxa', baseSets: 3, reps: '10-12', rest: 90, cadence: '2-0-1-0', defaultWeight: 180, tip: 'Pés na largura do quadril; não trave os joelhos no topo.' },
      { id: 'ex_b4', name: 'Cadeira Extensora (Pico de Contração 2s)', targetGroup: 'coxa', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-2', defaultWeight: 60, tip: 'Segure 2 segundos no topo para detalhar o vasto medial e reto femoral.' },
      { id: 'ex_b5', name: 'Panturrilha em Pé no Smith ou Máquina', targetGroup: 'panturrilha', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-2-1-1', defaultWeight: 70, tip: 'Pausa obrigatória de 2s no alongamento máximo embaixo.' },
      { id: 'ex_b6', name: 'Panturrilha Sentado (Foco no Sóleo)', targetGroup: 'panturrilha', baseSets: 3, reps: '15-20', rest: 45, cadence: '2-1-1-1', defaultWeight: 40, tip: 'Constrói largura lateral para igualar a panturrilha à medida do braço.' }
    ]
  },
  {
    id: 'qua',
    dayName: 'Quarta-feira',
    shortDay: 'QUA',
    title: 'Treino C // Densidade McCallum (Tórax & Braços)',
    subtitle: 'Simetria Volumétrica de Caixa Torácica, Bíceps, Tríceps e Pescoço',
    focusGroups: ['peito', 'braco', 'pescoco'],
    mobility: [
      { id: 'm_qua_1', name: 'Alongamento Dinâmico de Peitoral e Bíceps', duration: '2x 30s/lado', focus: 'Abertura da linha anterior do tórax' },
      { id: 'm_qua_2', name: 'Scapular Pulls (Ativação Escapular na Barra)', duration: '2x 12 reps', focus: 'Recrutamento do trapézio inferior e romboides' },
      { id: 'm_qua_3', name: 'Mobilidade de Punho e Antebraço', duration: '60 segundos', focus: 'Proteção articular para roscas e supinos pesados' }
    ],
    exercises: [
      { id: 'ex_c1', name: 'Supino Reto com Halteres ou Barra', targetGroup: 'peito', baseSets: 3, reps: '6-10', rest: 90, cadence: '3-0-1-0', defaultWeight: 32, tip: 'Mantenha as escápulas retraídas e deprimidas durante todo o movimento.' },
      { id: 'ex_c2', name: 'Remada Curvada ou Cavalinho Pronada', targetGroup: 'peito', baseSets: 3, reps: '8-10', rest: 90, cadence: '2-0-1-1', defaultWeight: 60, tip: 'Adiciona espessura dorsal que soma diretamente na circunferência torácica.' },
      { id: 'ex_c3', name: 'Crossover Polia Alta / Paralelas', targetGroup: 'peito', baseSets: 3, reps: '10-12', rest: 60, cadence: '2-1-1-1', defaultWeight: 20, tip: 'Desenha a linha inferior do peitoral criando contraste com a cintura.' },
      { id: 'ex_c4', name: 'Rosca Direta na Barra W ou Banco Scott', targetGroup: 'braco', baseSets: 3, reps: '8-12', rest: 60, cadence: '3-0-1-1', defaultWeight: 30, tip: 'Evite balançar o tronco; foco total na contração do bíceps.' },
      { id: 'ex_c5', name: 'Tríceps Francês ou Testa na Polia com Corda', targetGroup: 'braco', baseSets: 3, reps: '10-12', rest: 60, cadence: '3-1-1-0', defaultWeight: 25, tip: 'Alongue bem a cabeça longa do tríceps (responsável por 2/3 do volume do braço).' },
      { id: 'ex_c6', name: 'Flexão/Extensão Cervical Controlada', targetGroup: 'pescoco', baseSets: 2, reps: '15-20', rest: 45, cadence: '2-0-2-1', defaultWeight: 5, tip: 'Tríade clássica de McCallum: pescoço, braço e panturrilha em harmonia.' }
    ]
  },
  {
    id: 'qui',
    dayName: 'Quinta-feira',
    shortDay: 'QUI',
    title: 'Treino D // Cadeia Posterior, Core Vacuum & Potência',
    subtitle: 'Isquiotibiais, Linha de Cintura (Adônis) e Transferência Esportiva',
    focusGroups: ['coxa', 'cintura', 'panturrilha'],
    mobility: [
      { id: 'm_qui_1', name: 'World’s Greatest Stretch (Alongamento Global)', duration: '6 reps/lado', focus: 'Quadril, virilha, tornozelo e coluna torácica' },
      { id: 'm_qui_2', name: 'Liberação Dinâmica de Psoas e Isquiotibiais', duration: '2x 12 reps', focus: 'Descompressão lombar e agilidade' },
      { id: 'm_qui_3', name: 'Ativação do Transverso Abdominal (Bracing)', duration: '2x 20s', focus: 'Controle intra-abdominal e redução da linha de cintura' }
    ],
    exercises: [
      { id: 'ex_d1', name: 'Mesa Flexora ou Cadeira Flexora (Foco Excêntrico)', targetGroup: 'coxa', baseSets: 3, reps: '10-12', rest: 75, cadence: '3-0-1-1', defaultWeight: 55, tip: 'Mantenha o quadril pressionado contra o banco durante toda a série.' },
      { id: 'ex_d2', name: 'Afundo Búlgaro com Halteres', targetGroup: 'coxa', baseSets: 3, reps: '8-10 / perna', rest: 90, cadence: '3-1-1-0', defaultWeight: 20, tip: 'Excelente para impulsão vertical, estabilidade unilateral e glúteo.' },
      { id: 'ex_d3', name: 'Elevação Pélvica com Barra (Hip Thrust)', targetGroup: 'coxa', baseSets: 3, reps: '8-12', rest: 90, cadence: '2-0-1-2', defaultWeight: 100, tip: 'Contraia fortemente os glúteos no topo por 2s sem hiperestender a lombar.' },
      { id: 'ex_d4', name: 'Stomach Vacuum (Vácuo Abdominal Clássico)', targetGroup: 'cintura', baseSets: 4, reps: '25 seg', rest: 45, cadence: 'Isometria', defaultWeight: 0, tip: 'Solte todo o ar e sugue o umbigo contra a coluna. Reduz centímetros reais de cintura.' },
      { id: 'ex_d5', name: 'Abdominal Infra na Barra Fixa / Paralela', targetGroup: 'cintura', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-1', defaultWeight: 0, tip: 'Enrole a pelve para cima focando no reto abdominal sem alargar os oblíquos.' },
      { id: 'ex_d6', name: 'Panturrilha Unilateral com Halter', targetGroup: 'panturrilha', baseSets: 3, reps: '12-15', rest: 45, cadence: '2-1-1-1', defaultWeight: 18, tip: 'Corrige assimetrias finas entre a perna direita e esquerda.' }
    ]
  },
  {
    id: 'sex',
    dayName: 'Sexta-feira',
    shortDay: 'SEX',
    title: 'Treino E // Lapidação Áurea (Especialização Pontos Vermelhos)',
    subtitle: 'Sessão de Correção Direcionada aos Maiores Deltas do Scanner 3D',
    focusGroups: ['ombros', 'braco', 'peito'],
    mobility: [
      { id: 'm_sex_1', name: 'Círculos Articulares Controlados (CARs) de Ombro', duration: '2x 8 rotações', focus: 'Lubrificação sinovial completa do cíngulo superior' },
      { id: 'm_sex_2', name: 'Face Pull Leve com Pausa Isométrica', duration: '2x 15 reps', focus: 'Saúde do manguito rotador e postura escapular' }
    ],
    exercises: [
      { id: 'ex_e1', name: 'Elevação Lateral com Halteres (Drop-Set na última)', targetGroup: 'ombros', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-1', defaultWeight: 14, tip: 'Lidere pelos cotovelos para maximizar a largura do Índice de Adônis.' },
      { id: 'ex_e2', name: 'Puxada Supinada ou Triângulo (Dorsal Inferior)', targetGroup: 'ombros', baseSets: 3, reps: '10-12', rest: 75, cadence: '3-0-1-1', defaultWeight: 60, tip: 'Desenha a inserção baixa da dorsal criando a ilusão de cintura mais fina.' },
      { id: 'ex_e3', name: 'Supino Inclinado na Máquina Articulada', targetGroup: 'peito', baseSets: 3, reps: '10-12', rest: 75, cadence: '3-1-1-0', defaultWeight: 40, tip: 'Estabilidade máxima para buscar falha mecânica com segurança.' },
      { id: 'ex_e4', name: 'Rosca Martelo com Halteres ou Corda', targetGroup: 'braco', baseSets: 3, reps: '10-12', rest: 60, cadence: '2-0-1-1', defaultWeight: 16, tip: 'Hipertrofia o braquial, empurrando o bíceps para fora e ganhando fita métrica.' },
      { id: 'ex_e5', name: 'Tríceps Pulley na Barra V ou Corda', targetGroup: 'braco', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-1', defaultWeight: 30, tip: 'Trave os cotovelos e contraia fortemente no final da extensão.' }
    ]
  },
  {
    id: 'sab',
    dayName: 'Sábado',
    shortDay: 'SÁB',
    title: 'Treino F // Performance Atlética, Core & Ponto Fraco',
    subtitle: 'Sessão Híbrida de Explosão, Estabilidade Articular e Simetria Áurea',
    focusGroups: ['ombros', 'cintura', 'coxa'],
    mobility: [
      { id: 'm_sab_1', name: 'Fluxo Dinâmico de Quadril, Tornozelo e Torácica', duration: '2x 60s', focus: 'Amplitude multiplanar para esportes e agilidade' },
      { id: 'm_sab_2', name: 'Ativação Escapular e Manguito com Elástico', duration: '2x 15 reps', focus: 'Blindagem de ombro e postura em V' }
    ],
    exercises: [
      { id: 'ex_f1', name: 'Barra Fixa ou Puxada Neutra (Foco Largura Dorsal)', targetGroup: 'ombros', baseSets: 3, reps: '8-12', rest: 75, cadence: '2-1-1-1', defaultWeight: 60, tip: 'Expande o grande dorsal para acentuar o Índice de Adônis.' },
      { id: 'ex_f2', name: 'Elevação Lateral Unilateral Inclinado', targetGroup: 'ombros', baseSets: 3, reps: '12-15', rest: 60, cadence: '2-0-1-1', defaultWeight: 12, tip: 'Tensão máxima no deltoide lateral no topo do movimento.' },
      { id: 'ex_f3', name: 'Agachamento Búlgaro ou Passada Dinâmica', targetGroup: 'coxa', baseSets: 3, reps: '10 reps/perna', rest: 75, cadence: '2-1-1-0', defaultWeight: 18, tip: 'Estabilidade de joelho e potência unilateral.' },
      { id: 'ex_f4', name: 'Prancha RKC + Stomach Vacuum', targetGroup: 'cintura', baseSets: 4, reps: '30 seg', rest: 45, cadence: 'Isometria', defaultWeight: 0, tip: 'Compactação da cintura abdominal e proteção lombar.' }
    ]
  },
  {
    id: 'dom',
    dayName: 'Domingo',
    shortDay: 'DOM',
    title: 'Treino G // Regeneração Ativa, Mobilidade Profunda & Core',
    subtitle: 'Recuperação Muscular, Liberação Miofascial e Cardio Zona 2',
    focusGroups: ['cintura', 'panturrilha'],
    mobility: [
      { id: 'm_dom_1', name: 'Alongamento Profundo de Psoas e Cadeia Posterior', duration: '2x 45s/lado', focus: 'Descompressão lombar e alinhamento pélvico' },
      { id: 'm_dom_2', name: 'Mobilidade Completa de Coluna (Cat-Cow + Rotação)', duration: '2x 12 reps', focus: 'Hidratação dos discos intervertebrais' }
    ],
    exercises: [
      { id: 'ex_g1', name: 'Stomach Vacuum em Pé / 4 Apoios', targetGroup: 'cintura', baseSets: 4, reps: '30 seg', rest: 45, cadence: 'Isometria', defaultWeight: 0, tip: 'Treino neuromuscular do transverso do abdômen.' },
      { id: 'ex_g2', name: 'Panturrilha em Pé Unilateral (Controle Lento)', targetGroup: 'panturrilha', baseSets: 3, reps: '15 reps', rest: 45, cadence: '3-2-1-1', defaultWeight: 15, tip: 'Retorno venoso e volume de panturrilha.' },
      { id: 'ex_g3', name: 'Face Pull na Polia Alta ou Elástico', targetGroup: 'ombros', baseSets: 3, reps: '15-20', rest: 45, cadence: '2-0-1-2', defaultWeight: 20, tip: 'Equilíbrio postural para começar a próxima semana zerado.' }
    ]
  }
];

// ==========================================
// HELPER: CHAMADA À API GEMINI COM BACKOFF
// ==========================================
async function callGeminiAPI(payload, maxRetries = 4) {
  const apiKey = '';
  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  let delay = 1000;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error(`HTTP status ${response.status}`);
      }

      const result = await response.json();
      const text = result?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new Error('Resposta vazia do modelo');
      }
      return text;
    } catch (err) {
      if (attempt === maxRetries - 1) throw err;
      await new Promise((res) => setTimeout(res, delay));
      delay *= 2;
    }
  }
}

// ==========================================
// COMPONENTE: AVATAR 3D HOLOGRÁFICO (THREE.JS)
// ==========================================
function HolographicBody3D({ parts, selectedPartKey, onSelectPart }) {
  const mountRef = useRef(null);
  const [threeLoaded, setThreeLoaded] = useState(!!window.THREE);
  const [autoRotate, setAutoRotate] = useState(true);
  const [wireframeOnly, setWireframeOnly] = useState(false);
  const [cameraPreset, setCameraPreset] = useState('front');

  const sceneRef = useRef(null);
  const partMeshesRef = useRef([]);
  const avatarGroupRef = useRef(null);
  const rotationRef = useRef({ y: 0.25, x: 0.05 });
  const autoRotateRef = useRef(autoRotate);
  const selectedKeyRef = useRef(selectedPartKey);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    selectedKeyRef.current = selectedPartKey;
  }, [selectedPartKey]);

  // Carregar Three.js dinamicamente caso não esteja na janela
  useEffect(() => {
    if (window.THREE) {
      setThreeLoaded(true);
      return;
    }
    const existingScript = document.getElementById('threejs-cdn-script');
    if (existingScript) {
      existingScript.addEventListener('load', () => setThreeLoaded(true));
      return;
    }
    const script = document.createElement('script');
    script.id = 'threejs-cdn-script';
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
    script.async = true;
    script.onload = () => setThreeLoaded(true);
    document.head.appendChild(script);
  }, []);

  // Função auxiliar para retornar a cor hexadecimal baseada no status da região
  const getPartHexColor = useCallback((partData) => {
    if (!partData) return 0x38bdf8;
    if (partData.colorZone === 'red') return 0xef4444; // Vermelho: Precisa melhorar / Fora da meta
    if (partData.colorZone === 'amber') return 0xf59e0b; // Âmbar: Próximo da meta
    return 0x10b981; // Verde: Medida OK / Manutenção
  }, []);

  // Inicializar Cena Three.js
  useEffect(() => {
    if (!threeLoaded || !mountRef.current || !window.THREE) return;
    const THREE = window.THREE;
    const container = mountRef.current;
    const width = container.clientWidth || 420;
    const height = container.clientHeight || 520;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.3, 6.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Iluminação Holográfica
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambientLight);

    const dirLightFront = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLightFront.position.set(3, 5, 5);
    scene.add(dirLightFront);

    const dirLightBack = new THREE.DirectionalLight(0xd4af37, 0.6);
    dirLightBack.position.set(-4, -2, -4);
    scene.add(dirLightBack);

    const avatarGroup = new THREE.Group();
    avatarGroupRef.current = avatarGroup;
    scene.add(avatarGroup);

    // Plataforma Holográfica Phi (Base do Scanner)
    const baseRingGeo = new THREE.RingGeometry(1.15, 1.22, 64);
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: 0xd4af37,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55
    });
    const baseRing = new THREE.Mesh(baseRingGeo, baseRingMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = -2.05;
    avatarGroup.add(baseRing);

    const innerGridGeo = new THREE.CircleGeometry(1.12, 32);
    const innerGridMat = new THREE.MeshBasicMaterial({
      color: 0x0ea5e9,
      wireframe: true,
      transparent: true,
      opacity: 0.15
    });
    const innerGrid = new THREE.Mesh(innerGridGeo, innerGridMat);
    innerGrid.rotation.x = Math.PI / 2;
    innerGrid.position.y = -2.06;
    avatarGroup.add(innerGrid);

    const meshesList = [];

    // Criador de peças anatômicas translúcidas com camada dupla (Holograma + Wireframe)
    const createAnatomicalPart = (geometry, partKey, position, scale = [1, 1, 1], rotation = [0, 0, 0]) => {
      const isNeutral = !partKey;
      const baseColor = isNeutral ? 0x38bdf8 : getPartHexColor(parts[partKey]);

      const solidMat = new THREE.MeshPhongMaterial({
        color: baseColor,
        emissive: baseColor,
        emissiveIntensity: isNeutral ? 0.15 : 0.35,
        transparent: true,
        opacity: isNeutral ? 0.25 : 0.62,
        shininess: 90,
        depthWrite: false
      });

      const wireMat = new THREE.MeshBasicMaterial({
        color: baseColor,
        wireframe: true,
        transparent: true,
        opacity: isNeutral ? 0.2 : 0.55
      });

      const mesh = new THREE.Mesh(geometry, solidMat);
      mesh.position.set(...position);
      mesh.scale.set(...scale);
      mesh.rotation.set(...rotation);
      mesh.userData = { partKey, isSolid: true, wireMat, solidMat };

      const wireMesh = new THREE.Mesh(geometry, wireMat);
      mesh.add(wireMesh);

      avatarGroup.add(mesh);
      if (partKey) {
        meshesList.push(mesh);
      }
      return mesh;
    };

    // 1. CABEÇA (Neutra Holográfica)
    createAnatomicalPart(new THREE.SphereGeometry(0.24, 20, 20), null, [0, 1.72, 0], [0.88, 1.12, 0.95]);

    // 2. PESCOÇO ('pescoco')
    createAnatomicalPart(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 18), 'pescoco', [0, 1.43, 0]);

    // 3. OMBROS / DELTOIDES E TRAPÉZIO ('ombros')
    createAnatomicalPart(new THREE.SphereGeometry(0.21, 18, 18), 'ombros', [-0.52, 1.18, 0], [1.05, 0.95, 0.95]);
    createAnatomicalPart(new THREE.SphereGeometry(0.21, 18, 18), 'ombros', [0.52, 1.18, 0], [1.05, 0.95, 0.95]);
    // Barra escapular/clavicular conectando os ombros
    createAnatomicalPart(new THREE.CylinderGeometry(0.11, 0.11, 0.96, 16), 'ombros', [0, 1.24, -0.03], [1, 1, 0.65], [0, 0, Math.PI / 2]);

    // 4. PEITORAL & DORSAL ('peito')
    createAnatomicalPart(new THREE.CylinderGeometry(0.42, 0.33, 0.56, 24), 'peito', [0, 0.92, 0], [1.08, 1, 0.68]);

    // 5. CINTURA / ABDÔMEN ('cintura')
    createAnatomicalPart(new THREE.CylinderGeometry(0.31, 0.29, 0.42, 24), 'cintura', [0, 0.44, 0], [1.0, 1, 0.66]);

    // 6. QUADRIL / PELVE ('quadril')
    createAnatomicalPart(new THREE.CylinderGeometry(0.32, 0.34, 0.28, 24), 'quadril', [0, 0.08, 0], [1.04, 1, 0.72]);

    // 7. BRAÇOS - BÍCEPS E TRÍCEPS ('braco')
    createAnatomicalPart(new THREE.CylinderGeometry(0.125, 0.105, 0.48, 18), 'braco', [-0.60, 0.84, 0], [1, 1, 1], [0, 0, 0.12]);
    createAnatomicalPart(new THREE.CylinderGeometry(0.125, 0.105, 0.48, 18), 'braco', [0.60, 0.84, 0], [1, 1, 1], [0, 0, -0.12]);

    // Antebraços e Mãos (Neutros)
    createAnatomicalPart(new THREE.CylinderGeometry(0.095, 0.07, 0.46, 16), null, [-0.68, 0.36, 0.04], [1, 1, 1], [-0.1, 0, 0.1]);
    createAnatomicalPart(new THREE.CylinderGeometry(0.095, 0.07, 0.46, 16), null, [0.68, 0.36, 0.04], [1, 1, 1], [-0.1, 0, -0.1]);

    // 8. COXAS - QUADRÍCEPS E POSTERIOR ('coxa')
    createAnatomicalPart(new THREE.CylinderGeometry(0.195, 0.145, 0.78, 22), 'coxa', [-0.22, -0.48, 0], [1.02, 1, 1.05], [0, 0, -0.03]);
    createAnatomicalPart(new THREE.CylinderGeometry(0.195, 0.145, 0.78, 22), 'coxa', [0.22, -0.48, 0], [1.02, 1, 1.05], [0, 0, 0.03]);

    // Joelhos (Neutros)
    createAnatomicalPart(new THREE.SphereGeometry(0.135, 16, 16), null, [-0.23, -0.92, 0.02], [1, 0.85, 0.9]);
    createAnatomicalPart(new THREE.SphereGeometry(0.135, 16, 16), null, [0.23, -0.92, 0.02], [1, 0.85, 0.9]);

    // 9. PANTURRILHAS ('panturrilha')
    createAnatomicalPart(new THREE.CylinderGeometry(0.135, 0.085, 0.76, 20), 'panturrilha', [-0.23, -1.38, -0.02]);
    createAnatomicalPart(new THREE.CylinderGeometry(0.135, 0.085, 0.76, 20), 'panturrilha', [0.23, -1.38, -0.02]);

    // Pés (Neutros)
    createAnatomicalPart(new THREE.BoxGeometry(0.16, 0.1, 0.32), null, [-0.23, -1.85, 0.06]);
    createAnatomicalPart(new THREE.BoxGeometry(0.16, 0.1, 0.32), null, [0.23, -1.85, 0.06]);

    partMeshesRef.current = meshesList;

    // Interação de Mouse / Touch (Arrastar para girar 360° e Clique Raycaster)
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let movedDistance = 0;

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handlePointerDown = (e) => {
      isDragging = true;
      movedDistance = 0;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      startX = clientX;
      startY = clientY;
    };

    const handlePointerMove = (e) => {
      if (!isDragging) return;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      const deltaX = clientX - startX;
      const deltaY = clientY - startY;
      movedDistance += Math.abs(deltaX) + Math.abs(deltaY);

      rotationRef.current.y += deltaX * 0.01;
      rotationRef.current.x = Math.max(-0.4, Math.min(0.4, rotationRef.current.x + deltaY * 0.006));
      startX = clientX;
      startY = clientY;
    };

    const handlePointerUp = (e) => {
      if (!isDragging) return;
      isDragging = false;

      // Se foi um clique rápido sem arrastar, dispara Raycaster para selecionar parte do corpo
      if (movedDistance < 8 && !e.touches) {
        const rect = renderer.domElement.getBoundingClientRect();
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObjects(partMeshesRef.current, false);
        if (intersects.length > 0) {
          const hitKey = intersects[0].object.userData?.partKey;
          if (hitKey && onSelectPart) {
            onSelectPart(hitKey);
          }
        }
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('mousemove', handlePointerMove);
    window.addEventListener('mouseup', handlePointerUp);
    domElem.addEventListener('touchstart', handlePointerDown, { passive: true });
    window.addEventListener('touchmove', handlePointerMove, { passive: true });
    window.addEventListener('touchend', handlePointerUp);

    // Loop de Animação (Pulsação nas áreas vermelhas e rotação suave)
    let animFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animFrameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (autoRotateRef.current && !isDragging) {
        rotationRef.current.y += 0.0055;
      }

      if (avatarGroupRef.current) {
        avatarGroupRef.current.rotation.y = rotationRef.current.y;
        avatarGroupRef.current.rotation.x = rotationRef.current.x;
      }

      // Pulsar suavemente as regiões vermelhas (que precisam melhorar) e destacar a parte selecionada
      partMeshesRef.current.forEach((mesh) => {
        const pKey = mesh.userData.partKey;
        const isSelected = pKey === selectedKeyRef.current;
        const pulse = 0.35 + Math.sin(elapsed * 4.0) * 0.18;

        if (isSelected) {
          mesh.userData.solidMat.emissiveIntensity = 0.75;
        } else if (mesh.userData.isRedZone) {
          mesh.userData.solidMat.emissiveIntensity = pulse;
        } else {
          mesh.userData.solidMat.emissiveIntensity = 0.28;
        }
      });

      renderer.render(scene, camera);
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 420;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameId);
      window.removeEventListener('resize', handleResize);
      domElem.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('mouseup', handlePointerUp);
      domElem.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('touchmove', handlePointerMove);
      window.removeEventListener('touchend', handlePointerUp);
      renderer.dispose();
    };
  }, [threeLoaded]);

  // Atualizar cores dinamicamente quando as medidas do usuário mudarem
  useEffect(() => {
    if (!partMeshesRef.current.length) return;
    partMeshesRef.current.forEach((mesh) => {
      const pKey = mesh.userData.partKey;
      const partData = parts[pKey];
      if (!partData) return;
      const hex = getPartHexColor(partData);
      mesh.userData.solidMat.color.setHex(hex);
      mesh.userData.solidMat.emissive.setHex(hex);
      mesh.userData.wireMat.color.setHex(hex);
      mesh.userData.isRedZone = partData.colorZone === 'red';
      mesh.userData.solidMat.opacity = wireframeOnly ? 0.12 : 0.64;
      mesh.userData.wireMat.opacity = wireframeOnly ? 0.85 : 0.5;
    });
  }, [parts, wireframeOnly, getPartHexColor]);

  // Presets de Ângulo de Câmera
  const applyCameraPreset = (preset) => {
    setCameraPreset(preset);
    setAutoRotate(false);
    if (preset === 'front') rotationRef.current = { y: 0, x: 0.04 };
    if (preset === 'back') rotationRef.current = { y: Math.PI, x: 0.04 };
    if (preset === 'profile') rotationRef.current = { y: -Math.PI / 4, x: 0.06 };
  };

  return (
    <div className="relative bg-gradient-to-b from-[#0D1322] via-[#0B0F17] to-[#11192A] border border-slate-800/90 rounded-2xl overflow-hidden flex flex-col h-[540px] shadow-2xl">
      {/* HUD Superior do Scanner 3D */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-[#0B0F17]/85 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-xl pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-[11px] font-black uppercase tracking-widest text-amber-400">
              Scanner Biométrico 3D // Φ 1.618
            </span>
          </div>
          <p className="text-[10px] text-slate-400">
            Arraste para girar 360° ou clique em uma região do corpo
          </p>
        </div>

        {/* Controles de Visualização 3D */}
        <div className="flex items-center gap-1.5 bg-[#0B0F17]/85 backdrop-blur-md border border-slate-800 p-1 rounded-xl pointer-events-auto">
          <button
            onClick={() => applyCameraPreset('front')}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
              cameraPreset === 'front' && !autoRotate
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Frente
          </button>
          <button
            onClick={() => applyCameraPreset('profile')}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
              cameraPreset === 'profile' && !autoRotate
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            3/4
          </button>
          <button
            onClick={() => applyCameraPreset('back')}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
              cameraPreset === 'back' && !autoRotate
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            Costas
          </button>
          <button
            onClick={() => setAutoRotate((prev) => !prev)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
              autoRotate ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            360°
          </button>
          <button
            onClick={() => setWireframeOnly((prev) => !prev)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold transition ${
              wireframeOnly ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-slate-400 hover:bg-slate-800'
            }`}
          >
            Raio-X
          </button>
        </div>
      </div>

      {/* Botões Rápidos de Seleção de Parte do Corpo (Flutuantes na Lateral Esquerda do Scanner) */}
      <div className="absolute left-3 top-20 bottom-16 z-20 flex flex-col justify-center gap-1.5 pointer-events-none">
        {Object.values(parts).map((p) => {
          const isSelected = selectedPartKey === p.key;
          const dotColor =
            p.colorZone === 'red'
              ? 'bg-rose-500 shadow-rose-500/50'
              : p.colorZone === 'amber'
              ? 'bg-amber-400 shadow-amber-400/50'
              : 'bg-emerald-400 shadow-emerald-400/50';

          return (
            <button
              key={p.key}
              onClick={() => onSelectPart(p.key)}
              className={`pointer-events-auto flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-left transition backdrop-blur-md ${
                isSelected
                  ? 'bg-slate-900/95 border-amber-400 text-white scale-105 shadow-lg'
                  : 'bg-[#0B0F17]/75 border-slate-800/90 text-slate-300 hover:border-slate-700'
              }`}
            >
              <span className={`w-2 h-2 rounded-full shadow-sm ${dotColor}`} />
              <span className="text-[11px] font-bold">{p.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Container do Canvas WebGL Three.js */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Legenda Inferior de Cores Semafóricas */}
      <div className="absolute bottom-3 left-3 right-3 z-20 bg-[#0B0F17]/90 backdrop-blur-md border border-slate-800/90 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" />
          <span className="text-rose-300 font-bold">Vermelho: Prioridade (Melhorar Medida)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="text-amber-300 font-bold">Âmbar: Próximo da Meta</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
          <span className="text-emerald-300 font-bold">Verde: Simetria OK (Manter)</span>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL: APP
// ==========================================
export default function App() {
  // Estados de Autenticação e Navegação Lateral
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeTab, setActiveTab] = useState('questionario'); // Começa no Questionário Biométrico conforme pedido!
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  // Estados do Questionário Biométrico Inicial (Wizard de 3 Passos)
  const [wizardStep, setWizardStep] = useState(1);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [metrics, setMetrics] = useState(DEFAULT_METRICS);
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [isSavingMetrics, setIsSavingMetrics] = useState(false);

  // Parte do corpo selecionada no Scanner 3D
  const [selectedPartKey, setSelectedPartKey] = useState('ombros');

  // Estados de Treino Personalizado (Padrão + Gerado por IA)
  const [customAiWorkouts, setCustomAiWorkouts] = useState(null);
  const [selectedDayId, setSelectedDayId] = useState('seg');
  const [activeExerciseIndex, setActiveExerciseIndex] = useState(0);
  const [arenaPhase, setArenaPhase] = useState('hipertrofia'); // 'mobilidade' | 'hipertrofia' | 'cardio'

  // Estados do Logger de Treino em Tempo Real ("Modo Arena")
  const [mobilityChecked, setMobilityChecked] = useState({});
  const [cardioCompleted, setCardioCompleted] = useState(false);
  const [sessionSets, setSessionSets] = useState({});
  const [lastExerciseWeights, setLastExerciseWeights] = useState({});
  const [isSavingWorkout, setIsSavingWorkout] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState('');
  const [showAddExerciseModal, setShowAddExerciseModal] = useState(false);

  // Estados de Reformulação de Treino com IA (Semana ou Dia + Troca Rápida na Arena)
  const [reformulatePrompt, setReformulatePrompt] = useState('');
  const [reformulateScope, setReformulateScope] = useState('week'); // 'week' | 'day'
  const [showArenaAiModal, setShowArenaAiModal] = useState(false);
  const [swappingExerciseId, setSwappingExerciseId] = useState(null);
  const [swapReasonPrompt, setSwapReasonPrompt] = useState('');
  const [showDailyGuideModal, setShowDailyGuideModal] = useState(false);

  // Cronômetro Geral da Sessão de Treino (Stopwatch da Arena)
  const [workoutElapsedSec, setWorkoutElapsedSec] = useState(0);
  const [workoutStopwatchRunning, setWorkoutStopwatchRunning] = useState(true);

  // Cronômetro de Descanso entre Séries
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerTarget, setTimerTarget] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinishedAlert, setTimerFinishedAlert] = useState(false);
  const timerIntervalRef = useRef(null);

  // Estados da Inteligência Artificial (Gemini API)
  const [isGeneratingAiWorkout, setIsGeneratingAiWorkout] = useState(false);
  const [aiCoachPrompt, setAiCoachPrompt] = useState('');
  const [aiCoachMessages, setAiCoachMessages] = useState([
    {
      role: 'assistant',
      text: 'Olá! Sou o Arquiteto Biomecânico IA do AUREUS. Analisei suas medidas corporais pela Proporção Áurea (Φ = 1.618) e Fórmula de McCallum. Posso recalibrar toda a sua semana de treinos focando nas regiões em VERMELHO do seu Avatar 3D ou ajustar exercícios para o seu esporte!'
    }
  ]);
  const [isAskingCoach, setIsAskingCoach] = useState(false);

  // Estados de Histórico e Check-ins
  const [checkins, setCheckins] = useState([]);
  const [workoutHistory, setWorkoutHistory] = useState([]);
  const [checkinNote, setCheckinNote] = useState('');
  const [isSavingCheckin, setIsSavingCheckin] = useState(false);

  // Helper de Notificação (Sem alert())
  const showToast = useCallback((message, type = 'gold') => {
    setNotification({ message, type });
    setTimeout(() => {
      setNotification((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  }, []);

  // ==========================================
  // 1. AUTENTICAÇÃO FIREBASE (REGRA 3)
  // ==========================================
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Erro na autenticação Firebase:', err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // ==========================================
  // 2. SINCRONIZAÇÃO COM FIRESTORE (REGRAS 1 & 2)
  // ==========================================
  useEffect(() => {
    if (!user) return;

    const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
    const unsubProfile = onSnapshot(
      profileRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (data.metrics) setMetrics((prev) => ({ ...prev, ...data.metrics }));
          if (data.profile) setProfile((prev) => ({ ...prev, ...data.profile }));
          if (data.lastExerciseWeights) setLastExerciseWeights(data.lastExerciseWeights);
          if (data.customAiWorkouts) {
            try {
              const parsed =
                typeof data.customAiWorkouts === 'string'
                  ? JSON.parse(data.customAiWorkouts)
                  : data.customAiWorkouts;
              if (Array.isArray(parsed) && parsed.length > 0) {
                setCustomAiWorkouts(parsed);
              }
            } catch (e) {
              console.error('Erro ao ler treino IA salvo:', e);
            }
          }
          if (data.onboardingCompleted) {
            setOnboardingCompleted(true);
          }
        }
      },
      (error) => console.error('Erro ao ler perfil biométrico:', error)
    );

    const checkinsCol = collection(db, 'artifacts', appId, 'users', user.uid, 'checkins');
    const unsubCheckins = onSnapshot(
      checkinsCol,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        setCheckins(list);
      },
      (error) => console.error('Erro ao ler check-ins:', error)
    );

    const workoutsCol = collection(db, 'artifacts', appId, 'users', user.uid, 'workouts');
    const unsubWorkouts = onSnapshot(
      workoutsCol,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        setWorkoutHistory(list);
      },
      (error) => console.error('Erro ao ler treinos:', error)
    );

    return () => {
      unsubProfile();
      unsubCheckins();
      unsubWorkouts();
    };
  }, [user]);

  // ==========================================
  // 3. MOTOR MATEMÁTICO: PROPORÇÃO ÁUREA & CORES 3D
  // ==========================================
  const goldenAnalysis = useMemo(() => {
    const altura = Number(metrics.altura) || 178;
    const pulso = Number(metrics.pulso) || 17.5;

    // 1. Índice de Adônis (Baseado na Altura e Phi 1.618)
    const cinturaIdeal = +(altura * 0.45).toFixed(1);
    const ombrosIdeais = +(cinturaIdeal * PHI).toFixed(1);
    const indiceAdonisAtual = metrics.cintura > 0 ? +(metrics.ombros / metrics.cintura).toFixed(3) : 0;

    // 2. Fórmula de McCallum (Ancorada na Circunferência do Pulso)
    const peitoIdeal = +(pulso * 6.5).toFixed(1);
    const bracoIdeal = +(peitoIdeal * 0.36).toFixed(1);
    const coxaIdeal = +(peitoIdeal * 0.53).toFixed(1);
    const panturrilhaIdeal = +(peitoIdeal * 0.34).toFixed(1);
    const pescocoIdeal = +(peitoIdeal * 0.37).toFixed(1);
    const quadrilIdeal = +(peitoIdeal * 0.85).toFixed(1);

    const buildHypertrophyItem = (key, shortLabel, label, formulaDesc, current, ideal) => {
      const currVal = Number(current) || 0;
      const delta = +(ideal - currVal).toFixed(1); // Positivo = precisa ganhar X cm
      const accuracy = ideal > 0 ? Math.max(0, 100 - (Math.abs(delta) / ideal) * 100) : 0;

      // Semáforo do Avatar 3D:
      // VERMELHO: Precisa hipertrofiar mais de 2.0 cm
      // ÂMBAR: Falta entre 1.1 e 2.0 cm
      // VERDE: Dentro de <= 1.0 cm da meta (ou já superou) -> Só manter!
      let colorZone = 'green';
      let statusLabel = 'VERDE // MEDIDA OK (MANUTENÇÃO)';
      let extraSets = 0;
      let recommendedWeeklySets = 10;

      if (delta > 2.0) {
        colorZone = 'red';
        statusLabel = 'VERMELHO // PRIORIDADE DE HIPERTROFIA';
        extraSets = delta > 5.0 ? 2 : 1;
        recommendedWeeklySets = delta > 5.0 ? 18 : 15;
      } else if (delta > 1.0) {
        colorZone = 'amber';
        statusLabel = 'ÂMBAR // REFINAMENTO PRÓXIMO À META';
        extraSets = 1;
        recommendedWeeklySets = 12;
      }

      return {
        key,
        shortLabel,
        label,
        formulaDesc,
        current: currVal,
        ideal,
        delta,
        accuracy: +accuracy.toFixed(1),
        colorZone,
        statusLabel,
        extraSets,
        recommendedWeeklySets,
        isReductionTarget: false
      };
    };

    const buildReductionItem = (key, shortLabel, label, formulaDesc, current, ideal) => {
      const currVal = Number(current) || 0;
      const delta = +(ideal - currVal).toFixed(1); // Negativo = precisa reduzir cintura/quadril
      const excess = +(currVal - ideal).toFixed(1);
      const accuracy = ideal > 0 ? Math.max(0, 100 - (Math.abs(delta) / ideal) * 100) : 0;

      let colorZone = 'green';
      let statusLabel = 'VERDE // LINHA ATLÉTICA OK (MANTER)';
      let needsCardioBoost = false;
      let recommendedWeeklySets = 8;

      if (excess > 2.0) {
        colorZone = 'red';
        statusLabel = 'VERMELHO // REDUZIR MEDIDA (CARDIO + VACUUM)';
        needsCardioBoost = true;
        recommendedWeeklySets = 14;
      } else if (excess > 1.0) {
        colorZone = 'amber';
        statusLabel = 'ÂMBAR // AJUSTE FINO DE DEFINIÇÃO';
        needsCardioBoost = true;
        recommendedWeeklySets = 10;
      }

      return {
        key,
        shortLabel,
        label,
        formulaDesc,
        current: currVal,
        ideal,
        delta,
        accuracy: +accuracy.toFixed(1),
        colorZone,
        statusLabel,
        extraSets: needsCardioBoost ? 1 : 0,
        recommendedWeeklySets,
        needsCardioBoost,
        isReductionTarget: true
      };
    };

    const parts = {
      ombros: buildHypertrophyItem('ombros', 'Ombros', 'Ombros (Deltoides & Dorsal)', 'Cintura Ideal × 1.618 (Adônis)', metrics.ombros, ombrosIdeais),
      peito: buildHypertrophyItem('peito', 'Peitoral', 'Peitoral / Caixa Torácica', 'Pulso × 6.5 (100% McCallum)', metrics.peito, peitoIdeal),
      braco: buildHypertrophyItem('braco', 'Braços', 'Braços Contraídos', 'Peito Ideal × 0.36 (36%)', metrics.braco, bracoIdeal),
      coxa: buildHypertrophyItem('coxa', 'Coxas', 'Coxas (Quadríceps/Post.)', 'Peito Ideal × 0.53 (53%)', metrics.coxa, coxaIdeal),
      panturrilha: buildHypertrophyItem('panturrilha', 'Panturrilhas', 'Panturrilhas', 'Peito Ideal × 0.34 (34%)', metrics.panturrilha, panturrilhaIdeal),
      pescoco: buildHypertrophyItem('pescoco', 'Pescoço', 'Pescoço', 'Peito Ideal × 0.37 (37%)', metrics.pescoco, pescocoIdeal),
      cintura: buildReductionItem('cintura', 'Cintura', 'Cintura (Linha Abdominal)', 'Altura × 0.45 (Adônis)', metrics.cintura, cinturaIdeal),
      quadril: buildReductionItem('quadril', 'Quadril', 'Quadril / Pelve', 'Peito Ideal × 0.85 (85%)', metrics.quadril, quadrilIdeal)
    };

    const partsArray = Object.values(parts);
    const overallScore = +(
      partsArray.reduce((acc, item) => acc + item.accuracy, 0) / partsArray.length
    ).toFixed(1);

    const redZones = partsArray.filter((p) => p.colorZone === 'red');
    const greenZones = partsArray.filter((p) => p.colorZone === 'green');

    return {
      cinturaIdeal,
      ombrosIdeais,
      indiceAdonisAtual,
      peitoIdeal,
      bracoIdeal,
      coxaIdeal,
      panturrilhaIdeal,
      pescocoIdeal,
      quadrilIdeal,
      parts,
      partsArray,
      overallScore,
      redZones,
      greenZones,
      needsFatLossProtocol: parts.cintura.needsCardioBoost || parts.quadril.needsCardioBoost
    };
  }, [metrics]);

  // ==========================================
  // 4. GERADOR DE TREINO HÍBRIDO DINÂMICO (PADRÃO OU IA)
  // ==========================================
  const activeSelectedDays = useMemo(() => {
    const list = profile.diasSelecionados;
    if (Array.isArray(list) && list.length > 0) return list;
    return ['seg', 'ter', 'qua', 'qui', 'sex'];
  }, [profile.diasSelecionados]);

  const dynamicWorkouts = useMemo(() => {
    const baseSource = customAiWorkouts || HYBRID_WORKOUT_TEMPLATE;
    const { parts, needsFatLossProtocol } = goldenAnalysis;

    // Garantir que todos os dias marcados pelo usuário existam na lista ativa
    const mergedDays = ALL_WEEK_DAYS.filter((d) => activeSelectedDays.includes(d.id)).map((dayMeta) => {
      const foundInCustom = (baseSource || []).find((item) => item.id === dayMeta.id);
      const foundInTemplate = HYBRID_WORKOUT_TEMPLATE.find((item) => item.id === dayMeta.id) || HYBRID_WORKOUT_TEMPLATE[0];
      return foundInCustom || foundInTemplate;
    });

    const activeSource = mergedDays.length > 0 ? mergedDays : baseSource;

    return activeSource.map((day) => {
      const adjustedExercises = (day.exercises || []).map((ex) => {
        const partData = parts[ex.targetGroup] || parts.ombros;
        const extraSets = customAiWorkouts ? 0 : partData.extraSets;
        const totalSets = (Number(ex.baseSets) || 3) + extraSets;

        return {
          ...ex,
          extraSets,
          totalSets,
          colorZone: partData.colorZone,
          statusLabel: partData.statusLabel,
          deltaValue: partData.delta,
          partLabel: partData.shortLabel
        };
      });

      const cardioBlock = day.customCardioBlock || (needsFatLossProtocol
        ? {
            mode: 'PROTOCOLO DEFINIÇÃO ÁUREA (ZONA VERMELHA CINTURA)',
            badgeColor: 'text-rose-400 bg-rose-500/10 border-rose-500/30',
            protocol:
              day.id === 'ter' || day.id === 'qui'
                ? '15 min Caminhada Inclinada (12% inclinação, 5.5 km/h - Zona 2 Lipolítica)'
                : '12 min HIIT Metabólico (Bike/Esteira: 30s Sprint Forte / 60s Recuperação Ativa)',
            caloriesEst: '190 - 250 kcal',
            stretching:
              '8 min Descompressão Lombar + Alongamento de Psoas e Cadeia Posterior + 4 séries de Stomach Vacuum.'
          }
        : {
            mode: 'CONDICIONAMENTO ATLÉTICO & PERFORMANCE HÍBRIDA',
            badgeColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
            protocol:
              day.id === 'ter' || day.id === 'qui'
                ? `12 min Mobilidade Ativa + Agilidade/Pliometria preventiva (${profile.esporteComplementar})`
                : '15 min Cardio Zona 2 Contínuo (Remo, Bike ou Corrida leve para VO2 Máx e recuperação)',
            caloriesEst: '140 - 180 kcal',
            stretching:
              '8 min Alongamento Miofascial Global (Foco em Dorsiflexão, Isquiotibiais e Cápsula do Ombro).'
          });

      const totalDaySets = adjustedExercises.reduce((acc, e) => acc + e.totalSets, 0);

      return {
        ...day,
        exercises: adjustedExercises,
        cardioBlock,
        totalDaySets
      };
    });
  }, [customAiWorkouts, goldenAnalysis, profile.esporteComplementar, activeSelectedDays]);

  const currentDayWorkout = useMemo(() => {
    return dynamicWorkouts.find((d) => d.id === selectedDayId) || dynamicWorkouts[0];
  }, [dynamicWorkouts, selectedDayId]);

  // Se o dia selecionado foi desmarcado, muda automaticamente para o primeiro dia ativo
  useEffect(() => {
    if (dynamicWorkouts.length > 0 && !dynamicWorkouts.some((d) => d.id === selectedDayId)) {
      setSelectedDayId(dynamicWorkouts[0].id);
    }
  }, [dynamicWorkouts, selectedDayId]);

  const activeExercise = useMemo(() => {
    if (!currentDayWorkout?.exercises?.length) return null;
    const safeIdx = Math.min(activeExerciseIndex, currentDayWorkout.exercises.length - 1);
    return currentDayWorkout.exercises[safeIdx];
  }, [currentDayWorkout, activeExerciseIndex]);

  // Resetar índice do exercício ao trocar de dia
  useEffect(() => {
    setActiveExerciseIndex(0);
  }, [selectedDayId]);

  // Inicializar séries para os exercícios do dia
  useEffect(() => {
    if (!currentDayWorkout) return;
    setSessionSets((prev) => {
      const updated = { ...prev };
      currentDayWorkout.exercises.forEach((ex) => {
        const savedWeight = lastExerciseWeights[ex.id] ?? ex.defaultWeight ?? 20;
        const targetReps = parseInt(String(ex.reps).split('-')[1] || ex.reps, 10) || 10;

        if (!updated[ex.id] || updated[ex.id].length !== ex.totalSets) {
          const existing = updated[ex.id] || [];
          updated[ex.id] = Array.from({ length: ex.totalSets }, (_, idx) => {
            if (existing[idx]) return existing[idx];
            return {
              setNumber: idx + 1,
              weight: savedWeight,
              reps: targetReps,
              rpe: 8,
              completed: false
            };
          });
        }
      });
      return updated;
    });
  }, [currentDayWorkout, lastExerciseWeights]);

  // ==========================================
  // 5. CRONÔMETROS (SESSÃO & DESCANSO)
  // ==========================================
  useEffect(() => {
    if (activeTab !== 'executar' || !workoutStopwatchRunning) return;
    const interval = setInterval(() => {
      setWorkoutElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeTab, workoutStopwatchRunning]);

  useEffect(() => {
    if (timerRunning && timerSeconds > 0) {
      timerIntervalRef.current = setInterval(() => {
        setTimerSeconds((prev) => {
          if (prev <= 1) {
            clearInterval(timerIntervalRef.current);
            setTimerRunning(false);
            setTimerFinishedAlert(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerIntervalRef.current);
    }
    return () => clearInterval(timerIntervalRef.current);
  }, [timerRunning, timerSeconds]);

  const startRestTimer = (seconds) => {
    setTimerFinishedAlert(false);
    setTimerTarget(seconds);
    setTimerSeconds(seconds);
    setTimerRunning(true);
  };

  const adjustRestTimer = (deltaSec) => {
    setTimerSeconds((prev) => Math.max(0, prev + deltaSec));
    setTimerTarget((prev) => Math.max(15, prev + deltaSec));
  };

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // ==========================================
  // 6. AÇÕES DE MEDIDAS, SÉRIES E FIREBASE
  // ==========================================
  const handleMetricChange = (field, value) => {
    setMetrics((prev) => ({
      ...prev,
      [field]: value === '' ? '' : parseFloat(value)
    }));
  };

  const handleProfileChange = (field, value) => {
    setProfile((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  // Alternar dia da semana marcado para treino (Seg a Dom)
  const toggleTrainingDay = async (dayId) => {
    const currentDays = Array.isArray(profile.diasSelecionados)
      ? profile.diasSelecionados
      : ['seg', 'ter', 'qua', 'qui', 'sex'];

    let nextDays;
    if (currentDays.includes(dayId)) {
      if (currentDays.length <= 1) {
        showToast('Mantenha pelo menos 1 dia de treino selecionado na semana!', 'rose');
        return;
      }
      nextDays = currentDays.filter((d) => d !== dayId);
    } else {
      const order = ALL_WEEK_DAYS.map((d) => d.id);
      nextDays = [...currentDays, dayId].sort((a, b) => order.indexOf(a) - order.indexOf(b));
    }

    const updatedProfile = {
      ...profile,
      diasSelecionados: nextDays,
      diasSemana: nextDays.length
    };
    setProfile(updatedProfile);

    if (user) {
      try {
        const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
        await setDoc(profileRef, { profile: updatedProfile, updatedAt: Date.now() }, { merge: true });
      } catch (e) {
        console.error('Erro ao salvar dias selecionados:', e);
      }
    }
  };

  const saveBiometricsAndFinishWizard = async (goToTab = 'scanner') => {
    if (!user) {
      setOnboardingCompleted(true);
      setActiveTab(goToTab);
      return;
    }
    setIsSavingMetrics(true);
    try {
      const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
      await setDoc(
        profileRef,
        {
          profile,
          metrics,
          onboardingCompleted: true,
          updatedAt: Date.now()
        },
        { merge: true }
      );
      setOnboardingCompleted(true);
      showToast('Diagnóstico Biométrico salvo! Avatar 3D calibrado.', 'emerald');
      setActiveTab(goToTab);
    } catch (error) {
      console.error('Erro ao salvar diagnóstico:', error);
      showToast('Erro ao salvar na nuvem, mas seus dados estão ativos na sessão.', 'rose');
      setActiveTab(goToTab);
    } finally {
      setIsSavingMetrics(false);
    }
  };

  const updateSetField = (exerciseId, setIndex, field, value) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      list[setIndex] = {
        ...list[setIndex],
        [field]: value === '' ? '' : Number(value)
      };
      return { ...prev, [exerciseId]: list };
    });
  };

  const stepSetWeight = (exerciseId, setIndex, deltaKg) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      const currentW = Number(list[setIndex].weight) || 0;
      list[setIndex] = {
        ...list[setIndex],
        weight: Math.max(0, +(currentW + deltaKg).toFixed(2))
      };
      return { ...prev, [exerciseId]: list };
    });
  };

  const stepSetReps = (exerciseId, setIndex, deltaReps) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      if (!list[setIndex]) return prev;
      const currentR = Number(list[setIndex].reps) || 0;
      list[setIndex] = {
        ...list[setIndex],
        reps: Math.max(1, currentR + deltaReps)
      };
      return { ...prev, [exerciseId]: list };
    });
  };

  const addExtraSetToExercise = (exerciseId) => {
    setSessionSets((prev) => {
      const list = [...(prev[exerciseId] || [])];
      const lastSet = list[list.length - 1] || { weight: 20, reps: 10, rpe: 8 };
      list.push({
        setNumber: list.length + 1,
        weight: lastSet.weight,
        reps: lastSet.reps,
        rpe: lastSet.rpe,
        completed: false
      });
      return { ...prev, [exerciseId]: list };
    });
    showToast('Série extra adicionada ao exercício!', 'gold');
  };

  const toggleSetCompleted = (exercise, setIndex) => {
    setSessionSets((prev) => {
      const list = [...(prev[exercise.id] || [])];
      if (!list[setIndex]) return prev;
      const nextCompleted = !list[setIndex].completed;
      list[setIndex] = {
        ...list[setIndex],
        completed: nextCompleted
      };
      if (nextCompleted) {
        startRestTimer(exercise.rest || 60);
      }
      return { ...prev, [exercise.id]: list };
    });
  };

  const handleAddCustomExercise = () => {
    if (!newExerciseName.trim()) return;
    const newId = `ex_custom_${Date.now()}`;
    const customEx = {
      id: newId,
      name: newExerciseName.trim(),
      targetGroup: selectedPartKey || 'ombros',
      baseSets: 3,
      reps: '10-12',
      rest: 60,
      cadence: '2-0-1-1',
      defaultWeight: 20,
      tip: 'Exercício adicionado manualmente na sessão da Arena.'
    };

    const currentList = customAiWorkouts ? [...customAiWorkouts] : [...HYBRID_WORKOUT_TEMPLATE];
    const updatedList = currentList.map((d) => {
      if (d.id === selectedDayId) {
        return {
          ...d,
          exercises: [...d.exercises, customEx]
        };
      }
      return d;
    });

    setCustomAiWorkouts(updatedList);
    setNewExerciseName('');
    setShowAddExerciseModal(false);
    setActiveExerciseIndex(currentDayWorkout.exercises.length);
    showToast('Exercício adicionado à fila de hoje!', 'emerald');
  };

  // Estatísticas da Sessão Atual na Arena
  const currentSessionStats = useMemo(() => {
    if (!currentDayWorkout) return { tonnage: 0, completedSets: 0, totalSets: 0, progressPct: 0 };
    let tonnage = 0;
    let completedSets = 0;
    let totalSets = 0;

    currentDayWorkout.exercises.forEach((ex) => {
      const sets = sessionSets[ex.id] || [];
      sets.forEach((s) => {
        totalSets += 1;
        if (s.completed) {
          completedSets += 1;
          tonnage += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        }
      });
    });

    const progressPct = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
    return { tonnage, completedSets, totalSets, progressPct };
  }, [currentDayWorkout, sessionSets]);

  const finishAndSaveWorkout = async () => {
    if (!user) return;
    if (currentSessionStats.completedSets === 0) {
      showToast('Conclua pelo menos uma série na Arena antes de finalizar!', 'rose');
      return;
    }

    setIsSavingWorkout(true);
    try {
      const updatedLastWeights = { ...lastExerciseWeights };
      const exercisesSummary = currentDayWorkout.exercises.map((ex) => {
        const sets = sessionSets[ex.id] || [];
        const completed = sets.filter((s) => s.completed);
        const maxWeight = completed.reduce((max, s) => Math.max(max, Number(s.weight) || 0), 0);
        if (maxWeight > 0) {
          updatedLastWeights[ex.id] = maxWeight;
        }
        return {
          exerciseId: ex.id,
          name: ex.name,
          targetGroup: ex.targetGroup,
          setsCompleted: completed.length,
          totalSets: sets.length,
          maxWeight
        };
      });

      const workoutsCol = collection(db, 'artifacts', appId, 'users', user.uid, 'workouts');
      await addDoc(workoutsCol, {
        dayId: currentDayWorkout.id,
        dayName: currentDayWorkout.dayName,
        title: currentDayWorkout.title,
        tonnage: currentSessionStats.tonnage,
        durationSec: workoutElapsedSec,
        completedSets: currentSessionStats.completedSets,
        totalSets: currentSessionStats.totalSets,
        cardioCompleted,
        exercisesSummary,
        dateFormatted: new Date().toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        timestamp: Date.now()
      });

      const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
      await setDoc(
        profileRef,
        {
          lastExerciseWeights: updatedLastWeights,
          updatedAt: Date.now()
        },
        { merge: true }
      );

      showToast(
        `Treino registrado! Tonelagem total: ${currentSessionStats.tonnage.toLocaleString('pt-BR')} kg.`,
        'emerald'
      );
      setActiveTab('evolucao');
    } catch (error) {
      console.error('Erro ao salvar treino:', error);
      showToast('Erro ao salvar o treino na nuvem.', 'rose');
    } finally {
      setIsSavingWorkout(false);
    }
  };

  // ==========================================
  // 7. INTEGRAÇÃO GEMINI IA (TREINO PERSONALIZADO & REFORMULAÇÃO)
  // ==========================================
  const generatePersonalizedWorkoutWithAI = async (options = {}) => {
    const scope = options.scope || 'week'; // 'week' | 'day'
    const customInstruction = (options.customPrompt ?? reformulatePrompt ?? '').trim();

    setIsGeneratingAiWorkout(true);
    showToast(
      scope === 'day'
        ? `A IA está reformulando o treino de ${currentDayWorkout?.dayName}...`
        : `A IA está montando sua divisão nos ${activeSelectedDays.length} dias selecionados...`,
      'gold'
    );

    const redList = goldenAnalysis.redZones
      .map((r) => `${r.label} (Atual: ${r.current}cm vs Meta: ${r.ideal}cm, Delta: ${r.delta}cm)`)
      .join('; ');
    const greenList = goldenAnalysis.greenZones
      .map((g) => `${g.label} (Atual: ${g.current}cm vs Meta: ${g.ideal}cm - OK)`)
      .join('; ');

    const targetDaysMeta =
      scope === 'day'
        ? ALL_WEEK_DAYS.filter((d) => d.id === currentDayWorkout.id)
        : ALL_WEEK_DAYS.filter((d) => activeSelectedDays.includes(d.id));

    const daysSpecString = targetDaysMeta
      .map((d) => `id: "${d.id}", dayName: "${d.full}", shortDay: "${d.short}"`)
      .join(' | ');

    const systemPrompt = `Você é o Arquiteto Biomecânico e Fisiologista Chefe do sistema AUREUS (Proporção Áurea Phi = 1.618 e Fórmula de McCallum).
Sua missão é gerar ou reformular uma rotina híbrida em português retornando um ARRAY JSON com exatamente os dias solicitados: [${daysSpecString}].
Regras obrigatórias:
1. Priorize volume e exercícios específicos para as regiões em VERMELHO do usuário (onde o Delta está longe da meta).
2. Mantenha volume de manutenção inteligente para as regiões em VERDE.
3. Respeite rigorosamente o pedido de reformulação do usuário (ex: academia lotada, apenas halteres, treino rápido, poupar pernas para jogo de futsal/vôlei, dor articular, foco específico).
4. O campo targetGroup de cada exercício DEVE ser estritamente um destes valores: "ombros", "peito", "braco", "coxa", "panturrilha", "pescoco", "cintura", "quadril".`;

    const userQuery = `Reformule o treino (${scope === 'day' ? `APENAS O DIA DE HOJE: ${currentDayWorkout.dayName}` : `SEMANA COMPLETA NOS ${targetDaysMeta.length} DIAS MARCADOS`}) para:
- Nome: ${profile.nome}, Idade: ${metrics.idade} anos, Peso: ${metrics.peso}kg, Altura: ${metrics.altura}cm, Pulso: ${metrics.pulso}cm.
- Dias da semana marcados para treinar: ${targetDaysMeta.map((d) => d.full).join(', ')}.
- Nível: ${profile.experiencia}, Esporte Complementar: ${profile.esporteComplementar}, Foco Mobilidade: ${profile.focoMobilidade}.
- Índice de Adônis Atual: ${goldenAnalysis.indiceAdonisAtual} (Meta: 1.618).
- ZONAS VERMELHAS (Prioridade Máxima no Avatar 3D): ${redList || 'Nenhuma, foco em lapidação geral'}.
- ZONAS VERDES (Simetria atingida / Manutenção): ${greenList || 'Em construção'}.
- PEDIDO ESPECÍFICO DO ATLETA PARA A REFORMULAÇÃO: "${customInstruction || 'Otimizar divisão híbrida para os meus dias selecionados focando nos pontos vermelhos do Avatar 3D.'}"`;

    const payload = {
      contents: [{ role: 'user', parts: [{ text: userQuery }] }],
      systemInstruction: { parts: [{ text: systemPrompt }] },
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'ARRAY',
          items: {
            type: 'OBJECT',
            properties: {
              id: { type: 'STRING' },
              dayName: { type: 'STRING' },
              shortDay: { type: 'STRING' },
              title: { type: 'STRING' },
              subtitle: { type: 'STRING' },
              mobility: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'STRING' },
                    name: { type: 'STRING' },
                    duration: { type: 'STRING' },
                    focus: { type: 'STRING' }
                  },
                  required: ['id', 'name', 'duration', 'focus']
                }
              },
              exercises: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    id: { type: 'STRING' },
                    name: { type: 'STRING' },
                    targetGroup: { type: 'STRING' },
                    baseSets: { type: 'INTEGER' },
                    reps: { type: 'STRING' },
                    rest: { type: 'INTEGER' },
                    cadence: { type: 'STRING' },
                    defaultWeight: { type: 'NUMBER' },
                    tip: { type: 'STRING' }
                  },
                  required: ['id', 'name', 'targetGroup', 'baseSets', 'reps', 'rest', 'cadence', 'defaultWeight', 'tip']
                }
              }
            },
            required: ['id', 'dayName', 'shortDay', 'title', 'subtitle', 'mobility', 'exercises']
          }
        }
      }
    };

    try {
      const jsonText = await callGeminiAPI(payload);
      const parsedPlan = JSON.parse(jsonText);

      if (Array.isArray(parsedPlan) && parsedPlan.length > 0) {
        let nextWorkouts;
        if (scope === 'day') {
          const updatedDay = { ...parsedPlan[0], id: currentDayWorkout.id, dayName: currentDayWorkout.dayName, shortDay: currentDayWorkout.shortDay };
          const baseList = customAiWorkouts ? [...customAiWorkouts] : [...HYBRID_WORKOUT_TEMPLATE];
          const existsIdx = baseList.findIndex((d) => d.id === currentDayWorkout.id);
          if (existsIdx >= 0) {
            baseList[existsIdx] = updatedDay;
            nextWorkouts = baseList;
          } else {
            nextWorkouts = [...baseList, updatedDay];
          }
        } else {
          nextWorkouts = parsedPlan;
        }

        setCustomAiWorkouts(nextWorkouts);
        setSessionSets({});
        setShowArenaAiModal(false);
        setReformulatePrompt('');

        if (user) {
          const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
          await setDoc(
            profileRef,
            {
              customAiWorkouts: JSON.stringify(nextWorkouts),
              updatedAt: Date.now()
            },
            { merge: true }
          );
        }
        showToast(
          scope === 'day'
            ? `Treino de ${currentDayWorkout.dayName} reformulado pela IA!`
            : `Divisão de ${targetDaysMeta.length} dias reformulada pela IA!`,
          'emerald'
        );
      }
    } catch (error) {
      console.error('Erro ao gerar treino via IA:', error);
      showToast('A IA demorou a responder. Tente novamente em instantes.', 'rose');
    } finally {
      setIsGeneratingAiWorkout(false);
    }
  };

  // Trocar um único exercício imediatamente na Arena via IA (ex: Máquina ocupada)
  const swapSingleExerciseWithAI = async (exerciseToSwap, reasonText) => {
    if (!exerciseToSwap) return;
    setSwappingExerciseId(exerciseToSwap.id);
    const reason = reasonText || swapReasonPrompt || 'Aparelho ocupado na academia, preciso de alternativa equivalente com peso livre ou cabo';

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Substitua o exercício "${exerciseToSwap.name}" (grupo muscular alvo: "${exerciseToSwap.targetGroup}") por outro exercício biomecanicamente equivalente. Motivo do atleta na academia agora: "${reason}". Mantenha targetGroup igual a "${exerciseToSwap.targetGroup}".`
            }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING' },
            targetGroup: { type: 'STRING' },
            baseSets: { type: 'INTEGER' },
            reps: { type: 'STRING' },
            rest: { type: 'INTEGER' },
            cadence: { type: 'STRING' },
            defaultWeight: { type: 'NUMBER' },
            tip: { type: 'STRING' }
          },
          required: ['name', 'targetGroup', 'baseSets', 'reps', 'rest', 'cadence', 'defaultWeight', 'tip']
        }
      }
    };

    try {
      const jsonText = await callGeminiAPI(payload);
      const newExData = JSON.parse(jsonText);
      const newExerciseObj = {
        ...exerciseToSwap,
        ...newExData,
        id: `ex_swap_${Date.now()}`,
        targetGroup: exerciseToSwap.targetGroup
      };

      const baseList = customAiWorkouts ? [...customAiWorkouts] : [...HYBRID_WORKOUT_TEMPLATE];
      const updatedList = baseList.map((day) => {
        if (day.id !== currentDayWorkout.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) => (ex.id === exerciseToSwap.id ? newExerciseObj : ex))
        };
      });

      setCustomAiWorkouts(updatedList);
      setSwapReasonPrompt('');
      if (user) {
        const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
        await setDoc(profileRef, { customAiWorkouts: JSON.stringify(updatedList), updatedAt: Date.now() }, { merge: true });
      }
      showToast(`Exercício substituído por: ${newExerciseObj.name}`, 'emerald');
    } catch (e) {
      console.error('Erro ao substituir exercício:', e);
      showToast('Não foi possível trocar agora. Tente novamente.', 'rose');
    } finally {
      setSwappingExerciseId(null);
    }
  };

  // Exportar e Importar Backup JSON para uso diário seguro
  const exportUserDataJSON = () => {
    const backup = {
      app: 'AUREUS_FORJA_CORPORAL',
      exportedAt: new Date().toISOString(),
      profile,
      metrics,
      customAiWorkouts,
      lastExerciseWeights,
      checkins,
      workoutHistory
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aureus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup completo exportado com sucesso!', 'emerald');
  };

  const importUserDataJSON = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const parsed = JSON.parse(e.target.result);
        if (parsed.profile) setProfile(parsed.profile);
        if (parsed.metrics) setMetrics(parsed.metrics);
        if (parsed.customAiWorkouts) setCustomAiWorkouts(parsed.customAiWorkouts);
        if (parsed.lastExerciseWeights) setLastExerciseWeights(parsed.lastExerciseWeights);
        if (user) {
          const profileRef = doc(db, 'artifacts', appId, 'users', user.uid, 'profile', 'biometrics');
          await setDoc(
            profileRef,
            {
              profile: parsed.profile || profile,
              metrics: parsed.metrics || metrics,
              customAiWorkouts: parsed.customAiWorkouts ? JSON.stringify(parsed.customAiWorkouts) : null,
              lastExerciseWeights: parsed.lastExerciseWeights || lastExerciseWeights,
              updatedAt: Date.now()
            },
            { merge: true }
          );
        }
        showToast('Backup importado e sincronizado com sucesso!', 'emerald');
      } catch (err) {
        console.error('Erro ao importar JSON:', err);
        showToast('Arquivo de backup inválido.', 'rose');
      }
    };
    reader.readAsText(file);
  };

  const askAiCoach = async (customQuestion) => {
    const questionText = (customQuestion || aiCoachPrompt).trim();
    if (!questionText) return;

    const userMsg = { role: 'user', text: questionText };
    setAiCoachMessages((prev) => [...prev, userMsg]);
    setAiCoachPrompt('');
    setIsAskingCoach(true);

    const redSummary = goldenAnalysis.redZones.map((r) => `${r.shortLabel} (Delta ${r.delta}cm)`).join(', ');
    const greenSummary = goldenAnalysis.greenZones.map((g) => g.shortLabel).join(', ');

    const systemPrompt = `Você é o Coach Biomecânico IA do aplicativo AUREUS // FORJA CORPORAL.
Responda de forma direta, técnica, motivadora e estruturada em tópicos curtos (máximo 160 palavras).
Contexto real do atleta:
- Peso: ${metrics.peso}kg, Altura: ${metrics.altura}cm, Pulso: ${metrics.pulso}cm, Índice de Adônis: ${goldenAnalysis.indiceAdonisAtual} (Meta 1.618).
- Esporte complementar: ${profile.esporteComplementar}. Foco de mobilidade: ${profile.focoMobilidade}.
- Pontos Vermelhos no Avatar 3D (Precisam melhorar): ${redSummary || 'Nenhum'}.
- Pontos Verdes no Avatar 3D (Simetria OK): ${greenSummary || 'Em evolução'}.`;

    try {
      const replyText = await callGeminiAPI({
        contents: [{ role: 'user', parts: [{ text: questionText }] }],
        systemInstruction: { parts: [{ text: systemPrompt }] }
      });
      setAiCoachMessages((prev) => [...prev, { role: 'assistant', text: replyText }]);
    } catch (err) {
      console.error('Erro no Coach IA:', err);
      setAiCoachMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'Não consegui conectar ao servidor neural agora. Mas analisando seus Deltas: mantenha 15 a 18 séries semanais para suas zonas vermelhas e preserve 2 segundos de pico de contração!'
        }
      ]);
    } finally {
      setIsAskingCoach(false);
    }
  };

  // ==========================================
  // 8. CHECK-INS DE EVOLUÇÃO CORPORAL
  // ==========================================
  const handleRecordCheckin = async () => {
    if (!user) return;
    setIsSavingCheckin(true);
    try {
      const checkinsCol = collection(db, 'artifacts', appId, 'users', user.uid, 'checkins');
      await addDoc(checkinsCol, {
        note: checkinNote.trim() || `Check-in Biométrico #${checkins.length + 1}`,
        peso: metrics.peso,
        ombros: metrics.ombros,
        cintura: metrics.cintura,
        peito: metrics.peito,
        braco: metrics.braco,
        coxa: metrics.coxa,
        panturrilha: metrics.panturrilha,
        indiceAdonis: goldenAnalysis.indiceAdonisAtual,
        overallScore: goldenAnalysis.overallScore,
        dateFormatted: new Date().toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: 'short',
          year: 'numeric'
        }),
        timestamp: Date.now()
      });

      setCheckinNote('');
      showToast('Check-in Biométrico registrado na linha do tempo!', 'emerald');
    } catch (error) {
      console.error('Erro ao registrar check-in:', error);
      showToast('Não foi possível salvar o check-in.', 'rose');
    } finally {
      setIsSavingCheckin(false);
    }
  };

  const seedDemoEvolution = async () => {
    if (!user) return;
    setIsSavingCheckin(true);
    try {
      const checkinsCol = collection(db, 'artifacts', appId, 'users', user.uid, 'checkins');
      const now = Date.now();
      const dayMs = 86400 * 1000;

      const demoSnapshots = [
        {
          note: 'Mês 1 // Ponto de Partida',
          peso: 82.0,
          ombros: 116.5,
          cintura: 86.5,
          peito: 102.0,
          braco: 37.0,
          coxa: 57.5,
          panturrilha: 37.2,
          indiceAdonis: +(116.5 / 86.5).toFixed(3),
          overallScore: 86.2,
          dateFormatted: '90 dias atrás',
          timestamp: now - 90 * dayMs
        },
        {
          note: 'Mês 2 // Recalibração Híbrida',
          peso: 80.6,
          ombros: 118.4,
          cintura: 84.8,
          peito: 104.2,
          braco: 38.1,
          coxa: 58.8,
          panturrilha: 37.9,
          indiceAdonis: +(118.4 / 84.8).toFixed(3),
          overallScore: 89.5,
          dateFormatted: '45 dias atrás',
          timestamp: now - 45 * dayMs
        },
        {
          note: 'Mês 3 // Medição Atual',
          peso: metrics.peso,
          ombros: metrics.ombros,
          cintura: metrics.cintura,
          peito: metrics.peito,
          braco: metrics.braco,
          coxa: metrics.coxa,
          panturrilha: metrics.panturrilha,
          indiceAdonis: goldenAnalysis.indiceAdonisAtual,
          overallScore: goldenAnalysis.overallScore,
          dateFormatted: 'Hoje',
          timestamp: now
        }
      ];

      for (const snap of demoSnapshots) {
        await addDoc(checkinsCol, snap);
      }
      showToast('Histórico trimestral demonstrativo carregado!', 'gold');
    } catch (e) {
      console.error('Erro ao carregar dados demo:', e);
    } finally {
      setIsSavingCheckin(false);
    }
  };

  const deleteCheckinItem = async (id) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'checkins', id));
      showToast('Check-in removido.', 'gold');
    } catch (e) {
      console.error('Erro ao excluir check-in:', e);
    }
  };

  // Itens do Menu Lateral (Sidebar)
  const navItems = [
    {
      id: 'scanner',
      label: 'Scanner 3D & Simetria',
      sub: 'Avatar Holográfico & Deltas',
      icon: Eye,
      badge: `${goldenAnalysis.redZones.length} Foco`
    },
    {
      id: 'executar',
      label: 'Executar Treino (Arena)',
      sub: 'Logger Ao Vivo & Timer',
      icon: Dumbbell,
      badge: 'AO VIVO'
    },
    {
      id: 'ia',
      label: 'Arquitetura & IA',
      sub: 'Gerador Gemini & Rotina',
      icon: BrainCircuit,
      badge: customAiWorkouts ? 'IA Ativa' : 'Híbrido'
    },
    {
      id: 'evolucao',
      label: 'Evolução & Check-ins',
      sub: 'Linha do Tempo & Cargas',
      icon: TrendingUp
    },
    {
      id: 'questionario',
      label: 'Questionário Biométrico',
      sub: 'Reavaliar Medidas & Perfil',
      icon: Sliders
    }
  ];

  const selectedPartDetail = goldenAnalysis.parts[selectedPartKey] || goldenAnalysis.parts.ombros;

  // ==========================================
  // RENDERIZAÇÃO PRINCIPAL COM SIDEBAR LATERAL
  // ==========================================
  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100 font-sans flex selection:bg-amber-500/30 selection:text-amber-200">
      {/* TOAST DE NOTIFICAÇÃO FLUTUANTE */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 max-w-md animate-bounce">
          <div
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-2xl backdrop-blur-md ${
              notification.type === 'emerald'
                ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200'
                : notification.type === 'rose'
                ? 'bg-rose-950/95 border-rose-500/50 text-rose-200'
                : 'bg-[#131B2E]/95 border-amber-500/50 text-amber-200'
            }`}
          >
            <Sparkles className="w-5 h-5 shrink-0 text-amber-400" />
            <span className="text-sm font-semibold">{notification.message}</span>
          </div>
        </div>
      )}

      {/* BARRA DE ALERTA DE FIM DE DESCANSO */}
      {timerFinishedAlert && (
        <div className="fixed inset-x-0 top-0 z-50 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 px-4 py-3 shadow-2xl flex items-center justify-between">
          <div className="flex items-center gap-3 mx-auto">
            <Flame className="w-6 h-6 animate-pulse" />
            <span className="font-black tracking-wide text-xs sm:text-sm uppercase">
              Recuperação Completa! Ataque a próxima série mantendo a cadência biomecânica!
            </span>
            <button
              onClick={() => setTimerFinishedAlert(false)}
              className="ml-3 px-3 py-1 bg-slate-950 text-amber-400 rounded-lg text-xs font-bold hover:bg-slate-900 transition"
            >
              PRONTO
            </button>
          </div>
        </div>
      )}

      {/* OVERLAY MOBILE PARA SIDEBAR */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* ============================================================
          MENU LATERAL FIXO (SIDEBAR NAVIGATION)
      ============================================================ */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-[#0B0F17] border-r border-slate-800/80 flex flex-col justify-between transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Topo da Sidebar: Logo + Resumo Biométrico */}
        <div className="p-5 space-y-5 overflow-y-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#D4AF37] via-amber-500 to-yellow-700 p-[1px] shadow-lg shadow-amber-500/15">
                <div className="w-full h-full bg-[#0B0F17] rounded-[11px] flex items-center justify-center">
                  <span className="text-xl font-serif font-bold text-amber-400">Φ</span>
                </div>
              </div>
              <div>
                <h1 className="text-base font-black tracking-wider text-white leading-none">
                  AUREUS <span className="text-amber-400">//</span> 3D
                </h1>
                <span className="text-[10px] text-slate-400 font-medium">
                  Forja Corporal • Φ 1.618
                </span>
              </div>
            </div>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg bg-slate-800/80 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Card de Telemetria do Atleta na Sidebar */}
          <div className="bg-gradient-to-b from-[#131B2E] to-[#0E1422] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="truncate">
                <div className="text-[10px] uppercase tracking-wider text-amber-400 font-bold">
                  {profile.experiencia} • {profile.diasSemana}x/sem
                </div>
                <div className="text-sm font-extrabold text-white truncate">{profile.nome}</div>
              </div>
              <button
                onClick={() => {
                  setActiveTab('questionario');
                  setWizardStep(1);
                  setMobileMenuOpen(false);
                }}
                className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20 transition"
                title="Reavaliar Medidas"
              >
                <Sliders className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div className="bg-[#0B0F17]/90 p-2 rounded-xl border border-slate-800/80">
                <div className="text-[10px] text-slate-400">Índice Adônis</div>
                <div className="text-sm font-black text-amber-400">
                  {goldenAnalysis.indiceAdonisAtual} <span className="text-[10px] text-slate-500">/ 1.618</span>
                </div>
              </div>
              <div className="bg-[#0B0F17]/90 p-2 rounded-xl border border-slate-800/80">
                <div className="text-[10px] text-slate-400">Simetria Áurea</div>
                <div className="text-sm font-black text-emerald-400">
                  {goldenAnalysis.overallScore}%
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-800/80">
              <span className="text-rose-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                {goldenAnalysis.redZones.length} Prioridades
              </span>
              <span className="text-emerald-400 font-bold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                {goldenAnalysis.greenZones.length} Medidas OK
              </span>
            </div>
          </div>

          {/* Menu de Navegação Vertical */}
          <nav className="space-y-1.5">
            <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Módulos do Sistema
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border-amber-500/50 text-white shadow-lg'
                      : 'bg-transparent border-transparent text-slate-400 hover:bg-slate-900/80 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg ${
                        isActive ? 'bg-amber-500 text-slate-950' : 'bg-slate-800/80 text-slate-400'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="truncate">
                      <div className="text-xs font-extrabold leading-tight truncate">
                        {item.label}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">{item.sub}</div>
                    </div>
                  </div>
                  {item.badge && (
                    <span
                      className={`text-[9px] font-black px-2 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-amber-400 border border-amber-500/20'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Rodapé da Sidebar: Botão Rápido de IA + Guia Web/App + Status Cloud */}
        <div className="p-4 border-t border-slate-800/80 space-y-2.5 bg-[#090D15]">
          <button
            onClick={() => generatePersonalizedWorkoutWithAI({ scope: 'week' })}
            disabled={isGeneratingAiWorkout}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/15 hover:brightness-110 transition disabled:opacity-50"
          >
            <Wand2 className={`w-4 h-4 ${isGeneratingAiWorkout ? 'animate-spin' : ''}`} />
            {isGeneratingAiWorkout ? 'Recalibrando com IA...' : 'Reformular Semana (IA)'}
          </button>

          <button
            onClick={() => setShowDailyGuideModal(true)}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#131B2E] hover:bg-slate-800 border border-slate-700/80 text-slate-200 font-bold text-[11px] transition"
          >
            <Smartphone className="w-3.5 h-3.5 text-amber-400" />
            Instalar no Celular & Backup
          </button>

          <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" /> Cloud Sync Ativo
            </span>
            <span className="font-mono truncate max-w-[90px]">
              {authReady && user ? user.uid.slice(0, 8) : 'Online'}
            </span>
          </div>
        </div>
      </aside>

      {/* MODAL: COMO USAR NO DIA A DIA (INSTALAR WEB APP / PWA + BACKUP) */}
      {showDailyGuideModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111726] border border-amber-500/40 rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-amber-400" />
                <h3 className="text-lg font-black text-white">
                  Como Usar o AUREUS no Dia a Dia na Academia
                </h3>
              </div>
              <button
                onClick={() => setShowDailyGuideModal(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-amber-400 font-black uppercase">
                  1. Publicar Grátis (1 Clique)
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Para ter um link próprio (ex: <strong>aureus-treino.vercel.app</strong>) que abre direto no seu celular na Skyfit:
                </p>
                <ul className="list-disc list-inside text-slate-400 space-y-1">
                  <li>Crie um projeto React com Vite ou Next.js</li>
                  <li>Cole este arquivo único em <code className="text-amber-300">src/App.jsx</code></li>
                  <li>Suba gratuitamente na <strong>Vercel</strong>, <strong>Netlify</strong> ou <strong>Firebase Hosting</strong>.</li>
                </ul>
              </div>

              <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 space-y-2">
                <div className="text-emerald-400 font-black uppercase">
                  2. Transformar em App no Celular
                </div>
                <p className="text-slate-300 leading-relaxed">
                  Assim que abrir o site no navegador do celular:
                </p>
                <ul className="list-disc list-inside text-slate-400 space-y-1">
                  <li><strong>No iPhone (Safari):</strong> Toque em <em>Compartilhar</em> → <em>Adicionar à Tela de Início</em>.</li>
                  <li><strong>No Android (Chrome):</strong> Toque nos <em>3 pontos</em> → <em>Adicionar à tela inicial / Instalar aplicativo</em>.</li>
                  <li>Ele abrirá em tela cheia como um aplicativo nativo!</li>
                </ul>
              </div>
            </div>

            <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h4 className="text-sm font-black text-white">Backup Portátil de Segurança (JSON)</h4>
                <p className="text-xs text-slate-400">
                  Além do salvamento automático na nuvem, você pode baixar ou restaurar todas as suas medidas, cargas e treinos gerados pela IA.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={exportUserDataJSON}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs hover:brightness-110 transition"
                >
                  <Download className="w-3.5 h-3.5" /> Baixar Backup
                </button>
                <label className="cursor-pointer flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs transition">
                  <Upload className="w-3.5 h-3.5 text-emerald-400" /> Restaurar
                  <input type="file" accept=".json" onChange={importUserDataJSON} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================
          ÁREA DE CONTEÚDO PRINCIPAL (DIREITA)
      ============================================================ */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar Mobile & Breadcrumb Desktop */}
        <header className="sticky top-0 z-30 bg-[#070A10]/90 backdrop-blur-xl border-b border-slate-800/80 px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#131B2E] border border-slate-800 text-amber-400"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
                AUREUS // ENGENHARIA CORPORAL HÍBRIDA
              </div>
              <h2 className="text-sm sm:text-lg font-black text-white">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h2>
            </div>
          </div>

          {/* Atalhos Rápidos no Topo Direito */}
          <div className="flex items-center gap-2.5">
            {activeTab !== 'scanner' && (
              <button
                onClick={() => setActiveTab('scanner')}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#131B2E] border border-slate-800 text-xs font-bold text-slate-300 hover:text-white hover:border-amber-500/40 transition"
              >
                <Eye className="w-3.5 h-3.5 text-amber-400" /> Ver Avatar 3D
              </button>
            )}
            {activeTab !== 'executar' && (
              <button
                onClick={() => setActiveTab('executar')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition"
              >
                <Play className="w-3.5 h-3.5 fill-current" /> Abrir Arena de Treino
              </button>
            )}
          </div>
        </header>

        {/* CONTAINER DAS TELAS */}
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6">
          {/* ============================================================
              TELA 1: QUESTIONÁRIO BIOMÉTRICO INICIAL (WIZARD EM 3 ETAPAS)
          ============================================================ */}
          {activeTab === 'questionario' && (
            <div className="max-w-4xl mx-auto space-y-6">
              {/* Cabeçalho do Questionário */}
              <div className="bg-gradient-to-r from-[#131B2E] via-[#18223A] to-[#131B2E] border border-amber-500/40 rounded-2xl p-6 shadow-2xl">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-2 text-amber-400 text-xs font-black uppercase tracking-widest">
                      <Sparkles className="w-4 h-4" /> Calibração Inicial • Passo {wizardStep} de 3
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white">
                      Mapeamento Biométrico & Estrutura Óssea
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-300">
                      Insira suas medidas reais para pintarmos seu <strong>Avatar 3D Holográfico</strong> e
                      permitir que a <strong>Inteligência Artificial</strong> construa seu treino híbrido.
                    </p>
                  </div>

                  {onboardingCompleted && (
                    <button
                      onClick={() => setActiveTab('scanner')}
                      className="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-bold text-slate-200 transition shrink-0"
                    >
                      Ir direto ao Scanner 3D →
                    </button>
                  )}
                </div>

                {/* Barra de Progresso de Etapas */}
                <div className="grid grid-cols-3 gap-3 mt-6">
                  {[
                    { step: 1, title: '1. Perfil, Peso & Esporte' },
                    { step: 2, title: '2. Âncora Óssea & Tronco' },
                    { step: 3, title: '3. Membros & Geração IA' }
                  ].map((s) => (
                    <button
                      key={s.step}
                      onClick={() => setWizardStep(s.step)}
                      className={`p-3 rounded-xl border text-left transition ${
                        wizardStep === s.step
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : wizardStep > s.step
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                          : 'bg-[#0B0F17]/60 border-slate-800 text-slate-500'
                      }`}
                    >
                      <div className="text-xs font-black truncate">{s.title}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* ETAPA 1 DO QUESTIONÁRIO: PERFIL, IDADE, PESO, ALTURA E ESPORTES */}
              {wizardStep === 1 && (
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <UserCheck className="w-5 h-5 text-amber-400" />
                      <h3 className="text-lg font-bold text-white">
                        Etapa 1: Dados Base, Rotina & Modalidade Esportiva
                      </h3>
                    </div>
                    <span className="text-xs text-slate-400">Proporção de Adônis</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs text-slate-300 font-bold mb-1.5">
                        Seu Nome / Apelido
                      </label>
                      <input
                        type="text"
                        value={profile.nome}
                        onChange={(e) => handleProfileChange('nome', e.target.value)}
                        className="w-full bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 font-bold mb-1.5">
                        Idade (anos)
                      </label>
                      <input
                        type="number"
                        value={metrics.idade}
                        onChange={(e) => handleMetricChange('idade', e.target.value)}
                        className="w-full bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 font-bold mb-1.5">
                        Peso Corporal Atual (kg)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={metrics.peso}
                        onChange={(e) => handleMetricChange('peso', e.target.value)}
                        className="w-full bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-amber-300 font-bold mb-1.5">
                        Altura (cm) • Base Adônis
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={metrics.altura}
                        onChange={(e) => handleMetricChange('altura', e.target.value)}
                        className="w-full bg-[#0B0F17] border border-amber-500/50 rounded-xl px-3.5 py-2.5 text-amber-300 font-bold focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 font-bold mb-1.5">
                        Nível de Experiência
                      </label>
                      <select
                        value={profile.experiencia}
                        onChange={(e) => handleProfileChange('experiencia', e.target.value)}
                        className="w-full bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
                      >
                        <option value="Iniciante">Iniciante (0 a 1 ano)</option>
                        <option value="Intermediário">Intermediário (1 a 3 anos)</option>
                        <option value="Avançado">Avançado (+3 anos)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs text-slate-300 font-bold mb-1.5">
                        Esporte Complementar (Híbrido)
                      </label>
                      <select
                        value={profile.esporteComplementar}
                        onChange={(e) => handleProfileChange('esporteComplementar', e.target.value)}
                        className="w-full bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-white font-bold focus:outline-none focus:border-amber-500"
                      >
                        <option value="Futsal / Futebol & Vôlei">Futsal / Futebol & Vôlei</option>
                        <option value="Futevôlei & Beach Sports">Futevôlei & Beach Sports</option>
                        <option value="Corrida de Rua & Endurance">Corrida de Rua & Endurance</option>
                        <option value="Lutas / Artes Marciais">Lutas / Artes Marciais</option>
                        <option value="Apenas Musculação Clássica">Apenas Musculação Clássica</option>
                      </select>
                    </div>
                  </div>

                  {/* SELETOR INTERATIVO DE DIAS DA SEMANA NO QUESTIONÁRIO */}
                  <div className="bg-[#0B0F17] border border-amber-500/30 rounded-2xl p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <label className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                          <Calendar className="w-4 h-4" /> Marque os Dias da Semana que Você Vai Treinar
                        </label>
                        <p className="text-xs text-slate-400 mt-0.5">
                          A Inteligência Artificial vai distribuir seus blocos de hipertrofia, mobilidade e cardio exatamente nos dias marcados abaixo:
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-black self-start sm:self-auto">
                        {activeSelectedDays.length} {activeSelectedDays.length === 1 ? 'dia selecionado' : 'dias selecionados'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-7 gap-2 pt-1">
                      {ALL_WEEK_DAYS.map((d) => {
                        const isSelected = activeSelectedDays.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => toggleTrainingDay(d.id)}
                            className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                              isSelected
                                ? 'bg-gradient-to-b from-amber-500/25 to-amber-500/10 border-amber-400 text-white shadow-md shadow-amber-500/10'
                                : 'bg-[#111726] border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <span className="text-xs font-black tracking-wider">{d.short}</span>
                            <span className="text-[10px] font-medium truncate">{d.label}</span>
                            <span
                              className={`mt-1 w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                                isSelected ? 'bg-amber-400 text-slate-950 font-black' : 'bg-slate-800 text-slate-600'
                              }`}
                            >
                              {isSelected ? '✓' : '+'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-800">
                    <button
                      onClick={() => setWizardStep(2)}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 font-black text-sm shadow-lg hover:brightness-110 transition"
                    >
                      Próxima Etapa: Âncora Óssea & Tronco <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ETAPA 2 DO QUESTIONÁRIO: PULSO (ÂNCORA MCCALLUM) E TRONCO */}
              {wizardStep === 2 && (
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <Compass className="w-5 h-5 text-amber-400" />
                      <h3 className="text-lg font-bold text-white">
                        Etapa 2: Circunferência do Pulso & Medidas de Tronco (cm)
                      </h3>
                    </div>
                    <span className="text-xs text-amber-400 font-bold">
                      Meta Cintura: {goldenAnalysis.cinturaIdeal}cm | Meta Ombros: {goldenAnalysis.ombrosIdeais}cm
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="bg-[#0B0F17] p-4 rounded-xl border border-amber-500/50">
                      <label className="block text-xs text-amber-300 font-black mb-1">
                        Pulso (cm) • Âncora Óssea
                      </label>
                      <p className="text-[11px] text-slate-400 mb-2">
                        Meça logo acima do osso do punho. Base de cálculo da Fórmula de McCallum.
                      </p>
                      <input
                        type="number"
                        step="0.1"
                        value={metrics.pulso}
                        onChange={(e) => handleMetricChange('pulso', e.target.value)}
                        className="w-full bg-[#131B2E] border border-amber-500/40 rounded-lg px-3 py-2 text-white font-black text-base focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    {[
                      { key: 'ombros', label: 'Ombros / Deltoides (cm)', desc: `Meta Áurea: ${goldenAnalysis.ombrosIdeais} cm` },
                      { key: 'peito', label: 'Peitoral / Tórax (cm)', desc: `Meta McCallum: ${goldenAnalysis.peitoIdeal} cm` },
                      { key: 'cintura', label: 'Cintura Abdominal (cm)', desc: `Meta Adônis: ${goldenAnalysis.cinturaIdeal} cm` },
                      { key: 'quadril', label: 'Quadril / Glúteo (cm)', desc: `Meta McCallum: ${goldenAnalysis.quadrilIdeal} cm` },
                      { key: 'pescoco', label: 'Pescoço (cm)', desc: `Meta McCallum: ${goldenAnalysis.pescocoIdeal} cm` }
                    ].map((item) => (
                      <div key={item.key} className="bg-[#0B0F17] p-4 rounded-xl border border-slate-800">
                        <label className="block text-xs text-white font-bold mb-1">{item.label}</label>
                        <p className="text-[11px] text-amber-400/90 mb-2">{item.desc}</p>
                        <input
                          type="number"
                          step="0.1"
                          value={metrics[item.key]}
                          onChange={(e) => handleMetricChange(item.key, e.target.value)}
                          className="w-full bg-[#131B2E] border border-slate-700 rounded-lg px-3 py-2 text-white font-bold text-base focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                    <button
                      onClick={() => setWizardStep(1)}
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
                    >
                      <ChevronLeft className="w-4 h-4" /> Voltar
                    </button>
                    <button
                      onClick={() => setWizardStep(3)}
                      className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 font-black text-sm shadow-lg hover:brightness-110 transition"
                    >
                      Próxima Etapa: Braços & Pernas <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {/* ETAPA 3 DO QUESTIONÁRIO: MEMBROS SUPERIORES/INFERIORES E CONCLUSÃO */}
              {wizardStep === 3 && (
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                    <div className="flex items-center gap-2.5">
                      <Ruler className="w-5 h-5 text-amber-400" />
                      <h3 className="text-lg font-bold text-white">
                        Etapa 3: Membros Superiores, Inferiores & Foco Articular
                      </h3>
                    </div>
                    <span className="text-xs text-emerald-400 font-bold">
                      Simetria Calculada: {goldenAnalysis.overallScore}%
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { key: 'braco', label: 'Braço Contraído (cm)', desc: `Meta: ${goldenAnalysis.bracoIdeal} cm` },
                      { key: 'coxa', label: 'Coxa Média (cm)', desc: `Meta: ${goldenAnalysis.coxaIdeal} cm` },
                      { key: 'panturrilha', label: 'Panturrilha (cm)', desc: `Meta: ${goldenAnalysis.panturrilhaIdeal} cm` }
                    ].map((item) => (
                      <div key={item.key} className="bg-[#0B0F17] p-4 rounded-xl border border-slate-800">
                        <label className="block text-xs text-white font-bold mb-1">{item.label}</label>
                        <p className="text-[11px] text-amber-400 mb-2">{item.desc}</p>
                        <input
                          type="number"
                          step="0.1"
                          value={metrics[item.key]}
                          onChange={(e) => handleMetricChange(item.key, e.target.value)}
                          className="w-full bg-[#131B2E] border border-slate-700 rounded-lg px-3 py-2 text-white font-bold text-base focus:outline-none focus:border-amber-500"
                        />
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="block text-xs text-slate-300 font-bold mb-1.5">
                      Foco Principal de Mobilidade e Prevenção de Lesões
                    </label>
                    <input
                      type="text"
                      value={profile.focoMobilidade}
                      onChange={(e) => handleProfileChange('focoMobilidade', e.target.value)}
                      className="w-full bg-[#0B0F17] border border-slate-700 rounded-xl px-4 py-2.5 text-white font-medium text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  {/* Prévia do Diagnóstico Semafórico */}
                  <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-bold text-white">
                        Prévia do seu Scanner 3D:
                      </div>
                      <div className="text-xs text-slate-400">
                        <strong className="text-rose-400">
                          {goldenAnalysis.redZones.length} regiões em Vermelho
                        </strong>{' '}
                        (receberão foco extra) e{' '}
                        <strong className="text-emerald-400">
                          {goldenAnalysis.greenZones.length} regiões em Verde
                        </strong>{' '}
                        (medidas em dia!).
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-slate-800">
                    <button
                      onClick={() => setWizardStep(2)}
                      className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 text-slate-300 font-bold text-xs hover:bg-slate-700 transition"
                    >
                      <ChevronLeft className="w-4 h-4" /> Voltar
                    </button>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                      <button
                        onClick={() => saveBiometricsAndFinishWizard('scanner')}
                        disabled={isSavingMetrics}
                        className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-110 transition"
                      >
                        <Eye className="w-4 h-4" />
                        Concluir e Abrir Scanner 3D
                      </button>

                      <button
                        onClick={async () => {
                          await saveBiometricsAndFinishWizard('scanner');
                          generatePersonalizedWorkoutWithAI();
                        }}
                        disabled={isGeneratingAiWorkout}
                        className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-110 transition"
                      >
                        <Wand2 className="w-4 h-4" />
                        Salvar + Gerar Treino com IA
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              TELA 2: SCANNER 3D & SIMETRIA ÁUREA (DASHBOARD INTERATIVO)
          ============================================================ */}
          {activeTab === 'scanner' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* COLUNA ESQUERDA: AVATAR 3D HOLOGRÁFICO (5 COLUNAS) */}
              <div className="lg:col-span-5 space-y-4">
                <HolographicBody3D
                  parts={goldenAnalysis.parts}
                  selectedPartKey={selectedPartKey}
                  onSelectPart={(key) => setSelectedPartKey(key)}
                />

                {/* Card de Inspeção da Parte Clicada no Avatar 3D */}
                <div
                  className={`rounded-2xl p-5 border transition shadow-xl ${
                    selectedPartDetail.colorZone === 'red'
                      ? 'bg-rose-950/20 border-rose-500/50'
                      : selectedPartDetail.colorZone === 'amber'
                      ? 'bg-amber-950/20 border-amber-500/50'
                      : 'bg-emerald-950/20 border-emerald-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                        selectedPartDetail.colorZone === 'red'
                          ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                          : selectedPartDetail.colorZone === 'amber'
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {selectedPartDetail.statusLabel}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold">
                      Precisão: {selectedPartDetail.accuracy}%
                    </span>
                  </div>

                  <h3 className="text-lg font-black text-white">{selectedPartDetail.label}</h3>
                  <p className="text-xs text-slate-400 mb-3">
                    Fórmula Aplicada: {selectedPartDetail.formulaDesc}
                  </p>

                  <div className="grid grid-cols-3 gap-2.5 bg-[#0B0F17]/90 p-3 rounded-xl border border-slate-800">
                    <div>
                      <div className="text-[10px] text-slate-400">Medida Atual</div>
                      <div className="text-base font-black text-white">
                        {selectedPartDetail.current} cm
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Meta Áurea</div>
                      <div className="text-base font-black text-amber-400">
                        {selectedPartDetail.ideal} cm
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Volume Semanal</div>
                      <div className="text-base font-black text-emerald-400">
                        {selectedPartDetail.recommendedWeeklySets} séries
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* COLUNA DIREITA: PAINEL COMPLETO DE MEDIDAS E DELTAS (7 COLUNAS) */}
              <div className="lg:col-span-7 space-y-5">
                {/* Banner de Diagnóstico Geral */}
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-widest text-amber-400">
                        Diagnóstico em Tempo Real
                      </span>
                      <h3 className="text-lg font-black text-white">
                        Mapa Semafórico da Proporção Áurea (Φ = 1.618)
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setActiveTab('questionario')}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 transition flex items-center gap-1.5"
                      >
                        <Sliders className="w-3.5 h-3.5" /> Editar Medidas
                      </button>
                      <button
                        onClick={generatePersonalizedWorkoutWithAI}
                        disabled={isGeneratingAiWorkout}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 text-xs font-black transition flex items-center gap-1.5"
                      >
                        <Wand2 className="w-3.5 h-3.5" />
                        {isGeneratingAiWorkout ? 'Recalibrando...' : 'Adaptar Treino com IA'}
                      </button>
                    </div>
                  </div>

                  {/* Lista Interativa de Todas as Partes do Corpo */}
                  <div className="space-y-3">
                    {goldenAnalysis.partsArray.map((item) => {
                      const isSelected = item.key === selectedPartKey;
                      const isRed = item.colorZone === 'red';
                      const isAmber = item.colorZone === 'amber';

                      return (
                        <div
                          key={item.key}
                          onClick={() => setSelectedPartKey(item.key)}
                          className={`cursor-pointer rounded-xl p-3.5 border transition ${
                            isSelected
                              ? 'bg-[#172136] border-amber-400 shadow-lg'
                              : 'bg-[#0B0F17] border-slate-800/90 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`w-3 h-3 rounded-full shrink-0 ${
                                  isRed
                                    ? 'bg-rose-500 animate-pulse shadow-sm shadow-rose-500'
                                    : isAmber
                                    ? 'bg-amber-400'
                                    : 'bg-emerald-400'
                                }`}
                              />
                              <span className="font-bold text-sm text-white">{item.label}</span>
                              <span className="text-[11px] text-slate-500 hidden md:inline">
                                ({item.formulaDesc})
                              </span>
                            </div>

                            <span
                              className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border self-start sm:self-auto ${
                                isRed
                                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                  : isAmber
                                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              }`}
                            >
                              {item.statusLabel}
                            </span>
                          </div>

                          {/* Barra de Progresso Colorida */}
                          <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden mb-2">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isRed
                                  ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                                  : isAmber
                                  ? 'bg-gradient-to-r from-amber-500 to-yellow-400'
                                  : 'bg-gradient-to-r from-emerald-500 to-teal-400'
                              }`}
                              style={{ width: `${Math.min(100, item.accuracy)}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-4">
                              <span className="text-slate-400">
                                Atual: <strong className="text-white">{item.current} cm</strong>
                              </span>
                              <span className="text-slate-400">
                                Meta Áurea: <strong className="text-amber-400">{item.ideal} cm</strong>
                              </span>
                            </div>

                            <span
                              className={`font-bold ${
                                isRed ? 'text-rose-400' : isAmber ? 'text-amber-400' : 'text-emerald-400'
                              }`}
                            >
                              {item.delta > 0
                                ? `Faltam +${item.delta} cm`
                                : item.delta < 0
                                ? `${item.delta} cm ${item.isReductionTarget ? '(Reduzir)' : '(Acima)'}`
                                : 'Meta Cravada!'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              TELA 3: EXECUTAR TREINO ("MODO ARENA" REFORMULADO)
          ============================================================ */}
          {activeTab === 'executar' && currentDayWorkout && (
            <div className="space-y-6">
              {/* BARRA DE COMANDO DA ARENA (STOPWATCH + TONELAGEM + SELETOR DE DIA) */}
              <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 shadow-xl">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  {/* Esquerda: Título do Dia & Seletor Seg-Dom */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {dynamicWorkouts.map((day) => (
                        <button
                          key={day.id}
                          onClick={() => setSelectedDayId(day.id)}
                          className={`px-3 py-1 rounded-lg text-xs font-black transition ${
                            day.id === selectedDayId
                              ? 'bg-amber-500 text-slate-950 shadow-md'
                              : 'bg-[#0B0F17] text-slate-400 border border-slate-800 hover:text-white'
                          }`}
                        >
                          {day.shortDay}
                        </button>
                      ))}
                      <button
                        onClick={() => setShowArenaAiModal((prev) => !prev)}
                        className="ml-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 text-xs font-black flex items-center gap-1.5 transition"
                        title="Reformular treino de hoje ou mudar dias com a IA"
                      >
                        <Wand2 className="w-3.5 h-3.5" /> Reformular Treino (IA)
                      </button>
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-white">
                      {currentDayWorkout.title}
                    </h3>
                  </div>

                  {/* Direita: Métricas Ao Vivo da Sessão */}
                  <div className="flex flex-wrap items-center gap-3">
                    {/* Stopwatch da Sessão */}
                    <div className="bg-[#0B0F17] border border-slate-800 px-3.5 py-2 rounded-xl flex items-center gap-2.5">
                      <Clock className="w-4 h-4 text-emerald-400" />
                      <div>
                        <div className="text-[9px] uppercase text-slate-400">Tempo de Treino</div>
                        <div className="text-sm font-mono font-black text-white">
                          {formatTime(workoutElapsedSec)}
                        </div>
                      </div>
                      <button
                        onClick={() => setWorkoutStopwatchRunning((prev) => !prev)}
                        className="p-1 rounded bg-slate-800 text-slate-300 hover:text-white"
                      >
                        {workoutStopwatchRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </button>
                    </div>

                    {/* Progresso % */}
                    <div className="bg-[#0B0F17] border border-slate-800 px-3.5 py-2 rounded-xl">
                      <div className="text-[9px] uppercase text-slate-400">Progresso</div>
                      <div className="text-sm font-black text-emerald-400">
                        {currentSessionStats.completedSets}/{currentSessionStats.totalSets} séries (
                        {currentSessionStats.progressPct}%)
                      </div>
                    </div>

                    {/* Tonelagem Acumulada */}
                    <div className="bg-[#0B0F17] border border-slate-800 px-3.5 py-2 rounded-xl">
                      <div className="text-[9px] uppercase text-slate-400">Tonelagem Total</div>
                      <div className="text-sm font-black text-amber-400">
                        {currentSessionStats.tonnage.toLocaleString('pt-BR')} kg
                      </div>
                    </div>

                    <button
                      onClick={finishAndSaveWorkout}
                      disabled={isSavingWorkout}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs sm:text-sm shadow-lg shadow-emerald-500/20 hover:brightness-110 transition flex items-center gap-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {isSavingWorkout ? 'Salvando...' : 'Finalizar Treino'}
                    </button>
                  </div>
                </div>

                {/* SELETOR DE FASES DO TREINO HÍBRIDO (STEPPER DE 3 ETAPAS NA ARENA) */}
                <div className="grid grid-cols-3 gap-2.5 mt-4 pt-4 border-t border-slate-800/90">
                  {[
                    {
                      id: 'mobilidade',
                      title: 'Fase 1: Mobilidade & Reset',
                      sub: `${currentDayWorkout.mobility?.length || 0} exercícios articulares`,
                      icon: Activity
                    },
                    {
                      id: 'hipertrofia',
                      title: 'Fase 2: Forja de Hipertrofia',
                      sub: `${currentDayWorkout.exercises?.length || 0} exercícios (Guiado por Deltas)`,
                      icon: Dumbbell
                    },
                    {
                      id: 'cardio',
                      title: 'Fase 3: Cardio & Alongamento',
                      sub: cardioCompleted ? 'Concluído!' : 'Condicionamento Híbrido',
                      icon: Flame
                    }
                  ].map((phase) => {
                    const Icon = phase.icon;
                    const isActive = arenaPhase === phase.id;
                    return (
                      <button
                        key={phase.id}
                        onClick={() => setArenaPhase(phase.id)}
                        className={`p-3 rounded-xl border text-left transition flex items-center gap-3 ${
                          isActive
                            ? 'bg-amber-500/15 border-amber-400 text-white shadow-md'
                            : 'bg-[#0B0F17]/80 border-slate-800 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-400' : 'text-slate-500'}`} />
                        <div className="min-w-0">
                          <div className="text-xs font-black truncate">{phase.title}</div>
                          <div className="text-[10px] text-slate-400 truncate hidden sm:block">
                            {phase.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* PAINEL EXPANSÍVEL NA ARENA: REFORMULAR TREINO DE HOJE OU MUDAR DIAS COM IA */}
                {showArenaAiModal && (
                  <div className="mt-4 pt-4 border-t border-amber-500/30 bg-[#0B0F17]/95 rounded-xl p-4 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Wand2 className="w-4 h-4 text-amber-400" />
                        <h4 className="text-xs sm:text-sm font-black text-white uppercase tracking-wider">
                          Central Rápida de Reformulação IA & Dias de Treino
                        </h4>
                      </div>
                      <button
                        onClick={() => setShowArenaAiModal(false)}
                        className="text-xs text-slate-400 hover:text-white"
                      >
                        Fechar ✕
                      </button>
                    </div>

                    {/* Marcar/Desmarcar Dias da Semana direto na Arena */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-slate-400 mr-1">
                        Meus Dias de Treino:
                      </span>
                      {ALL_WEEK_DAYS.map((d) => {
                        const active = activeSelectedDays.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            onClick={() => toggleTrainingDay(d.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-black border transition ${
                              active
                                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                                : 'bg-[#111726] border-slate-800 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            {d.short} {active ? '✓' : '+'}
                          </button>
                        );
                      })}
                    </div>

                    {/* Chips de Reformulação Instantânea */}
                    <div className="flex flex-wrap gap-1.5">
                      {AI_REFORMULATION_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          disabled={isGeneratingAiWorkout}
                          onClick={() =>
                            generatePersonalizedWorkoutWithAI({
                              scope: preset.scope,
                              customPrompt: preset.prompt
                            })
                          }
                          className="px-3 py-1.5 rounded-xl bg-[#131B2E] hover:bg-amber-500/20 border border-slate-700 hover:border-amber-400 text-[11px] font-bold text-slate-200 transition"
                        >
                          ⚡ {preset.label}
                        </button>
                      ))}
                    </div>

                    {/* Pedido Livre para a IA */}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        placeholder="Ex: Academia lotada, troque supino e puxada por halteres..."
                        value={reformulatePrompt}
                        onChange={(e) => setReformulatePrompt(e.target.value)}
                        className="flex-1 bg-[#131B2E] border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                      />
                      <button
                        disabled={isGeneratingAiWorkout}
                        onClick={() =>
                          generatePersonalizedWorkoutWithAI({
                            scope: 'day',
                            customPrompt: reformulatePrompt
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs whitespace-nowrap hover:brightness-110 transition disabled:opacity-50"
                      >
                        {isGeneratingAiWorkout ? 'Reformulando...' : 'Reformular Hoje (IA)'}
                      </button>
                      <button
                        disabled={isGeneratingAiWorkout}
                        onClick={() =>
                          generatePersonalizedWorkoutWithAI({
                            scope: 'week',
                            customPrompt: reformulatePrompt
                          })
                        }
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-xs whitespace-nowrap transition disabled:opacity-50"
                      >
                        Reformular Semana
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* CONTEÚDO DA FASE 1: MOBILIDADE & RESET NEUROMUSCULAR */}
              {arenaPhase === 'mobilidade' && (
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <span className="text-xs font-bold uppercase text-sky-400">
                        Preparação Biomecânica ({profile.focoMobilidade})
                      </span>
                      <h3 className="text-lg font-black text-white">
                        Checklist de Mobilidade Articular & Ativação
                      </h3>
                    </div>
                    <button
                      onClick={() => setArenaPhase('hipertrofia')}
                      className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs self-start sm:self-auto"
                    >
                      Avançar para Musculação →
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {(currentDayWorkout.mobility || []).map((mob) => {
                      const isDone = !!mobilityChecked[mob.id];
                      return (
                        <div
                          key={mob.id}
                          onClick={() =>
                            setMobilityChecked((prev) => ({ ...prev, [mob.id]: !prev[mob.id] }))
                          }
                          className={`cursor-pointer p-4 rounded-xl border transition flex flex-col justify-between gap-3 ${
                            isDone
                              ? 'bg-emerald-950/30 border-emerald-500/50 text-emerald-200'
                              : 'bg-[#0B0F17] border-slate-800 hover:border-sky-500/40'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="text-[11px] font-bold text-sky-400">{mob.duration}</span>
                              <h4 className="font-bold text-sm text-white mt-0.5">{mob.name}</h4>
                            </div>
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                                isDone ? 'bg-emerald-500 text-slate-950' : 'border border-slate-600'
                              }`}
                            >
                              {isDone && <Check className="w-4 h-4 stroke-[3]" />}
                            </div>
                          </div>
                          <p className="text-xs text-slate-400 border-t border-slate-800/80 pt-2">
                            <strong>Foco:</strong> {mob.focus}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* CONTEÚDO DA FASE 2: COCKPIT DE HIPERTROFIA (EXERCÍCIO ATIVO + FILA LATERAL) */}
              {arenaPhase === 'hipertrofia' && activeExercise && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* PAINEL PRINCIPAL ESQUERDO: COCKPIT DO EXERCÍCIO EM EXECUÇÃO (8 COLUNAS) */}
                  <div className="lg:col-span-8 space-y-5">
                    <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
                      {/* Cabeçalho do Exercício Ativo com Semáforo do Avatar 3D */}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-800 pb-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black">
                              Exercício {activeExerciseIndex + 1} de {currentDayWorkout.exercises.length}
                            </span>
                            <span
                              className={`text-[11px] font-black px-2.5 py-0.5 rounded-full border ${
                                activeExercise.colorZone === 'red'
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                  : activeExercise.colorZone === 'amber'
                                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              }`}
                            >
                              {activeExercise.colorZone === 'red'
                                ? `ALVO VERMELHO NO 3D (${activeExercise.partLabel}: Faltam +${activeExercise.deltaValue}cm)`
                                : activeExercise.colorZone === 'amber'
                                ? `ALVO ÂMBAR NO 3D (${activeExercise.partLabel})`
                                : `ALVO VERDE NO 3D (${activeExercise.partLabel}: Manutenção)`}
                            </span>
                          </div>
                          <h3 className="text-xl sm:text-2xl font-black text-white">
                            {activeExercise.name}
                          </h3>
                          <p className="text-xs sm:text-sm text-slate-300">
                            💡 <strong>Dica Biomecânica:</strong> {activeExercise.tip}
                          </p>
                          {/* Botão Rápido: Aparelho Ocupado / Trocar Exercício Agora com IA */}
                          <div className="pt-2 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                              Aparelho ocupado? Trocar via IA:
                            </span>
                            {[
                              'Máquina ocupada: usar Halteres',
                              'Usar Polia / Cabo',
                              'Sem dor articular / Baixo impacto'
                            ].map((reason, rIdx) => (
                              <button
                                key={rIdx}
                                disabled={swappingExerciseId === activeExercise.id}
                                onClick={() => swapSingleExerciseWithAI(activeExercise, reason)}
                                className="px-2.5 py-1 rounded-lg bg-[#0B0F17] hover:bg-amber-500/20 border border-slate-800 hover:border-amber-500/40 text-[10px] font-bold text-amber-300 flex items-center gap-1 transition disabled:opacity-50"
                              >
                                <Repeat
                                  className={`w-3 h-3 ${
                                    swappingExerciseId === activeExercise.id ? 'animate-spin' : ''
                                  }`}
                                />
                                {reason}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Metas Técnicas do Exercício */}
                        <div className="flex items-center gap-3 bg-[#0B0F17] p-3 rounded-xl border border-slate-800 shrink-0 self-start">
                          <div className="text-center px-2">
                            <div className="text-[10px] uppercase text-slate-400">Reps Alvo</div>
                            <div className="text-sm font-black text-white">{activeExercise.reps}</div>
                          </div>
                          <div className="h-6 w-[1px] bg-slate-800" />
                          <div className="text-center px-2">
                            <div className="text-[10px] uppercase text-slate-400">Cadência</div>
                            <div className="text-sm font-black text-amber-400">
                              {activeExercise.cadence || '3-0-1-0'}
                            </div>
                          </div>
                          <div className="h-6 w-[1px] bg-slate-800" />
                          <div className="text-center px-2">
                            <div className="text-[10px] uppercase text-slate-400">Descanso</div>
                            <div className="text-sm font-black text-sky-400">{activeExercise.rest}s</div>
                          </div>
                        </div>
                      </div>

                      {/* TABELA DE SÉRIES COM STEPPERS RÁPIDOS DE CARGA E RPE */}
                      <div className="space-y-3">
                        <div className="hidden sm:grid sm:grid-cols-12 text-[11px] font-bold uppercase tracking-wider text-slate-400 px-3">
                          <div className="col-span-2">Série</div>
                          <div className="col-span-4">Carga (kg) + Ajuste Fino</div>
                          <div className="col-span-2">Repetições</div>
                          <div className="col-span-2">Esforço (RPE)</div>
                          <div className="col-span-2 text-right">Status</div>
                        </div>

                        {(sessionSets[activeExercise.id] || []).map((s, sIdx) => {
                          const isExtra = sIdx >= (activeExercise.baseSets || 3);
                          return (
                            <div
                              key={sIdx}
                              className={`grid grid-cols-1 sm:grid-cols-12 items-center gap-3 p-3 rounded-xl border transition ${
                                s.completed
                                  ? 'bg-emerald-950/25 border-emerald-500/50'
                                  : isExtra
                                  ? 'bg-rose-950/15 border-rose-500/30'
                                  : 'bg-[#0B0F17] border-slate-800'
                              }`}
                            >
                              {/* Coluna 1: Número da Série */}
                              <div className="sm:col-span-2 flex items-center justify-between sm:justify-start gap-2">
                                <span
                                  className={`text-xs font-black px-2.5 py-1 rounded-lg ${
                                    s.completed
                                      ? 'bg-emerald-500 text-slate-950'
                                      : isExtra
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                      : 'bg-slate-800 text-slate-200'
                                  }`}
                                >
                                  #{s.setNumber}
                                </span>
                                {isExtra && (
                                  <span className="text-[10px] font-bold text-rose-400">
                                    +Delta
                                  </span>
                                )}
                              </div>

                              {/* Coluna 2: Carga (kg) com botões -2.5 / +2.5 */}
                              <div className="sm:col-span-4 flex items-center gap-1.5">
                                <button
                                  onClick={() => stepSetWeight(activeExercise.id, sIdx, -2.5)}
                                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                                  title="-2.5 kg"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <div className="relative flex-1">
                                  <input
                                    type="number"
                                    step="0.5"
                                    value={s.weight}
                                    onChange={(e) =>
                                      updateSetField(activeExercise.id, sIdx, 'weight', e.target.value)
                                    }
                                    className="w-full bg-[#131B2E] border border-slate-700 rounded-lg px-3 py-2 text-center text-sm font-black text-white focus:outline-none focus:border-amber-500"
                                  />
                                  <span className="absolute right-2.5 top-2 text-[10px] text-slate-400">
                                    kg
                                  </span>
                                </div>
                                <button
                                  onClick={() => stepSetWeight(activeExercise.id, sIdx, 2.5)}
                                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold"
                                  title="+2.5 kg"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Coluna 3: Repetições com Stepper -1 / +1 */}
                              <div className="sm:col-span-2 flex items-center gap-1">
                                <button
                                  onClick={() => stepSetReps(activeExercise.id, sIdx, -1)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold"
                                  title="-1 rep"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <div className="relative flex-1">
                                  <input
                                    type="number"
                                    value={s.reps}
                                    onChange={(e) =>
                                      updateSetField(activeExercise.id, sIdx, 'reps', e.target.value)
                                    }
                                    className="w-full bg-[#131B2E] border border-slate-700 rounded-lg px-2 py-2 text-center text-sm font-black text-white focus:outline-none focus:border-amber-500"
                                  />
                                </div>
                                <button
                                  onClick={() => stepSetReps(activeExercise.id, sIdx, 1)}
                                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-bold"
                                  title="+1 rep"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>

                              {/* Coluna 4: RPE (Percepção de Esforço 6 a 10) */}
                              <div className="sm:col-span-2">
                                <select
                                  value={s.rpe || 8}
                                  onChange={(e) =>
                                    updateSetField(activeExercise.id, sIdx, 'rpe', e.target.value)
                                  }
                                  className="w-full bg-[#131B2E] border border-slate-700 rounded-lg px-2 py-2 text-xs font-bold text-amber-300 focus:outline-none focus:border-amber-500"
                                >
                                  <option value={7}>RPE 7 (3 na reserva)</option>
                                  <option value={8}>RPE 8 (2 na reserva)</option>
                                  <option value={9}>RPE 9 (1 na reserva)</option>
                                  <option value={10}>RPE 10 (Falha Máx)</option>
                                </select>
                              </div>

                              {/* Coluna 5: Botão Concluir Série */}
                              <div className="sm:col-span-2 flex justify-end">
                                <button
                                  onClick={() => toggleSetCompleted(activeExercise, sIdx)}
                                  className={`w-full py-2 px-3 rounded-xl font-black text-xs flex items-center justify-center gap-1.5 transition ${
                                    s.completed
                                      ? 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20'
                                      : 'bg-slate-800 text-slate-200 hover:bg-amber-500 hover:text-slate-950'
                                  }`}
                                >
                                  <Check className="w-4 h-4 stroke-[3]" />
                                  {s.completed ? 'Feito' : 'Concluir'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Rodapé do Cockpit: Adicionar Série Extra + Navegar entre Exercícios */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
                        <button
                          onClick={() => addExtraSetToExercise(activeExercise.id)}
                          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-bold text-amber-300 transition"
                        >
                          <Plus className="w-3.5 h-3.5" /> Adicionar Série Extra
                        </button>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setActiveExerciseIndex((prev) => Math.max(0, prev - 1))}
                            disabled={activeExerciseIndex === 0}
                            className="px-3.5 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-300 hover:text-white disabled:opacity-40"
                          >
                            ← Anterior
                          </button>
                          <button
                            onClick={() => {
                              if (activeExerciseIndex + 1 < currentDayWorkout.exercises.length) {
                                setActiveExerciseIndex((prev) => prev + 1);
                              } else {
                                setArenaPhase('cardio');
                              }
                            }}
                            className="px-4 py-2 rounded-xl bg-amber-500 text-slate-950 text-xs font-black hover:brightness-110 transition"
                          >
                            {activeExerciseIndex + 1 < currentDayWorkout.exercises.length
                              ? 'Próximo Exercício →'
                              : 'Ir para Cardio Final →'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* WIDGET DE CRONÔMETRO DE DESCANSO ENTRE SÉRIES */}
                    <div className="bg-[#111726] border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                          <Timer className={`w-6 h-6 ${timerRunning ? 'animate-spin' : ''}`} />
                        </div>
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Timer de Descanso Automático
                          </div>
                          <div className="text-2xl font-mono font-black text-white">
                            {formatTime(timerSeconds)}
                            <span className="text-xs text-slate-500 font-normal ml-2">
                              (Alvo: {timerTarget}s)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          onClick={() => adjustRestTimer(-15)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs font-bold text-slate-300 hover:text-white"
                        >
                          -15s
                        </button>
                        {[45, 60, 90, 120].map((sec) => (
                          <button
                            key={sec}
                            onClick={() => startRestTimer(sec)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                              timerTarget === sec && timerRunning
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-[#0B0F17] text-slate-300 border-slate-800 hover:border-amber-500/40'
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                        <button
                          onClick={() => adjustRestTimer(15)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs font-bold text-slate-300 hover:text-white"
                        >
                          +15s
                        </button>
                        <button
                          onClick={() => {
                            setTimerRunning(false);
                            setTimerSeconds(0);
                          }}
                          className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
                          title="Zerar"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* PAINEL LATERAL DIREITO DA ARENA: FILA DE EXERCÍCIOS DO DIA (4 COLUNAS) */}
                  <div className="lg:col-span-4 space-y-4">
                    <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                        <h4 className="font-bold text-sm text-white flex items-center gap-2">
                          <Layers className="w-4 h-4 text-amber-400" />
                          Fila de Exercícios ({currentDayWorkout.exercises.length})
                        </h4>
                        <button
                          onClick={() => setShowAddExerciseModal((prev) => !prev)}
                          className="text-xs font-bold text-amber-400 hover:text-amber-300 flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Novo
                        </button>
                      </div>

                      {showAddExerciseModal && (
                        <div className="bg-[#0B0F17] border border-amber-500/40 rounded-xl p-3 space-y-2">
                          <input
                            type="text"
                            placeholder="Nome do exercício extra..."
                            value={newExerciseName}
                            onChange={(e) => setNewExerciseName(e.target.value)}
                            className="w-full bg-[#131B2E] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => setShowAddExerciseModal(false)}
                              className="px-2.5 py-1 rounded text-xs text-slate-400"
                            >
                              Cancelar
                            </button>
                            <button
                              onClick={handleAddCustomExercise}
                              className="px-3 py-1 rounded-lg bg-amber-500 text-slate-950 text-xs font-black"
                            >
                              Adicionar
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="space-y-2">
                        {currentDayWorkout.exercises.map((ex, idx) => {
                          const sets = sessionSets[ex.id] || [];
                          const doneCount = sets.filter((s) => s.completed).length;
                          const allDone = sets.length > 0 && doneCount === sets.length;
                          const isCurrent = idx === activeExerciseIndex;

                          return (
                            <button
                              key={ex.id}
                              onClick={() => setActiveExerciseIndex(idx)}
                              className={`w-full p-3 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                                isCurrent
                                  ? 'bg-[#172136] border-amber-400 text-white shadow-md'
                                  : allDone
                                  ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-200'
                                  : 'bg-[#0B0F17] border-slate-800/90 text-slate-300 hover:border-slate-700'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`w-2 h-2 rounded-full shrink-0 ${
                                      ex.colorZone === 'red'
                                        ? 'bg-rose-500'
                                        : ex.colorZone === 'amber'
                                        ? 'bg-amber-400'
                                        : 'bg-emerald-400'
                                    }`}
                                  />
                                  <span className="text-xs font-bold truncate">{ex.name}</span>
                                </div>
                                <div className="text-[10px] text-slate-400 mt-0.5 pl-4">
                                  Alvo: {ex.partLabel} • {sets.length} séries
                                </div>
                              </div>

                              <span
                                className={`text-[11px] font-black px-2 py-0.5 rounded-lg shrink-0 ${
                                  allDone
                                    ? 'bg-emerald-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {doneCount}/{sets.length}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* CONTEÚDO DA FASE 3: CARDIO & ALONGAMENTO DESCOMPRESSIVO */}
              {arenaPhase === 'cardio' && (
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <span
                        className={`text-[11px] font-bold px-3 py-1 rounded-full border ${currentDayWorkout.cardioBlock.badgeColor}`}
                      >
                        {currentDayWorkout.cardioBlock.mode}
                      </span>
                      <h3 className="text-xl font-black text-white mt-2">
                        Bloco Final // Condicionamento Cardiovascular & Alongamento
                      </h3>
                    </div>

                    <button
                      onClick={() => setCardioCompleted((prev) => !prev)}
                      className={`px-5 py-3 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 border transition ${
                        cardioCompleted
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-lg'
                          : 'bg-[#0B0F17] text-slate-200 border-slate-700 hover:border-emerald-500/50'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {cardioCompleted ? 'Cardio & Alongamento Concluídos!' : 'Marcar Cardio como Feito'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-5 space-y-2">
                      <div className="text-xs font-black uppercase text-amber-400">
                        Prescrição Cardio ({currentDayWorkout.cardioBlock.caloriesEst})
                      </div>
                      <p className="text-sm text-white font-semibold">
                        {currentDayWorkout.cardioBlock.protocol}
                      </p>
                    </div>
                    <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-5 space-y-2">
                      <div className="text-xs font-black uppercase text-emerald-400">
                        Alongamento & Descompressão Articular
                      </div>
                      <p className="text-sm text-slate-300">
                        {currentDayWorkout.cardioBlock.stretching}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ============================================================
              TELA 4: ARQUITETURA DE TREINO & INTELIGÊNCIA ARTIFICIAL (GEMINI)
          ============================================================ */}
          {activeTab === 'ia' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* COLUNA ESQUERDA: SELETOR DE DIAS + CENTRAL DE REFORMULAÇÃO IA (7 COLUNAS) */}
              <div className="lg:col-span-7 space-y-5">
                <div className="bg-gradient-to-r from-[#131B2E] via-[#19233C] to-[#131B2E] border border-amber-500/40 rounded-2xl p-5 space-y-5 shadow-xl">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-amber-400 text-xs font-black uppercase tracking-widest">
                        <BrainCircuit className="w-4 h-4" /> Central de Reformulação de Treino IA
                      </div>
                      <h3 className="text-lg sm:text-xl font-black text-white">
                        Escolha Seus Dias e Peça Qualquer Ajuste à IA
                      </h3>
                      <p className="text-xs text-slate-300">
                        Marque os dias da semana que deseja treinar e diga como quer reformular sua rotina (ou use os atalhos de situação real abaixo).
                      </p>
                    </div>

                    {customAiWorkouts && (
                      <button
                        onClick={() => {
                          setCustomAiWorkouts(null);
                          showToast('Restaurado para o template algorítmico padrão.', 'gold');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 text-[11px] font-bold text-slate-300 hover:text-white self-start sm:self-auto shrink-0"
                      >
                        Restaurar Padrão
                      </button>
                    )}
                  </div>

                  {/* PASSO 1: SELETOR DE DIAS DE TREINO (SEG A DOM) */}
                  <div className="bg-[#0B0F17]/90 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" /> 1. Dias que quero treinar na semana ({activeSelectedDays.length}x/semana)
                      </span>
                      <span className="text-[11px] text-slate-400">Clique para marcar/desmarcar</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1.5">
                      {ALL_WEEK_DAYS.map((d) => {
                        const isSelected = activeSelectedDays.includes(d.id);
                        return (
                          <button
                            key={d.id}
                            onClick={() => toggleTrainingDay(d.id)}
                            className={`py-2.5 px-1 rounded-xl border text-center transition flex flex-col items-center gap-0.5 ${
                              isSelected
                                ? 'bg-amber-500 text-slate-950 border-amber-400 font-black shadow-md'
                                : 'bg-[#111726] border-slate-800 text-slate-500 hover:text-slate-300'
                            }`}
                          >
                            <span className="text-xs font-black">{d.short}</span>
                            <span className="text-[9px] font-bold">
                              {isSelected ? 'TREINO' : 'OFF'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* PASSO 2: CHIPS RÁPIDOS + CAMPO DE PEDIDO DE REFORMULAÇÃO PARA A IA */}
                  <div className="bg-[#0B0F17]/90 border border-slate-800 rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-emerald-400 uppercase tracking-wider">
                        2. O que você quer que a IA mude no seu treino?
                      </span>
                      <div className="flex items-center gap-1 bg-[#131B2E] p-1 rounded-lg border border-slate-800">
                        <button
                          onClick={() => setReformulateScope('week')}
                          className={`px-2.5 py-1 rounded text-[10px] font-black transition ${
                            reformulateScope === 'week'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Semana Inteira ({activeSelectedDays.length}d)
                        </button>
                        <button
                          onClick={() => setReformulateScope('day')}
                          className={`px-2.5 py-1 rounded text-[10px] font-black transition ${
                            reformulateScope === 'day'
                              ? 'bg-amber-500 text-slate-950'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Só {currentDayWorkout?.shortDay}
                        </button>
                      </div>
                    </div>

                    {/* Chips de Situações Reais */}
                    <div className="flex flex-wrap gap-1.5">
                      {AI_REFORMULATION_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          onClick={() => {
                            setReformulateScope(preset.scope);
                            setReformulatePrompt(preset.prompt);
                          }}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-[#131B2E] border border-slate-800 text-slate-300 hover:border-amber-400 hover:text-amber-300 transition text-left"
                        >
                          ✨ {preset.label}
                        </button>
                      ))}
                    </div>

                    <textarea
                      rows={2}
                      placeholder="Escreva qualquer pedido para a IA: ex. 'Quero focar mais em ombros e costas, substituir agachamento livre por leg press e deixar quinta-feira mais leve por causa do futsal'..."
                      value={reformulatePrompt}
                      onChange={(e) => setReformulatePrompt(e.target.value)}
                      className="w-full bg-[#131B2E] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />

                    <button
                      onClick={() =>
                        generatePersonalizedWorkoutWithAI({
                          scope: reformulateScope,
                          customPrompt: reformulatePrompt
                        })
                      }
                      disabled={isGeneratingAiWorkout}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-110 transition flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      <Wand2 className={`w-4 h-4 ${isGeneratingAiWorkout ? 'animate-spin' : ''}`} />
                      {isGeneratingAiWorkout
                        ? 'A IA está reformulando seu treino...'
                        : reformulateScope === 'day'
                        ? `Reformular Apenas ${currentDayWorkout?.dayName} com IA`
                        : `Reformular Minha Semana (${activeSelectedDays.length} Dias Marcados) com IA`}
                    </button>
                  </div>
                </div>

                {/* Abas dos Dias Marcados na Semana */}
                <div className="flex flex-wrap gap-2">
                  {dynamicWorkouts.map((day) => (
                    <button
                      key={day.id}
                      onClick={() => setSelectedDayId(day.id)}
                      className={`flex-1 min-w-[80px] p-3 rounded-xl border text-left transition ${
                        day.id === selectedDayId
                          ? 'bg-[#172136] border-amber-400 text-white'
                          : 'bg-[#111726] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-black text-amber-400">{day.shortDay}</div>
                      <div className="text-[11px] font-bold truncate mt-0.5">
                        {day.totalDaySets} séries
                      </div>
                    </button>
                  ))}
                </div>

                {/* Lista de Exercícios do Dia Selecionado */}
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h4 className="font-black text-white text-base">{currentDayWorkout.title}</h4>
                      <p className="text-xs text-slate-400">{currentDayWorkout.subtitle}</p>
                    </div>
                    <button
                      onClick={() => setActiveTab('executar')}
                      className="px-3.5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-black text-xs"
                    >
                      Treinar na Arena →
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {currentDayWorkout.exercises.map((ex, i) => (
                      <div
                        key={ex.id}
                        className="bg-[#0B0F17] border border-slate-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-amber-400">#{i + 1}</span>
                            <span className="font-bold text-sm text-white">{ex.name}</span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                ex.colorZone === 'red'
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-emerald-500/20 text-emerald-300'
                              }`}
                            >
                              {ex.partLabel}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{ex.tip}</p>
                        </div>

                        <div className="text-xs font-black text-amber-400 bg-[#131B2E] px-3 py-2 rounded-lg border border-slate-800 shrink-0">
                          {ex.totalSets} séries × {ex.reps}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* COLUNA DIREITA: IA COACH ÁUREO (CHAT CONSULTOR BIOMECÂNICO) (5 COLUNAS) */}
              <div className="lg:col-span-5 flex flex-col">
                <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 flex flex-col h-[600px] shadow-xl">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
                    <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/30">
                      <Bot className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-black text-white text-sm">IA Coach Biomecânico Áureo</h3>
                      <p className="text-[11px] text-slate-400">
                        Conectado às medidas do seu Avatar 3D e ao seu esporte
                      </p>
                    </div>
                  </div>

                  {/* Sugestões Rápidas de Perguntas */}
                  <div className="flex flex-wrap gap-1.5 py-3 border-b border-slate-800/80">
                    {[
                      'Como corrigir meus pontos vermelhos no 3D mais rápido?',
                      `Ajustar treino de pernas para ${profile.esporteComplementar}`,
                      'Como afinar a cintura para subir meu Índice de Adônis?'
                    ].map((q, idx) => (
                      <button
                        key={idx}
                        onClick={() => askAiCoach(q)}
                        disabled={isAskingCoach}
                        className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-[#0B0F17] border border-slate-800 text-amber-300 hover:border-amber-500/50 transition text-left"
                      >
                        {q}
                      </button>
                    ))}
                  </div>

                  {/* Histórico de Mensagens do Coach */}
                  <div className="flex-1 overflow-y-auto space-y-3 py-3 pr-1">
                    {aiCoachMessages.map((msg, i) => (
                      <div
                        key={i}
                        className={`p-3.5 rounded-xl text-xs leading-relaxed whitespace-pre-line ${
                          msg.role === 'user'
                            ? 'bg-amber-500/15 border border-amber-500/30 text-amber-100 ml-6'
                            : 'bg-[#0B0F17] border border-slate-800 text-slate-200 mr-4'
                        }`}
                      >
                        <div className="text-[10px] font-black uppercase mb-1 text-amber-400">
                          {msg.role === 'user' ? profile.nome : 'Arquiteto IA Aureus'}
                        </div>
                        {msg.text}
                      </div>
                    ))}
                    {isAskingCoach && (
                      <div className="bg-[#0B0F17] border border-slate-800 rounded-xl p-3 text-xs text-amber-400 animate-pulse">
                        Calculando biomecânica e proporções áureas...
                      </div>
                    )}
                  </div>

                  {/* Input de Pergunta */}
                  <div className="pt-3 border-t border-slate-800 flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Pergunte sobre exercícios, dores ou ajustes..."
                      value={aiCoachPrompt}
                      onChange={(e) => setAiCoachPrompt(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && askAiCoach()}
                      className="flex-1 bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
                    />
                    <button
                      onClick={() => askAiCoach()}
                      disabled={isAskingCoach}
                      className="p-2.5 rounded-xl bg-amber-500 text-slate-950 font-black hover:brightness-110 transition disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============================================================
              TELA 5: EVOLUÇÃO & CHECK-INS (HISTÓRICO CORPORAL E TREINOS)
          ============================================================ */}
          {activeTab === 'evolucao' && (
            <div className="space-y-6">
              <div className="bg-[#111726] border border-amber-500/30 rounded-2xl p-5">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4" /> Acompanhamento Mensal & Trimestral
                    </div>
                    <h2 className="text-xl font-bold text-white">
                      Registrar Check-in Biométrico na Linha do Tempo
                    </h2>
                    <p className="text-xs text-slate-400">
                      Salve suas medidas atuais, Peso ({metrics.peso} kg), Índice de Adônis (
                      {goldenAnalysis.indiceAdonisAtual}) e Simetria Áurea ({goldenAnalysis.overallScore}%).
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                    <input
                      type="text"
                      placeholder="Ex: Fim do Mês - Ganho de Ombro"
                      value={checkinNote}
                      onChange={(e) => setCheckinNote(e.target.value)}
                      className="bg-[#0B0F17] border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500 min-w-[230px]"
                    />
                    <button
                      onClick={handleRecordCheckin}
                      disabled={isSavingCheckin}
                      className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-amber-500 text-slate-950 font-black text-xs sm:text-sm shadow-lg hover:brightness-110 transition"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      Salvar Check-in
                    </button>
                    {checkins.length === 0 && (
                      <button
                        onClick={seedDemoEvolution}
                        disabled={isSavingCheckin}
                        className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold transition"
                      >
                        Simular 3 Meses
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-4">
                  <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
                      <TrendingUp className="w-5 h-5 text-amber-400" />
                      Linha do Tempo de Medidas ({checkins.length})
                    </h3>

                    {checkins.length === 0 ? (
                      <div className="text-center py-10 space-y-2">
                        <Ruler className="w-8 h-8 text-slate-600 mx-auto" />
                        <div className="text-sm font-bold text-slate-300">
                          Nenhum Check-in registrado ainda
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {checkins.map((chk) => (
                          <div
                            key={chk.id}
                            className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400">
                                  {chk.dateFormatted}
                                </span>
                                <h4 className="font-bold text-sm text-white">{chk.note}</h4>
                              </div>
                              <button
                                onClick={() => deleteCheckinItem(chk.id)}
                                className="text-slate-600 hover:text-rose-400"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                              <div className="bg-[#131B2E] p-2 rounded-lg">
                                <div className="text-[10px] text-slate-400">Simetria</div>
                                <div className="text-xs font-black text-emerald-400">
                                  {chk.overallScore}%
                                </div>
                              </div>
                              <div className="bg-[#131B2E] p-2 rounded-lg">
                                <div className="text-[10px] text-slate-400">Adônis</div>
                                <div className="text-xs font-black text-amber-400">
                                  {chk.indiceAdonis}
                                </div>
                              </div>
                              <div className="bg-[#131B2E] p-2 rounded-lg">
                                <div className="text-[10px] text-slate-400">Peso</div>
                                <div className="text-xs font-bold text-white">{chk.peso} kg</div>
                              </div>
                              <div className="bg-[#131B2E] p-2 rounded-lg">
                                <div className="text-[10px] text-slate-400">Ombros</div>
                                <div className="text-xs font-bold text-white">{chk.ombros} cm</div>
                              </div>
                              <div className="bg-[#131B2E] p-2 rounded-lg">
                                <div className="text-[10px] text-slate-400">Cintura</div>
                                <div className="text-xs font-bold text-white">{chk.cintura} cm</div>
                              </div>
                              <div className="bg-[#131B2E] p-2 rounded-lg">
                                <div className="text-[10px] text-slate-400">Braço</div>
                                <div className="text-xs font-bold text-white">{chk.braco} cm</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 space-y-4">
                  <div className="bg-[#111726] border border-slate-800 rounded-2xl p-5 space-y-4">
                    <h3 className="font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
                      <Trophy className="w-5 h-5 text-amber-400" />
                      Sessões Finalizadas na Arena ({workoutHistory.length})
                    </h3>

                    {workoutHistory.length === 0 ? (
                      <div className="text-center py-10 space-y-2">
                        <Dumbbell className="w-8 h-8 text-slate-600 mx-auto" />
                        <div className="text-sm font-bold text-slate-300">
                          Nenhum treino finalizado ainda
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {workoutHistory.map((wk) => (
                          <div
                            key={wk.id}
                            className="bg-[#0B0F17] border border-slate-800 rounded-xl p-4 space-y-2"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] text-amber-400 font-bold">
                                {wk.dateFormatted}
                              </span>
                              <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                                {wk.tonnage?.toLocaleString('pt-BR')} kg
                              </span>
                            </div>
                            <div className="font-bold text-sm text-white">{wk.title}</div>
                            <div className="text-xs text-slate-400">
                              Séries concluídas: <strong>{wk.completedSets}/{wk.totalSets}</strong>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}