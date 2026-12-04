/**
 * Avatar 3D do AURUS: estátua em ouro com a silhueta proporcional às medidas do usuário.
 * - Variante `full` (Scanner): controles de vista, toque para selecionar região, legenda.
 * - Variante `hero` (tela inicial): só a estátua girando devagar, sem controles.
 */
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BiometricMetrics, BodyPartAnalysis, BodyPartKey } from '../types';
import {
  computeBodyDimensions,
  TORSO_DEPTH_RATIO,
  TORSO_REGIONS,
  torsoProfile,
  ZONE_TINT_STRENGTH,
  ZONE_TINTS,
  type BodyDimensions
} from './avatar/bodyModel';

export interface HolographicBody3DProps {
  parts: Record<BodyPartKey, BodyPartAnalysis>;
  selectedPartKey?: BodyPartKey | null;
  onSelectPart?: (key: BodyPartKey) => void;
  metrics?: Partial<BiometricMetrics>;
  variant?: 'full' | 'hero';
  className?: string;
}

type ViewPreset = 'front' | 'profile' | 'back';

const GOLD_BASE = 0xd8b56a;

// ---------------------------------------------------------------------------
// Construção da figura
// ---------------------------------------------------------------------------

function sampleProfile(points: Array<[number, number]>, d: BodyDimensions, samples = 64) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([r, f]) => new THREE.Vector3(r, d.y(f), 0)),
    false,
    'centripetal'
  );
  return curve.getPoints(samples).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
}

/** Recorta o perfil entre duas alturas (y de cena), interpolando as bordas para encaixe perfeito. */
function sliceProfile(profile: THREE.Vector2[], yFrom: number, yTo: number) {
  const radiusAt = (y: number) => {
    for (let i = 0; i < profile.length - 1; i++) {
      const a = profile[i];
      const b = profile[i + 1];
      if ((y >= a.y && y <= b.y) || (y <= a.y && y >= b.y)) {
        const t = b.y === a.y ? 0 : (y - a.y) / (b.y - a.y);
        return a.x + (b.x - a.x) * t;
      }
    }
    return profile[profile.length - 1].x;
  };
  const inner = profile.filter((p) => p.y > yFrom && p.y < yTo);
  return [new THREE.Vector2(radiusAt(yFrom), yFrom), ...inner, new THREE.Vector2(radiusAt(yTo), yTo)];
}

/** Membro arredondado: perfil (raio, fração do comprimento 0=topo..1=ponta) girado em torno do eixo. */
function limbGeometry(length: number, radii: Array<[number, number]>) {
  const pts = radii
    .slice()
    .reverse()
    .map(([r, t]) => new THREE.Vector3(r, -t * length, 0));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const profile = curve.getPoints(40).map((p) => new THREE.Vector2(Math.max(0.0005, p.x), p.y));
  return new THREE.LatheGeometry(profile, 40);
}

interface FigureParts {
  group: THREE.Group;
  selectable: THREE.Mesh[];
  materials: Map<BodyPartKey | 'neutral', THREE.MeshPhysicalMaterial>;
}

function buildFigure(d: BodyDimensions): FigureParts {
  const group = new THREE.Group();
  const selectable: THREE.Mesh[] = [];
  const materials = new Map<BodyPartKey | 'neutral', THREE.MeshPhysicalMaterial>();

  const materialFor = (key: BodyPartKey | null) => {
    const id = key ?? 'neutral';
    let mat = materials.get(id);
    if (!mat) {
      mat = new THREE.MeshPhysicalMaterial({
        color: GOLD_BASE,
        metalness: 1,
        roughness: 0.3,
        clearcoat: 0.35,
        clearcoatRoughness: 0.25,
        emissive: 0x000000
      });
      materials.set(id, mat);
    }
    return mat;
  };

  const add = (geo: THREE.BufferGeometry, key: BodyPartKey | null, setup?: (m: THREE.Mesh) => void) => {
    const mesh = new THREE.Mesh(geo, materialFor(key));
    mesh.userData.partKey = key;
    setup?.(mesh);
    group.add(mesh);
    if (key) selectable.push(mesh);
    return mesh;
  };

  // Tronco: um perfil contínuo recortado em quadril / cintura / peito (sem emendas visíveis)
  const profile = sampleProfile(torsoProfile(d), d, 96);
  for (const region of TORSO_REGIONS) {
    const slice = sliceProfile(profile, d.y(region.from), d.y(region.to));
    add(new THREE.LatheGeometry(slice, 56), region.key, (m) => {
      m.scale.z = TORSO_DEPTH_RATIO;
    });
  }

  // Pescoço e cabeça
  add(limbGeometry(d.height * 0.06, [[d.neckRadius * 1.05, 0], [d.neckRadius, 0.5], [d.neckRadius * 0.92, 1]]), 'pescoco', (m) => {
    m.position.y = d.y(0.885);
  });
  add(new THREE.SphereGeometry(d.headRadius, 40, 32), null, (m) => {
    m.position.y = d.y(0.935);
    m.scale.set(0.86, 1.1, 0.98);
  });

  // Ombros (deltoides) e braços
  const shoulderY = d.y(0.79);
  for (const side of [-1, 1]) {
    const shoulderX = side * Math.max(d.chestHalfWidth * 0.95, d.shoulderHalfWidth - d.deltoidRadius * 0.55);

    add(new THREE.SphereGeometry(d.deltoidRadius, 32, 24), 'ombros', (m) => {
      m.position.set(shoulderX, shoulderY, 0);
      m.scale.set(1, 0.92, 0.9);
    });

    const arm = new THREE.Group();
    arm.position.set(shoulderX + side * d.deltoidRadius * 0.15, shoulderY - d.deltoidRadius * 0.2, 0);
    arm.rotation.z = side * 0.14;
    group.add(arm);

    const upperLen = d.height * 0.19;
    const upper = new THREE.Mesh(
      limbGeometry(upperLen, [
        [d.armRadius * 0.92, 0],
        [d.armRadius * 1.02, 0.45],
        [d.armRadius * 0.85, 0.75],
        [d.armRadius * 0.62, 1]
      ]),
      materialFor('braco')
    );
    upper.userData.partKey = 'braco';
    arm.add(upper);
    selectable.push(upper);

    // Cotovelo: esfera que fecha a junta quando o antebraço dobra
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(d.armRadius * 0.63, 24, 16), materialFor(null));
    elbow.position.y = -upperLen;
    arm.add(elbow);

    const fore = new THREE.Group();
    fore.position.y = -upperLen;
    fore.rotation.z = -side * 0.06;
    fore.rotation.x = -0.12;
    arm.add(fore);

    const foreLen = d.height * 0.155;
    fore.add(
      new THREE.Mesh(
        limbGeometry(foreLen, [
          [d.armRadius * 0.62, 0],
          [d.armRadius * 0.8, 0.25],
          [d.armRadius * 0.6, 0.7],
          [d.armRadius * 0.45, 1]
        ]),
        materialFor(null)
      )
    );

    const hand = new THREE.Mesh(new THREE.CapsuleGeometry(d.armRadius * 0.42, d.height * 0.05, 8, 16), materialFor(null));
    hand.position.y = -foreLen - d.height * 0.028;
    hand.scale.z = 0.6;
    fore.add(hand);
  }

  // Pernas
  for (const side of [-1, 1]) {
    const hipX = side * d.hipHalfWidth * 0.5;
    const thighLen = d.y(0.5) - d.y(0.285);
    add(
      limbGeometry(thighLen, [
        [d.thighRadius * 1.0, 0],
        [d.thighRadius * 1.02, 0.3],
        [d.thighRadius * 0.82, 0.7],
        [d.thighRadius * 0.58, 1]
      ]),
      'coxa',
      (m) => {
        m.position.set(hipX, d.y(0.5), 0);
        m.rotation.z = -side * 0.035;
      }
    );

    const calfTop = d.y(0.285);
    const calfLen = calfTop - d.y(0.045);
    add(
      limbGeometry(calfLen, [
        [d.thighRadius * 0.58, 0],
        [d.calfRadius * 1.0, 0.28],
        [d.calfRadius * 0.7, 0.65],
        [d.calfRadius * 0.45, 1]
      ]),
      'panturrilha',
      (m) => {
        m.position.set(hipX * 0.93, calfTop, -d.calfRadius * 0.1);
      }
    );

    // Joelho e tornozelo fecham as juntas
    add(new THREE.SphereGeometry(d.thighRadius * 0.6, 24, 16), null, (m) => {
      m.position.set(hipX * 0.965, calfTop, -d.calfRadius * 0.05);
    });
    add(new THREE.SphereGeometry(d.calfRadius * 0.46, 20, 14), null, (m) => {
      m.position.set(hipX * 0.93, d.y(0.045), -d.calfRadius * 0.1);
    });

    add(new THREE.CapsuleGeometry(d.calfRadius * 0.42, d.height * 0.06, 8, 16), null, (m) => {
      m.position.set(hipX * 0.93, d.y(0.03), d.height * 0.03);
      m.rotation.x = Math.PI / 2;
      m.scale.x = 1.15;
    });
  }

  return { group, selectable, materials };
}

function buildPedestal(d: BodyDimensions) {
  const group = new THREE.Group();
  const topY = d.y(0) - 0.01;

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.12, 0.16, 96),
    // Ônix fosco: absorve a luz para a estátua dourada se destacar
    new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 0.7, metalness: 0.15, envMapIntensity: 0.25 })
  );
  base.position.y = topY - 0.08;
  group.add(base);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.055, 0.012, 12, 128),
    new THREE.MeshPhysicalMaterial({ color: GOLD_BASE, metalness: 1, roughness: 0.25 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = topY;
  group.add(ring);

  // Sombra de contato suave
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 1.3),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = topY + 0.002;
  group.add(shadow);

  return group;
}

// ---------------------------------------------------------------------------
// Componente
// ---------------------------------------------------------------------------

export function HolographicBody3D({
  parts,
  selectedPartKey = null,
  onSelectPart,
  metrics = {},
  variant = 'full',
  className = ''
}: HolographicBody3DProps) {
  const isHero = variant === 'hero';
  const mountRef = useRef<HTMLDivElement>(null);
  const [autoRotate, setAutoRotate] = useState(isHero);
  const [showStatus, setShowStatus] = useState(true);
  const [view, setView] = useState<ViewPreset>('front');
  const [webglFailed, setWebglFailed] = useState(false);

  // Scanner abre de frente (parado); a versão da tela inicial gira devagar
  const rotationRef = useRef({ y: isHero ? 0.5 : 0, x: 0.03, targetY: isHero ? 0.5 : 0 });
  const autoRotateRef = useRef(autoRotate);
  const selectedRef = useRef(selectedPartKey);
  const onSelectRef = useRef(onSelectPart);
  const materialsRef = useRef<FigureParts['materials'] | null>(null);

  useEffect(() => void (autoRotateRef.current = autoRotate), [autoRotate]);
  useEffect(() => void (selectedRef.current = selectedPartKey), [selectedPartKey]);
  useEffect(() => void (onSelectRef.current = onSelectPart), [onSelectPart]);

  // Dimensões só mudam quando as medidas relevantes mudam
  const dimsKey = [
    metrics.altura,
    metrics.ombros,
    metrics.peito,
    metrics.cintura,
    metrics.quadril,
    metrics.braco,
    metrics.coxa,
    metrics.panturrilha,
    metrics.pescoco
  ].join('|');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    const camera = new THREE.PerspectiveCamera(isHero ? 30 : 32, width / height, 0.1, 100);
    camera.position.set(0, 0.25, isHero ? 9.2 : 9.6);
    camera.lookAt(0, -0.05, 0);

    // Luz de vitrine: principal quente, contraluz dourado e preenchimento frio bem leve
    scene.add(new THREE.AmbientLight(0xffffff, 0.15));
    const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xe6cc8a, 2.6);
    rim.position.set(-4, 3, -5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0x9fb4d0, 0.35);
    fill.position.set(-3, -1, 4);
    scene.add(fill);

    const dims = computeBodyDimensions(metrics);
    const figure = buildFigure(dims);
    materialsRef.current = figure.materials;
    const stage = new THREE.Group();
    stage.add(figure.group);
    stage.add(buildPedestal(dims));
    scene.add(stage);

    // --- Interação (ponteiro unificado: mouse e toque) ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let moved = 0;
    let lastX = 0;
    let lastY = 0;
    const el = renderer.domElement;
    el.style.touchAction = 'pan-y';

    const onDown = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (Math.abs(dx) > Math.abs(dy)) {
        rotationRef.current.targetY += dx * 0.012;
        if (moved > 6) setAutoRotate(false);
      }
      rotationRef.current.x = Math.max(-0.25, Math.min(0.3, rotationRef.current.x + dy * 0.002));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved > 8 || !onSelectRef.current) return;
      const rect = el.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObjects(figure.selectable, false)[0];
      const keyHit = hit?.object.userData.partKey as BodyPartKey | undefined;
      if (keyHit) onSelectRef.current(keyHit);
    };
    if (!isHero) {
      el.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }

    // --- Loop com pausa quando fora da tela ou com o app em segundo plano (economia de bateria) ---
    let frame = 0;
    let visible = true;
    const clock = new THREE.Clock();
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) loop();
    });
    observer.observe(container);

    const loop = () => {
      if (!visible || document.hidden) {
        frame = 0;
        return;
      }
      frame = requestAnimationFrame(loop);
      const t = clock.getElapsedTime();
      const rot = rotationRef.current;
      if (autoRotateRef.current && !dragging) rot.targetY += isHero ? 0.0035 : 0.005;
      rot.y += (rot.targetY - rot.y) * 0.12;
      stage.rotation.y = rot.y;
      stage.rotation.x = rot.x;
      figure.group.position.y = Math.sin(t * 1.2) * 0.012; // "respiração" sutil

      const pulse = 0.22 + Math.sin(t * 3) * 0.12;
      figure.materials.forEach((mat, id) => {
        const selected = id !== 'neutral' && id === selectedRef.current;
        mat.emissive.setHex(selected ? 0x6b5320 : 0x000000);
        mat.emissiveIntensity = selected ? 0.6 + pulse : 0;
      });
      renderer.render(scene, camera);
    };
    const onVisibility = () => {
      if (!document.hidden && !frame) loop();
    };
    document.addEventListener('visibilitychange', onVisibility);
    loop();

    const resizeObserver = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            (m as THREE.MeshBasicMaterial).map?.dispose();
            m.dispose();
          });
        }
      });
      envTexture.dispose();
      pmrem.dispose();
      renderer.dispose();
      materialsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dimsKey, isHero]);

  // Cores de status: ouro (na proporção), âmbar (perto), cobre (prioridade)
  useEffect(() => {
    const mats = materialsRef.current;
    if (!mats) return;
    mats.forEach((mat, id) => {
      if (id === 'neutral' || !showStatus) {
        mat.color.setHex(GOLD_BASE);
        return;
      }
      const zone = parts[id]?.colorZone ?? 'green';
      mat.color.setHex(GOLD_BASE).lerp(new THREE.Color(ZONE_TINTS[zone]), ZONE_TINT_STRENGTH);
    });
  }, [parts, showStatus, dimsKey, isHero]);

  const applyView = (preset: ViewPreset) => {
    setView(preset);
    setAutoRotate(false);
    const r = rotationRef.current;
    const base = Math.round(r.y / (Math.PI * 2)) * Math.PI * 2;
    r.targetY = base + (preset === 'front' ? 0 : preset === 'back' ? Math.PI : -Math.PI / 2);
  };

  if (webglFailed) {
    return (
      <div className={`lux-card rounded-2xl flex items-center justify-center text-center p-6 ${className}`}>
        <p className="text-sm text-muted">
          Este aparelho não conseguiu abrir a visualização 3D. Seus dados e análises continuam disponíveis abaixo.
        </p>
      </div>
    );
  }

  if (isHero) {
    return <div ref={mountRef} className={`w-full h-full ${className}`} aria-hidden="true" />;
  }

  const chip = (active: boolean) =>
    `px-3 h-8 rounded-full text-[11px] font-semibold tracking-wide transition-colors ${
      active ? 'bg-gold/15 text-gold-bright border border-gold/40' : 'text-muted border border-transparent'
    }`;

  return (
    <div
      data-testid="holographic-3d-canvas"
      className={`relative rounded-3xl overflow-hidden flex flex-col h-full lux-card ${className}`}
      style={{
        background:
          'radial-gradient(80% 55% at 50% 38%, rgba(201,169,97,0.14), transparent 70%), linear-gradient(180deg, #121110 0%, #080807 100%)'
      }}
    >
      <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-full bg-ink/70 backdrop-blur-md border border-white/[0.06] p-1">
          <button type="button" className={chip(view === 'front' && !autoRotate)} onClick={() => applyView('front')}>
            Frente
          </button>
          <button type="button" className={chip(view === 'profile' && !autoRotate)} onClick={() => applyView('profile')}>
            Perfil
          </button>
          <button type="button" className={chip(view === 'back' && !autoRotate)} onClick={() => applyView('back')}>
            Costas
          </button>
        </div>
        <div className="flex items-center gap-1 rounded-full bg-ink/70 backdrop-blur-md border border-white/[0.06] p-1">
          <button type="button" className={chip(autoRotate)} onClick={() => setAutoRotate((v) => !v)} aria-pressed={autoRotate}>
            360°
          </button>
          <button type="button" className={chip(showStatus)} onClick={() => setShowStatus((v) => !v)} aria-pressed={showStatus}>
            Status
          </button>
        </div>
      </div>

      <div ref={mountRef} className="w-full flex-1 min-h-0 cursor-grab active:cursor-grabbing" />

      <div className="absolute bottom-3 inset-x-3 z-10 flex items-center justify-center gap-4 text-[10.5px] font-semibold tracking-wide">
        {showStatus ? (
          <>
            <span className="flex items-center gap-1.5 text-gold-bright">
              <span className="w-2 h-2 rounded-full" style={{ background: '#D8B56A' }} /> Na proporção
            </span>
            <span className="flex items-center gap-1.5 text-warn">
              <span className="w-2 h-2 rounded-full" style={{ background: '#E0A347' }} /> Perto
            </span>
            <span className="flex items-center gap-1.5" style={{ color: '#D08A77' }}>
              <span className="w-2 h-2 rounded-full" style={{ background: '#C0705C' }} /> Prioridade
            </span>
          </>
        ) : (
          <span className="text-muted">Toque numa região para ver a análise · arraste para girar</span>
        )}
      </div>
    </div>
  );
}
