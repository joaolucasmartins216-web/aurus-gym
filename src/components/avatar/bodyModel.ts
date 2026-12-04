/**
 * Modelo de proporções do avatar: transforma as medidas do usuário (cm) em dimensões da
 * estátua 3D (unidades de cena). Puro e testável — não depende de three.js.
 */
import type { BiometricMetrics, BodyPartKey } from '../../types';

/** Altura total da figura na cena, independente da altura real (a câmera é fixa). */
export const FIGURE_HEIGHT = 3.8;

/** Profundidade/largura do tronco (tronco é uma elipse achatada). */
export const TORSO_DEPTH_RATIO = 0.66;

export interface BodyDimensions {
  height: number;
  /** Converte fração da altura (0 = pés, 1 = topo da cabeça) em y da cena (centro em 0). */
  y: (fraction: number) => number;
  hipHalfWidth: number;
  waistHalfWidth: number;
  chestHalfWidth: number;
  shoulderHalfWidth: number;
  deltoidRadius: number;
  neckRadius: number;
  armRadius: number;
  thighRadius: number;
  calfRadius: number;
  headRadius: number;
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Faixas plausíveis (cm) para que medidas erradas não deformem a figura. */
const RANGES: Record<keyof Pick<
  BiometricMetrics,
  'altura' | 'ombros' | 'peito' | 'cintura' | 'quadril' | 'braco' | 'coxa' | 'panturrilha' | 'pescoco'
>, [number, number]> = {
  altura: [140, 215],
  ombros: [85, 160],
  peito: [70, 150],
  cintura: [55, 140],
  quadril: [70, 150],
  braco: [22, 55],
  coxa: [40, 85],
  panturrilha: [28, 55],
  pescoco: [28, 52]
};

const safe = (metrics: Partial<BiometricMetrics>, key: keyof typeof RANGES, fallback: number) => {
  const raw = Number(metrics[key]);
  const [min, max] = RANGES[key];
  return clamp(Number.isFinite(raw) && raw > 0 ? raw : fallback, min, max);
};

export function computeBodyDimensions(metrics: Partial<BiometricMetrics>): BodyDimensions {
  const altura = safe(metrics, 'altura', 178);
  const s = FIGURE_HEIGHT / altura; // unidades de cena por cm

  // Circunferência de elipse ≈ π(a+b) com b = k·a  →  a = C / (π(1+k))
  const ellipseHalf = (circ: number, k: number) => (circ / (Math.PI * (1 + k))) * s;
  const roundRadius = (circ: number) => (circ / (2 * Math.PI)) * s;

  const braco = safe(metrics, 'braco', 38);
  const armRadius = roundRadius(braco);

  return {
    height: FIGURE_HEIGHT,
    y: (fraction) => fraction * FIGURE_HEIGHT - FIGURE_HEIGHT / 2,
    hipHalfWidth: ellipseHalf(safe(metrics, 'quadril', 100), TORSO_DEPTH_RATIO),
    waistHalfWidth: ellipseHalf(safe(metrics, 'cintura', 84), TORSO_DEPTH_RATIO),
    chestHalfWidth: ellipseHalf(safe(metrics, 'peito', 104), TORSO_DEPTH_RATIO),
    // Ombros: medida inclui deltoides; a elipse é mais achatada nessa altura
    shoulderHalfWidth: ellipseHalf(safe(metrics, 'ombros', 120), 0.5),
    deltoidRadius: armRadius * 1.3,
    neckRadius: roundRadius(safe(metrics, 'pescoco', 39)),
    armRadius,
    thighRadius: roundRadius(safe(metrics, 'coxa', 58)),
    calfRadius: roundRadius(safe(metrics, 'panturrilha', 38)),
    headRadius: FIGURE_HEIGHT * 0.062
  };
}

/** Pontos (raio, fração da altura) do perfil do tronco, de baixo para cima. */
export function torsoProfile(d: BodyDimensions): Array<[number, number]> {
  return [
    [0.001, 0.455],
    [d.hipHalfWidth * 0.78, 0.47],
    [d.hipHalfWidth, 0.52],
    [(d.hipHalfWidth + d.waistHalfWidth) / 2, 0.575],
    [d.waistHalfWidth, 0.62],
    [(d.waistHalfWidth + d.chestHalfWidth) / 2, 0.67],
    [d.chestHalfWidth, 0.72],
    // Dorsais abrem o "V" até a linha dos ombros, onde o tronco encontra os deltoides
    [Math.max(d.chestHalfWidth * 1.04, d.shoulderHalfWidth * 0.78), 0.77],
    [Math.max(d.chestHalfWidth * 0.95, d.shoulderHalfWidth * 0.74), 0.792],
    // Trapézio desce em rampa até o pescoço
    [d.shoulderHalfWidth * 0.5, 0.812],
    [d.neckRadius * 1.45, 0.828],
    [d.neckRadius, 0.838]
  ];
}

/** Regiões do tronco por faixa de altura, para seleção e cores. */
export const TORSO_REGIONS: Array<{ key: BodyPartKey; from: number; to: number }> = [
  { key: 'quadril', from: 0.455, to: 0.575 },
  { key: 'cintura', from: 0.575, to: 0.67 },
  { key: 'peito', from: 0.67, to: 0.838 }
];

/** Cor de status da região na estátua: ouro = na proporção; âmbar = perto; cobre = prioridade. */
export const ZONE_TINTS = {
  green: 0xd8b56a,
  amber: 0xe0a347,
  red: 0xc0705c
} as const;

/** Quanto a cor de status se mistura ao ouro (0 = só ouro, 1 = só a cor de status). */
export const ZONE_TINT_STRENGTH = 0.6;
