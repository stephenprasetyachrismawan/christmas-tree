import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles, useGLTF } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { PANORAMAS } from '../data/themes';
import { triggerHaptic } from '../utils/sound';
import type {
  LightPalette,
  LightsMode,
  PanoramaId,
  PlacedGift,
  PlacedOrnament,
  PresenceEntry,
  ThemeConfig,
  TopperType,
} from '../types';

export interface TreeScene3DProps {
  theme: ThemeConfig;
  panoramaId: PanoramaId;
  ornaments: PlacedOrnament[];
  gifts: PlacedGift[];
  lightsMode: LightsMode;
  lightPalette?: LightPalette;
  snowEnabled: boolean;
  topperEnabled: boolean;
  placementMode: boolean;
  selectedOrnamentId: string | null;
  selectedGiftId: string | null;
  presence: PresenceEntry[];
  currentUserId: string;
  readOnly?: boolean;
  onPlaceAtPoint: (pos: [number, number, number], normal: [number, number, number]) => void;
  onMoveOrnament: (
    ornamentId: string,
    pos: [number, number, number],
    normal: [number, number, number]
  ) => void;
  onSelectOrnament: (id: string | null) => void;
  onSelectGift: (id: string | null) => void;
  onDragStateChange?: (dragging: boolean) => void;
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>;
}

const TREE_MODELS = {
  pine: './models/pine-tree.glb',
  snowy: './models/snowy-pine-tree.glb',
} as const;

const ORNAMENT_GLB: Partial<Record<PlacedOrnament['kind'], { url: string; targetSize: number }>> = {
  bell: { url: './models/jingle-bells.glb', targetSize: 0.22 },
  stocking: { url: './models/christmas-stocking.glb', targetSize: 0.26 },
  snowflake: { url: './models/snowflake-decoration.glb', targetSize: 0.24 },
  lantern: { url: './models/star-lantern.glb', targetSize: 0.26 },
};

const GIFT_GLB = './models/gift-box.glb';

useGLTF.preload(TREE_MODELS.pine);
useGLTF.preload(TREE_MODELS.snowy);
useGLTF.preload(GIFT_GLB);

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Create a soft radial-gradient glow texture once for bright additive twinkling fairy lights
function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 245, 200, 0.85)');
  grad.addColorStop(0.65, 'rgba(255, 215, 120, 0.22)');
  grad.addColorStop(1, 'rgba(255, 200, 80, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---------------- 360° PANORAMIC ENVIRONMENT DOME ----------------

function PanoramaDome({ panoramaId }: { panoramaId: PanoramaId }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const url = useMemo(
    () => PANORAMAS.find((p) => p.id === panoramaId)?.url || PANORAMAS[0].url,
    [panoramaId]
  );

  useEffect(() => {
    const loader = new THREE.TextureLoader();
    let active = true;
    loader.load(url, (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.mapping = THREE.EquirectangularReflectionMapping;
      setTexture(tex);
    });
    return () => {
      active = false;
    };
  }, [url]);

  useEffect(() => () => texture?.dispose(), [texture]);

  if (!texture) return null;

  return (
    <mesh scale={[-1, 1, 1]} position={[0, 1.5, 0]}>
      <sphereGeometry args={[24, 48, 32]} />
      <meshBasicMaterial
        key={url}
        map={texture}
        side={THREE.BackSide}
        color="#d4d0c9"
        depthWrite={false}
      />
    </mesh>
  );
}

const LIGHT_PALETTES: Record<LightPalette, string[] | null> = {
  theme: null,
  multicolor: ['#FF3B30', '#FFD60A', '#30D158', '#0A84FF', '#FF9F0A'],
  warm: ['#FFE29A', '#FFC55C', '#FFF3D1'],
  ice: ['#D8F3FF', '#8CD3FF', '#FFFFFF'],
};

// ---------------- REALISTIC WIDE PINE TREE + TREE-HUGGING LIGHTS ----------------

function RealisticTreeAndLights({
  theme,
  lightsMode,
  lightPalette = 'multicolor',
  placementMode,
  isDraggingOrnament,
  onPlaceAtPoint,
  onDragMoveOnTree,
}: {
  theme: ThemeConfig;
  lightsMode: LightsMode;
  lightPalette?: LightPalette;
  placementMode: boolean;
  isDraggingOrnament: boolean;
  onPlaceAtPoint: (pos: [number, number, number], normal: [number, number, number]) => void;
  onDragMoveOnTree: (pos: [number, number, number], normal: [number, number, number]) => void;
}) {
  const isSnowy = theme.frostAmount >= 0.4;
  const modelUrl = isSnowy ? TREE_MODELS.snowy : TREE_MODELS.pine;
  const { scene } = useGLTF(modelUrl);
  const downRef = useRef<{ x: number; y: number } | null>(null);

  const glowTexture = useMemo(() => createGlowSpriteTexture(), []);
  useEffect(() => () => glowTexture.dispose(), [glowTexture]);

  const activeLightColors = useMemo(
    () => LIGHT_PALETTES[lightPalette] || theme.lightColors,
    [lightPalette, theme.lightColors]
  );

  // Normalize wide, full Christmas tree proportions
  const { normalizedScene, bulbPoints, wireGeo } = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = 3.72;
    const s = targetHeight / Math.max(0.01, size.y);
    // Slightly fuller/wider X & Z so it looks like a lush classic Christmas tree
    const sx = s * 1.14;
    clone.scale.set(sx, s, sx);
    clone.position.set(-center.x * sx, -box.min.y * s + 0.14, -center.z * sx);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    clone.updateMatrixWorld(true);

    // Raycast inward onto the ACTUAL GLB tree mesh so fairy lights hug every branch tightly!
    const raycaster = new THREE.Raycaster();
    const hitPts: { pos: [number, number, number]; color: string }[] = [];
    const wirePts: THREE.Vector3[] = [];
    const totalBulbs = 88;
    const turns = 6.5;

    for (let i = 0; i < totalBulbs; i++) {
      const t = i / (totalBulbs - 1);
      const y = 0.68 + t * 2.88;
      const angle = t * turns * Math.PI * 2;
      const dirIn = new THREE.Vector3(-Math.cos(angle), 0, -Math.sin(angle)).normalize();
      const origin = new THREE.Vector3(Math.cos(angle) * 3.2, y, Math.sin(angle) * 3.2);
      raycaster.set(origin, dirIn);
      const hits = raycaster.intersectObject(clone, true);

      let pt: THREE.Vector3;
      if (hits.length > 0) {
        pt = hits[0].point.clone().addScaledVector(dirIn, -0.02);
      } else {
        const fallbackR = (1 - t) * 1.15 + 0.08;
        pt = new THREE.Vector3(Math.cos(angle) * fallbackR, y, Math.sin(angle) * fallbackR);
      }

      wirePts.push(pt);
      hitPts.push({
        pos: [pt.x, pt.y, pt.z],
        color: activeLightColors[i % activeLightColors.length],
      });
    }

    const curve = new THREE.CatmullRomCurve3(wirePts);
    const tube = new THREE.TubeGeometry(curve, 160, 0.007, 5, false);

    return { normalizedScene: clone, bulbPoints: hitPts, wireGeo: tube };
  }, [scene, activeLightColors]);

  useEffect(() => () => wireGeo.dispose(), [wireGeo]);

  // Animate vivid twinkling on both bulb spheres and additive glow sprites
  const bulbMatRefs = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const spriteRefs = useRef<(THREE.Sprite | null)[]>([]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    for (let idx = 0; idx < bulbPoints.length; idx++) {
      const mat = bulbMatRefs.current[idx];
      const spr = spriteRefs.current[idx];
      let energy = 1;
      if (lightsMode === 'off') {
        energy = 0;
      } else if (lightsMode === 'steady') {
        energy = 0.92 + 0.08 * Math.sin(time * 2 + idx);
      } else if (lightsMode === 'twinkle') {
        const wave = 0.5 + 0.5 * Math.sin(time * 4.4 + idx * 1.9);
        energy = 0.12 + 0.88 * Math.pow(wave, 1.8);
      } else {
        // wave
        const wave = 0.5 + 0.5 * Math.sin(time * 4.8 - idx * 0.34);
        energy = 0.08 + 0.92 * Math.pow(wave, 1.6);
      }

      if (mat) {
        mat.opacity = lightsMode === 'off' ? 0.2 : 0.45 + 0.55 * energy;
      }
      if (spr) {
        spr.visible = lightsMode !== 'off';
        const s = 0.09 + energy * 0.19;
        spr.scale.set(s, s, 1);
        (spr.material as THREE.SpriteMaterial).opacity = energy * 0.95;
      }
    }
  });

  const computeFlushSurfacePoint = (
    pt: THREE.Vector3
  ): { pos: [number, number, number]; normal: [number, number, number] } => {
    const y = Math.max(0.55, Math.min(3.62, pt.y));
    const radial = new THREE.Vector3(pt.x, 0, pt.z);
    if (radial.lengthSq() < 0.0001) radial.set(0, 0, 1);
    radial.normalize();
    // Flush directly against the needles (+0.008) so ornament NEVER floats!
    return {
      pos: [
        Number((pt.x + radial.x * 0.008).toFixed(3)),
        Number(y.toFixed(3)),
        Number((pt.z + radial.z * 0.008).toFixed(3)),
      ],
      normal: [Number(radial.x.toFixed(3)), 0, Number(radial.z.toFixed(3))],
    };
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!placementMode) return;
    downRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDraggingOrnament) return;
    e.stopPropagation();
    const { pos, normal } = computeFlushSurfacePoint(e.point);
    onDragMoveOnTree(pos, normal);
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!placementMode || !downRef.current) return;
    const dx = e.clientX - downRef.current.x;
    const dy = e.clientY - downRef.current.y;
    downRef.current = null;
    if (Math.hypot(dx, dy) > 10) return;

    e.stopPropagation();
    const { pos, normal } = computeFlushSurfacePoint(e.point);
    onPlaceAtPoint(pos, normal);
  };

  return (
    <group>
      <primitive
        object={normalizedScene}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      />

      {/* Tightly raytraced fairy light wire */}
      <mesh geometry={wireGeo}>
        <meshStandardMaterial color="#18241d" roughness={0.9} />
      </mesh>

      {/* Vivid twinkling fairy light bulbs + additive glow sprites */}
      {bulbPoints.map((b, idx) => (
        <group key={idx} position={b.pos}>
          <mesh>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshBasicMaterial
              ref={(el) => {
                bulbMatRefs.current[idx] = el;
              }}
              color={b.color}
              transparent
              opacity={1}
              toneMapped={false}
            />
          </mesh>
          <sprite
            ref={(el) => {
              spriteRefs.current[idx] = el;
            }}
            scale={[0.2, 0.2, 1]}
          >
            <spriteMaterial
              map={glowTexture}
              color={b.color}
              transparent
              opacity={0.85}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </sprite>
        </group>
      ))}

      {/* Planter pot & cozy tree skirt */}
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.32, 0.38, 24]} />
        <meshStandardMaterial color="#3c261a" roughness={0.82} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.022, 10, 32]} />
        <meshStandardMaterial color="#DFBE74" roughness={0.32} metalness={0.78} />
      </mesh>

      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.82, 48]} />
        <meshStandardMaterial color={theme.rugColor} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.017, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.75, 1.82, 48]} />
        <meshStandardMaterial color={theme.garlandColor} roughness={0.55} metalness={0.28} />
      </mesh>
    </group>
  );
}

// ---------------- GOLDEN BETHLEHEM CROSS CHRISTMAS STAR TOPPER ----------------

function TreeTopper3D({ enabled }: { type: TopperType; enabled: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  // Classic Bethlehem 4-point cross star with graceful elongated lower ray + 4 delicate diagonal burst rays
  const crossStarGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const pts: [number, number][] = [
      [0, 0.34],       // top ray
      [0.042, 0.095],
      [0.125, 0.13],   // top-right diagonal ray
      [0.088, 0.042],
      [0.29, 0],       // right ray
      [0.088, -0.042],
      [0.125, -0.13],  // bottom-right diagonal ray
      [0.042, -0.095],
      [0, -0.44],      // elongated bottom cross ray
      [-0.042, -0.095],
      [-0.125, -0.13], // bottom-left diagonal ray
      [-0.088, -0.042],
      [-0.29, 0],      // left ray
      [-0.088, 0.042],
      [-0.125, 0.13],  // top-left diagonal ray
      [-0.042, 0.095],
    ];
    pts.forEach(([x, y], i) => {
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    });
    shape.closePath();

    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
  }, []);

  useEffect(() => () => crossStarGeo.dispose(), [crossStarGeo]);
  useFrame(({ clock }) => {
    if (groupRef.current) groupRef.current.rotation.y = clock.getElapsedTime() * 0.42;
  });

  if (!enabled) return null;

  return (
    <group ref={groupRef} position={[0, 4.14, 0]}>
      <pointLight color="#FFE6A3" intensity={2.8} distance={4.5} />
      <mesh geometry={crossStarGeo} position={[0, 0, -0.024]} castShadow>
        <meshPhysicalMaterial
          color="#F7D674"
          emissive="#E5AE32"
          emissiveIntensity={0.78}
          metalness={0.92}
          roughness={0.14}
          clearcoat={0.85}
        />
      </mesh>
      {/* Glowing center jewel */}
      <mesh position={[0, 0, 0.032]}>
        <octahedronGeometry args={[0.052, 0]} />
        <meshBasicMaterial color="#FFF8D6" toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------- VIVID 3D POLAROID PHOTO ORNAMENT ----------------

function PhotoFrameMesh({
  photoData,
  placedByName,
  accentColor,
}: {
  photoData?: string;
  placedByName: string;
  accentColor: string;
}) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!photoData) {
      setTexture(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let active = true;
    img.onload = () => {
      if (!active) return;
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      setTexture(tex);
    };
    img.src = photoData;
    return () => {
      active = false;
    };
  }, [photoData]);

  useEffect(() => () => texture?.dispose(), [texture]);

  const captionTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#FAF6EE';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#4B4B4B';
    ctx.font = '700 22px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(placedByName.slice(0, 16), 128, 32);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [placedByName]);

  useEffect(() => () => captionTex.dispose(), [captionTex]);

  return (
    <group>
      {/* Hanging golden clip */}
      <mesh position={[0, 0.165, 0]}>
        <torusGeometry args={[0.024, 0.005, 8, 16]} />
        <meshStandardMaterial color={accentColor} metalness={0.9} roughness={0.2} />
      </mesh>
      {/* Polaroid white body */}
      <mesh castShadow>
        <boxGeometry args={[0.25, 0.31, 0.016]} />
        <meshBasicMaterial color="#FAF6EE" />
      </mesh>
      {/* Keyed meshBasicMaterial ensures Three.js always compiles with USE_MAP when photo loads! */}
      <mesh position={[0, 0.028, 0.011]}>
        <planeGeometry args={[0.21, 0.21]} />
        {texture ? (
          <meshBasicMaterial key="photo-loaded" map={texture} toneMapped={false} />
        ) : (
          <meshBasicMaterial key="photo-placeholder" color="#E5ECE8" />
        )}
      </mesh>
      {/* Bottom Polaroid caption strip */}
      <mesh position={[0, -0.112, 0.011]}>
        <planeGeometry args={[0.21, 0.05]} />
        <meshBasicMaterial map={captionTex} />
      </mesh>
    </group>
  );
}

// ---------------- LIVE WRITTEN 3D CHRISTMAS LETTER ORNAMENT ----------------

function WishLetterMesh({
  wish,
  placedByName,
  accentColor,
}: {
  wish?: string;
  placedByName: string;
  accentColor: string;
}) {
  const letterTex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 320;
    const ctx = c.getContext('2d')!;

    // Warm cream parchment paper
    ctx.fillStyle = '#FDF6E7';
    ctx.fillRect(0, 0, 256, 320);

    // Subtle festive border
    ctx.strokeStyle = '#D9B978';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 232, 296);

    // Header
    ctx.fillStyle = '#B82534';
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Surat Natal', 128, 48);

    // Divider line
    ctx.strokeStyle = 'rgba(184, 37, 52, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, 62);
    ctx.lineTo(210, 62);
    ctx.stroke();

    // Actual user message wrapped nicely
    const text = wish?.trim() || 'Ketuk untuk membuka surat ini...';
    ctx.fillStyle = '#3B3028';
    ctx.font = 'italic 20px Georgia, serif';
    const words = text.split(' ');
    const lines: string[] = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 195 && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
      if (lines.length >= 5) break;
    }
    if (line && lines.length < 5) lines.push(line);

    lines.forEach((l, idx) => {
      ctx.fillText(l, 128, 102 + idx * 30);
    });

    // Red wax seal + sender signature
    ctx.fillStyle = '#B82534';
    ctx.beginPath();
    ctx.arc(128, 256, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7DF9C';
    ctx.font = '700 16px sans-serif';
    ctx.fillText('★', 128, 262);

    ctx.fillStyle = '#7A6855';
    ctx.font = '700 15px Nunito, sans-serif';
    ctx.fillText(`— ${placedByName.slice(0, 14)}`, 128, 294);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [wish, placedByName]);

  useEffect(() => () => letterTex.dispose(), [letterTex]);

  return (
    <group>
      {/* Hanging golden loop */}
      <mesh position={[0, 0.145, 0]}>
        <torusGeometry args={[0.022, 0.005, 8, 16]} />
        <meshStandardMaterial color={accentColor} metalness={0.85} roughness={0.22} />
      </mesh>
      {/* Thick cream letter card */}
      <mesh castShadow>
        <boxGeometry args={[0.21, 0.26, 0.014]} />
        <meshBasicMaterial color="#F7EBD5" />
      </mesh>
      {/* Front readable parchment texture */}
      <mesh position={[0, 0, 0.009]}>
        <planeGeometry args={[0.2, 0.25]} />
        <meshBasicMaterial map={letterTex} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------------- GLB ORNAMENT INSTANCE ----------------

function GLBOrnamentModel({ url, targetSize }: { url: string; targetSize: number }) {
  const { scene } = useGLTF(url);
  const cloned = useMemo(() => {
    const c = scene.clone(true);
    const box = new THREE.Box3().setFromObject(c);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxDim = Math.max(size.x, size.y, size.z, 0.01);
    const s = targetSize / maxDim;
    c.scale.setScalar(s);
    c.position.set(-center.x * s, -center.y * s, -center.z * s);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) child.castShadow = true;
    });
    return c;
  }, [scene, targetSize]);

  return <primitive object={cloned} />;
}

// ---------------- INDIVIDUAL 3D ORNAMENT (WITH HOLD-AND-DRAG!) ----------------

function OrnamentMesh3D({
  ornament,
  livePos,
  liveNormal,
  isSelected,
  isBeingDragged,
  partnerHolder,
  readOnly,
  onSelect,
  onStartHoldDrag,
}: {
  ornament: PlacedOrnament;
  livePos?: [number, number, number];
  liveNormal?: [number, number, number];
  isSelected: boolean;
  isBeingDragged: boolean;
  partnerHolder?: PresenceEntry;
  readOnly: boolean;
  onSelect: () => void;
  onStartHoldDrag: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const holdTimerRef = useRef<number | null>(null);
  const didHoldDragRef = useRef(false);
  const wasDragged = useRef(false);
  const swing = useRef(0);
  const reducedMotion = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, []);

  const rawPos = livePos || ornament.pos;
  const normal = liveNormal || ornament.normal;
  const accent = ornament.accentColor || '#DFBE74';
  const glbSpec = ORNAMENT_GLB[ornament.kind];

  const isFlatCard =
    ornament.kind === 'photo_frame' ||
    ornament.kind === 'wish_tag' ||
    ornament.kind === 'snowflake' ||
    ornament.kind === 'bow';

  const rotY = useMemo(() => Math.atan2(normal[0], normal[2]), [normal]);
  // Tilt backward along the tree's conical slope (~19.5° for flat cards, ~9° for 3D baubles)
  // and offset outward along normal so nothing EVER sinks into pine branches!
  const slopeTiltX = isFlatCard ? -0.34 : -0.15;
  const clearance = isFlatCard ? 0.088 : 0.058;

  const pos: [number, number, number] = useMemo(
    () => [
      rawPos[0] + normal[0] * clearance,
      rawPos[1] + (isFlatCard ? 0.025 : 0),
      rawPos[2] + normal[2] * clearance,
    ],
    [rawPos, normal, clearance, isFlatCard]
  );

  useEffect(() => {
    return () => {
      if (holdTimerRef.current) window.clearTimeout(holdTimerRef.current);
    };
  }, []);

  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    if (wasDragged.current && !isBeingDragged && !reducedMotion) swing.current = 1;
    wasDragged.current = isBeingDragged;
    swing.current *= Math.exp(-Math.min(delta, 0.1) * 3);
    groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 9) * swing.current * 0.07;
    if (isBeingDragged) {
      groupRef.current.scale.setScalar(ornament.scale * 1.15);
    } else if (isSelected) {
      const pulse = reducedMotion ? 1 : 1 + Math.sin(clock.getElapsedTime() * 4.5) * 0.05;
      groupRef.current.scale.setScalar(ornament.scale * pulse);
    } else {
      groupRef.current.scale.setScalar(ornament.scale);
    }
  });

  const clearHold = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  return (
    <group
      ref={groupRef}
      position={pos}
      rotation={[0, rotY, 0]}
      scale={ornament.scale}
      onPointerDown={(e) => {
        e.stopPropagation();
        didHoldDragRef.current = false;
        if (readOnly) return;
        clearHold();
        holdTimerRef.current = window.setTimeout(() => {
          didHoldDragRef.current = true;
          triggerHaptic(22);
          onStartHoldDrag();
        }, 230);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        clearHold();
        if (!didHoldDragRef.current) {
          onSelect();
        }
        didHoldDragRef.current = false;
      }}
      onPointerOut={() => {
        clearHold();
      }}
    >
      <group rotation={[slopeTiltX, 0, 0]}>
      {/* Subtle golden ring when selected or actively dragged */}
      {(isSelected || isBeingDragged || partnerHolder) && (
        <mesh position={[0, 0, 0.03]}>
          <ringGeometry args={[0.145, 0.17, 28]} />
          <meshBasicMaterial
            color={isBeingDragged ? '#58CC02' : partnerHolder ? partnerHolder.color : '#FFFFFF'}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {partnerHolder && (
        <Html position={[0, 0.24, 0]} center distanceFactor={6}>
          <div className="partner-3d-badge" style={{ borderColor: partnerHolder.color }}>
            {partnerHolder.name}
          </div>
        </Html>
      )}

      {/* Hanging hook wire for standard ornaments */}
      {ornament.kind !== 'photo_frame' && ornament.kind !== 'wish_tag' && (
        <mesh position={[0, 0.115, 0]}>
          <torusGeometry args={[0.02, 0.004, 8, 14]} />
          <meshStandardMaterial color="#DFBE74" metalness={0.9} roughness={0.2} />
        </mesh>
      )}

      {glbSpec ? (
        <Suspense
          fallback={
            <mesh>
              <sphereGeometry args={[0.08, 12, 12]} />
              <meshStandardMaterial color={ornament.color} />
            </mesh>
          }
        >
          <GLBOrnamentModel url={glbSpec.url} targetSize={glbSpec.targetSize} />
        </Suspense>
      ) : ornament.kind === 'bauble' ? (
        <group>
          <mesh castShadow>
            <sphereGeometry args={[0.092, 32, 24]} />
            <meshPhysicalMaterial
              color={ornament.color}
              metalness={0.78}
              roughness={0.14}
              clearcoat={1}
              clearcoatRoughness={0.08}
            />
          </mesh>
          <mesh position={[0, 0.094, 0]}>
            <cylinderGeometry args={[0.022, 0.028, 0.03, 14]} />
            <meshStandardMaterial color={accent} metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      ) : ornament.kind === 'bow' ? (
        <group>
          <mesh position={[-0.062, 0.01, 0]} rotation={[0, 0, 0.35]}>
            <torusGeometry args={[0.052, 0.02, 12, 22]} />
            <meshStandardMaterial color={ornament.color} roughness={0.42} metalness={0.1} />
          </mesh>
          <mesh position={[0.062, 0.01, 0]} rotation={[0, 0, -0.35]}>
            <torusGeometry args={[0.052, 0.02, 12, 22]} />
            <meshStandardMaterial color={ornament.color} roughness={0.42} metalness={0.1} />
          </mesh>
          <mesh position={[-0.032, -0.068, 0]} rotation={[0, 0, -0.25]}>
            <boxGeometry args={[0.03, 0.105, 0.012]} />
            <meshStandardMaterial color={ornament.color} roughness={0.45} />
          </mesh>
          <mesh position={[0.032, -0.068, 0]} rotation={[0, 0, 0.25]}>
            <boxGeometry args={[0.03, 0.105, 0.012]} />
            <meshStandardMaterial color={ornament.color} roughness={0.45} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshStandardMaterial color={accent} metalness={0.55} roughness={0.28} />
          </mesh>
        </group>
      ) : ornament.kind === 'candy_cane' ? (
        <group rotation={[0, 0, 0.22]}>
          <mesh position={[0, -0.03, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.16, 12]} />
            <meshPhysicalMaterial color={ornament.color} roughness={0.18} clearcoat={0.9} />
          </mesh>
          <mesh position={[0.034, 0.05, 0]}>
            <torusGeometry args={[0.034, 0.018, 12, 18, Math.PI]} />
            <meshPhysicalMaterial color={accent} roughness={0.18} clearcoat={0.9} />
          </mesh>
          {[-0.08, -0.03, 0.02].map((yOff, i) => (
            <mesh key={i} position={[0, yOff, 0]} rotation={[0.2, 0, 0.3]}>
              <torusGeometry args={[0.019, 0.007, 8, 14]} />
              <meshPhysicalMaterial color={accent} roughness={0.18} clearcoat={0.9} />
            </mesh>
          ))}
        </group>
      ) : ornament.kind === 'gingerbread' ? (
        <group>
          <mesh position={[0, 0.072, 0]}>
            <sphereGeometry args={[0.042, 16, 16]} />
            <meshStandardMaterial color={ornament.color} roughness={0.82} />
          </mesh>
          <mesh position={[0, -0.01, 0]}>
            <boxGeometry args={[0.072, 0.09, 0.026]} />
            <meshStandardMaterial color={ornament.color} roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.14, 0.03, 0.022]} />
            <meshStandardMaterial color={ornament.color} roughness={0.82} />
          </mesh>
          <mesh position={[-0.024, -0.072, 0]} rotation={[0, 0, -0.15]}>
            <boxGeometry args={[0.028, 0.062, 0.022]} />
            <meshStandardMaterial color={ornament.color} roughness={0.82} />
          </mesh>
          <mesh position={[0.024, -0.072, 0]} rotation={[0, 0, 0.15]}>
            <boxGeometry args={[0.028, 0.062, 0.022]} />
            <meshStandardMaterial color={ornament.color} roughness={0.82} />
          </mesh>
        </group>
      ) : ornament.kind === 'pinecone' ? (
        <group>
          {[0.05, 0.015, -0.02, -0.055].map((yOff, idx) => (
            <mesh key={idx} position={[0, yOff, 0]}>
              <coneGeometry args={[0.04 + (idx === 1 || idx === 2 ? 0.022 : 0), 0.048, 8]} />
              <meshStandardMaterial color={ornament.color} roughness={0.9} />
            </mesh>
          ))}
        </group>
      ) : ornament.kind === 'moon_mini' ? (
        <mesh rotation={[0, 0, -0.4]}>
          <torusGeometry args={[0.074, 0.02, 12, 24, Math.PI * 1.35]} />
          <meshPhysicalMaterial
            color={ornament.color}
            emissive={ornament.color}
            emissiveIntensity={0.45}
            metalness={0.88}
            roughness={0.16}
            clearcoat={0.8}
          />
        </mesh>
      ) : ornament.kind === 'star_mini' ? (
        <mesh>
          <octahedronGeometry args={[0.088, 0]} />
          <meshPhysicalMaterial
            color={ornament.color}
            emissive={ornament.color}
            emissiveIntensity={0.45}
            metalness={0.85}
            roughness={0.18}
            clearcoat={0.7}
          />
        </mesh>
      ) : ornament.kind === 'wish_tag' ? (
        <WishLetterMesh
          wish={ornament.wish}
          placedByName={ornament.placedByName}
          accentColor={accent}
        />
      ) : (
        <PhotoFrameMesh
          photoData={ornament.photoData}
          placedByName={ornament.placedByName}
          accentColor={accent}
        />
      )}
      </group>
    </group>
  );
}

// ---------------- REALISTIC CC0 GLB GIFT BOX ----------------

function RealisticGiftBox3D({
  gift,
  isSelected,
  onSelect,
}: {
  gift: PlacedGift;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const { scene } = useGLTF(GIFT_GLB);
  const x = Math.cos(gift.angle) * gift.radius;
  const z = Math.sin(gift.angle) * gift.radius;
  const s = (gift.scale || 1) * 1.55;

  const cloned = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return c;
  }, [scene]);

  return (
    <group
      position={[x, 0.015, z]}
      rotation={[0, -gift.angle + 0.4, 0]}
      scale={s}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <primitive object={cloned} />
      {isSelected && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.17, 0.195, 28]} />
          <meshBasicMaterial color="#FFFFFF" side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

// ---------------- 3D SNOWFALL ----------------

function Snowfall3D({ enabled }: { enabled: boolean }) {
  const pointsRef = useRef<THREE.Points>(null);
  const { positions, speeds } = useMemo(() => {
    const count = 160;
    const pos = new Float32Array(count * 3);
    const spd = new Float32Array(count);
    const rand = mulberry32(9911);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 9;
      pos[i * 3 + 1] = rand() * 5.8;
      pos[i * 3 + 2] = (rand() - 0.5) * 9;
      spd[i] = 0.25 + rand() * 0.42;
    }
    return { positions: pos, speeds: spd };
  }, []);

  useFrame((_, delta) => {
    if (!enabled || !pointsRef.current) return;
    const arr = pointsRef.current.geometry.attributes.position.array as Float32Array;
    delta = Math.min(delta, 0.05);
    for (let i = 0; i < speeds.length; i++) {
      arr[i * 3 + 1] -= speeds[i] * delta;
      arr[i * 3] += Math.sin(arr[i * 3 + 1] * 1.4 + i) * 0.07 * delta;
      if (arr[i * 3 + 1] < 0.05) arr[i * 3 + 1] = 5.6;
    }
    pointsRef.current.geometry.attributes.position.needsUpdate = true;
  });

  if (!enabled) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#F2FAFF"
        size={0.044}
        transparent
        opacity={0.78}
        sizeAttenuation
        depthWrite={false}
      />
    </points>
  );
}

// Full X, Y, Z Camera Controller (Orbit + Pan Up/Down/Left/Right + Pinch Zoom) with gentle bounds
function FreeXYZOrbitControls({ enabled }: { enabled: boolean }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  useFrame(() => {
    const ctrl = controlsRef.current;
    if (!ctrl) return;
    // Clamp pan target smoothly so the tree always stays comfortably reachable
    ctrl.target.x = THREE.MathUtils.clamp(ctrl.target.x, -1.6, 1.6);
    ctrl.target.y = THREE.MathUtils.clamp(ctrl.target.y, 0.45, 3.65);
    ctrl.target.z = THREE.MathUtils.clamp(ctrl.target.z, -1.6, 1.6);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      enabled={enabled}
      target={[0, 1.95, 0]}
      enablePan
      screenSpacePanning
      panSpeed={0.9}
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.78}
      zoomSpeed={0.9}
      minDistance={1.35}
      maxDistance={7.8}
      minPolarAngle={Math.PI * 0.08}
      maxPolarAngle={Math.PI * 0.62}
    />
  );
}

function CanvasCaptureBinder({
  canvasRef,
}: {
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>;
}) {
  const { gl } = useThree();
  useEffect(() => {
    if (canvasRef) canvasRef.current = gl.domElement;
  }, [gl, canvasRef]);
  return null;
}

// ---------------- EXPORTED 3D SCENE ----------------

export const TreeScene3D: React.FC<TreeScene3DProps> = ({
  theme,
  panoramaId,
  ornaments,
  gifts,
  lightsMode,
  lightPalette = 'multicolor',
  snowEnabled,
  topperEnabled,
  placementMode,
  selectedOrnamentId,
  selectedGiftId,
  presence,
  currentUserId,
  readOnly = false,
  onPlaceAtPoint,
  onMoveOrnament,
  onSelectOrnament,
  onSelectGift,
  onDragStateChange,
  canvasRef,
}) => {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [liveDrag, setLiveDrag] = useState<{
    pos: [number, number, number];
    normal: [number, number, number];
  } | null>(null);

  const liveDragRef = useRef(liveDrag);
  liveDragRef.current = liveDrag;

  // Finish hold-and-drag cleanly on window pointerup
  useEffect(() => {
    if (!draggingId) return;
    onDragStateChange?.(true);

    const finishDrag = () => {
      const current = liveDragRef.current;
      if (current) {
        onMoveOrnament(draggingId, current.pos, current.normal);
      }
      setDraggingId(null);
      setLiveDrag(null);
      onDragStateChange?.(false);
    };

    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);
    return () => {
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
    };
  }, [draggingId, onMoveOrnament, onDragStateChange]);

  return (
    <div
      className="tree-canvas-wrap"
      style={{
        background: `radial-gradient(circle at 50% 24%, ${theme.skyBottom} 0%, ${theme.skyTop} 100%)`,
      }}
    >
      <Canvas
        shadows="percentage"
        dpr={[1, 1.5]}
        camera={{ position: [0, 2.35, 5.2], fov: 44, near: 0.1, far: 60 }}
        gl={{ preserveDrawingBuffer: true, antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => {
          if (!draggingId) {
            onSelectOrnament(null);
            onSelectGift(null);
          }
        }}
      >
        <CanvasCaptureBinder canvasRef={canvasRef} />

        {/* 360° Panoramic Environment Dome */}
        <PanoramaDome panoramaId={panoramaId} />

        {/* Rich warm holiday lighting */}
        <ambientLight intensity={theme.ambientIntensity * 0.95} />
        <hemisphereLight args={['#FFF6E4', theme.floorColor, 0.9]} />
        <directionalLight
          position={[3.5, 6.5, 4.5]}
          intensity={1.7}
          color="#FFF3D9"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-4, 4, -3]} intensity={0.75} color={theme.lightColors[0]} />
        <pointLight position={[0, 2.3, 3.0]} intensity={0.95} color="#FFE9B8" distance={7.5} />
        <pointLight position={[-3, 2.5, -2.5]} intensity={0.8} color={theme.lightColors[0]} />

        <Sparkles
          count={30}
          scale={[4.8, 4.2, 4.8]}
          position={[0, 2.1, 0]}
          size={1.4}
          speed={0.22}
          color={theme.lightColors[0]}
          opacity={0.45}
        />

        {/* Wide Realistic Pine Tree + Raytraced Tree-Hugging Twinkling Fairy Lights */}
        <Suspense fallback={null}>
          <RealisticTreeAndLights
            theme={theme}
            lightsMode={lightsMode}
            lightPalette={lightPalette}
            placementMode={!readOnly && placementMode}
            isDraggingOrnament={Boolean(draggingId)}
            onPlaceAtPoint={onPlaceAtPoint}
            onDragMoveOnTree={(pos, normal) => setLiveDrag({ pos, normal })}
          />
        </Suspense>

        <TreeTopper3D type={theme.topperType} enabled={topperEnabled} />

        {/* Placed 3D Ornaments (with hold-to-drag directly on branches!) */}
        {ornaments.map((orn) => {
          const isBeingDragged = draggingId === orn.id;
          const holder = presence.find(
            (p) => p.uid !== currentUserId && p.selectedOrnamentId === orn.id
          );
          return (
            <OrnamentMesh3D
              key={orn.id}
              ornament={orn}
              livePos={isBeingDragged && liveDrag ? liveDrag.pos : undefined}
              liveNormal={isBeingDragged && liveDrag ? liveDrag.normal : undefined}
              isSelected={selectedOrnamentId === orn.id}
              isBeingDragged={isBeingDragged}
              partnerHolder={holder}
              readOnly={readOnly}
              onSelect={() => {
                onSelectGift(null);
                onSelectOrnament(orn.id);
              }}
              onStartHoldDrag={() => {
                setDraggingId(orn.id);
                setLiveDrag({ pos: orn.pos, normal: orn.normal });
                onSelectOrnament(orn.id);
              }}
            />
          );
        })}

        {/* Realistic CC0 GLB Gift Boxes */}
        <Suspense fallback={null}>
          {gifts.map((gift) => (
            <RealisticGiftBox3D
              key={gift.id}
              gift={gift}
              isSelected={selectedGiftId === gift.id}
              onSelect={() => {
                onSelectOrnament(null);
                onSelectGift(gift.id);
              }}
            />
          ))}
        </Suspense>

        <Snowfall3D enabled={snowEnabled} />

        {/* Full X, Y, Z Camera Orbit + Pan + Zoom (auto-paused while dragging an ornament) */}
        <FreeXYZOrbitControls enabled={!draggingId} />
      </Canvas>
    </div>
  );
};
