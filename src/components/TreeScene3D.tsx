import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type {
  LightsMode,
  PlacedGift,
  PlacedOrnament,
  PresenceEntry,
  ThemeConfig,
  TopperType,
} from '../types';

export interface TreeScene3DProps {
  theme: ThemeConfig;
  ornaments: PlacedOrnament[];
  gifts: PlacedGift[];
  lightsMode: LightsMode;
  snowEnabled: boolean;
  topperEnabled: boolean;
  placementMode: boolean;
  selectedOrnamentId: string | null;
  selectedGiftId: string | null;
  presence: PresenceEntry[];
  currentUserId: string;
  readOnly?: boolean;
  onPlaceAtPoint: (pos: [number, number, number], normal: [number, number, number]) => void;
  onSelectOrnament: (id: string | null) => void;
  onSelectGift: (id: string | null) => void;
  canvasRef?: React.MutableRefObject<HTMLCanvasElement | null>;
}

const TREE_MODELS = {
  spruce: './models/spruce-tree.glb',
  snowy: './models/snowy-pine-tree.glb',
} as const;

const ORNAMENT_GLB: Partial<Record<PlacedOrnament['kind'], { url: string; targetSize: number }>> = {
  bell: { url: './models/jingle-bells.glb', targetSize: 0.24 },
  stocking: { url: './models/christmas-stocking.glb', targetSize: 0.28 },
  snowflake: { url: './models/snowflake-decoration.glb', targetSize: 0.26 },
  lantern: { url: './models/star-lantern.glb', targetSize: 0.28 },
};

const GIFT_GLB = './models/gift-box.glb';

// Preload core realistic CC0 GLB models
useGLTF.preload(TREE_MODELS.spruce);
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

// Approximate radius envelope for spiral lights around the normalized 3.65m GLB tree
function getEnvelopeRadiusAtY(y: number, isSnowy: boolean): number {
  const t = Math.max(0, Math.min(1, (y - 0.55) / 3.0));
  const baseR = isSnowy ? 1.12 : 0.88;
  return (1 - t) * baseR * (0.94 + 0.1 * Math.sin(t * Math.PI)) + 0.08;
}

// ---------------- REALISTIC CC0 GLB TREE ----------------

function RealisticGLBTree({
  theme,
  placementMode,
  onPlaceAtPoint,
}: {
  theme: ThemeConfig;
  placementMode: boolean;
  onPlaceAtPoint: (pos: [number, number, number], normal: [number, number, number]) => void;
}) {
  const isSnowy = theme.frostAmount >= 0.4;
  const modelUrl = isSnowy ? TREE_MODELS.snowy : TREE_MODELS.spruce;
  const { scene } = useGLTF(modelUrl);
  const downRef = useRef<{ x: number; y: number } | null>(null);

  const normalizedScene = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const targetHeight = 3.65;
    const s = targetHeight / Math.max(0.01, size.y);
    clone.scale.setScalar(s);
    // Sit cleanly on top of the planter/floor
    clone.position.set(-center.x * s, -box.min.y * s + 0.12, -center.z * s);

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!placementMode) return;
    downRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: ThreeEvent<PointerEvent>) => {
    if (!placementMode || !downRef.current) return;
    const dx = e.clientX - downRef.current.x;
    const dy = e.clientY - downRef.current.y;
    downRef.current = null;
    // Ignore camera orbit drags
    if (Math.hypot(dx, dy) > 10) return;

    e.stopPropagation();
    const pt = e.point;
    const y = Math.max(0.55, Math.min(3.52, pt.y));
    const radial = new THREE.Vector3(pt.x, 0, pt.z);
    if (radial.lengthSq() < 0.0001) radial.set(0, 0, 1);
    radial.normalize();

    // Push slightly outward along radial vector so ornament hangs naturally outside needles
    const outPos: [number, number, number] = [
      Number((pt.x + radial.x * 0.06).toFixed(3)),
      Number(y.toFixed(3)),
      Number((pt.z + radial.z * 0.06).toFixed(3)),
    ];
    const outNorm: [number, number, number] = [
      Number(radial.x.toFixed(3)),
      0,
      Number(radial.z.toFixed(3)),
    ];
    onPlaceAtPoint(outPos, outNorm);
  };

  return (
    <group>
      <primitive
        object={normalizedScene}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      />

      {/* Woven planter base */}
      <mesh position={[0, 0.18, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.3, 0.36, 24]} />
        <meshStandardMaterial color="#382419" roughness={0.82} metalness={0.08} />
      </mesh>
      <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.38, 0.02, 10, 32]} />
        <meshStandardMaterial color="#D8BE86" roughness={0.35} metalness={0.75} />
      </mesh>

      {/* Cozy circular tree skirt */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[1.65, 48]} />
        <meshStandardMaterial color={theme.rugColor} roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.59, 1.65, 48]} />
        <meshStandardMaterial color={theme.garlandColor} roughness={0.55} metalness={0.28} />
      </mesh>

      {/* Studio floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[10, 48]} />
        <meshStandardMaterial color={theme.floorColor} roughness={0.96} />
      </mesh>
    </group>
  );
}

// ---------------- SPIRAL FAIRY LIGHTS ----------------

function SpiralFairyLights({
  theme,
  lightsMode,
}: {
  theme: ThemeConfig;
  lightsMode: LightsMode;
}) {
  const isSnowy = theme.frostAmount >= 0.4;
  const bulbRefs = useRef<(THREE.MeshStandardMaterial | null)[]>([]);

  const { wireGeo, bulbPositions } = useMemo(() => {
    const turns = 6.0;
    const pts: THREE.Vector3[] = [];
    const steps = 140;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = 0.7 + t * 2.78;
      const angle = t * turns * Math.PI * 2;
      const droop = Math.sin(t * turns * 6 * Math.PI) * 0.03;
      const r = getEnvelopeRadiusAtY(y, isSnowy);
      pts.push(new THREE.Vector3(Math.cos(angle) * r, y + droop, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const geo = new THREE.TubeGeometry(curve, 128, 0.009, 5, false);

    const bulbs: { pos: [number, number, number]; color: string }[] = [];
    const count = 76;
    for (let i = 0; i < count; i++) {
      const pt = curve.getPointAt(i / (count - 1));
      bulbs.push({
        pos: [pt.x * 1.015, pt.y, pt.z * 1.015],
        color: theme.lightColors[i % theme.lightColors.length],
      });
    }
    return { wireGeo: geo, bulbPositions: bulbs };
  }, [theme.lightColors, isSnowy]);

  useEffect(() => () => wireGeo.dispose(), [wireGeo]);

  useFrame(({ clock }) => {
    const time = clock.getElapsedTime();
    bulbRefs.current.forEach((mat, idx) => {
      if (!mat) return;
      if (lightsMode === 'off') mat.emissiveIntensity = 0.04;
      else if (lightsMode === 'steady') mat.emissiveIntensity = 1.75;
      else if (lightsMode === 'twinkle')
        mat.emissiveIntensity = 0.45 + 1.55 * (0.5 + 0.5 * Math.sin(time * 3.0 + idx * 1.37));
      else mat.emissiveIntensity = 0.3 + 1.8 * (0.5 + 0.5 * Math.sin(time * 3.8 - idx * 0.25));
    });
  });

  return (
    <group>
      <mesh geometry={wireGeo}>
        <meshStandardMaterial color="#1f2d25" roughness={0.85} />
      </mesh>
      {bulbPositions.map((b, idx) => (
        <mesh key={idx} position={b.pos}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial
            ref={(el) => {
              bulbRefs.current[idx] = el;
            }}
            color={b.color}
            emissive={b.color}
            emissiveIntensity={lightsMode === 'off' ? 0.04 : 1.5}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

// ---------------- 3D TREE TOPPER ----------------

function TreeTopper3D({ type, enabled }: { type: TopperType; enabled: boolean }) {
  const groupRef = useRef<THREE.Group>(null);

  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 0.23 : 0.095;
      const a = (i / (spikes * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.014,
      bevelSegments: 2,
    });
  }, []);

  useEffect(() => () => starGeo.dispose(), [starGeo]);

  useFrame(({ clock }) => {
    if (groupRef.current) groupRef.current.rotation.y = clock.getElapsedTime() * 0.4;
  });

  if (!enabled) return null;

  return (
    <group ref={groupRef} position={[0, 3.86, 0]}>
      <pointLight color="#FFE6A8" intensity={2.4} distance={3.8} />
      {(type === 'gold_star' || type === 'nordic_star') && (
        <mesh geometry={starGeo} position={[0, 0, -0.028]}>
          <meshPhysicalMaterial
            color={type === 'nordic_star' ? '#CFA172' : '#F4D27C'}
            emissive={type === 'nordic_star' ? '#D49A55' : '#E8B84B'}
            emissiveIntensity={0.7}
            metalness={type === 'nordic_star' ? 0.2 : 0.88}
            roughness={type === 'nordic_star' ? 0.58 : 0.16}
            clearcoat={0.6}
          />
        </mesh>
      )}
      {type === 'ice_crystal' && (
        <mesh>
          <octahedronGeometry args={[0.2, 0]} />
          <meshPhysicalMaterial
            color="#D8F3FF"
            emissive="#7CC8F8"
            emissiveIntensity={0.85}
            roughness={0.08}
            metalness={0.25}
            clearcoat={1}
          />
        </mesh>
      )}
      {type === 'pastel_bow' && (
        <group>
          <mesh position={[-0.11, 0.02, 0]} rotation={[0, 0, 0.38]}>
            <torusGeometry args={[0.095, 0.036, 12, 24]} />
            <meshStandardMaterial color="#EE86A4" roughness={0.38} />
          </mesh>
          <mesh position={[0.11, 0.02, 0]} rotation={[0, 0, -0.38]}>
            <torusGeometry args={[0.095, 0.036, 12, 24]} />
            <meshStandardMaterial color="#EE86A4" roughness={0.38} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.055, 14, 14]} />
            <meshStandardMaterial color="#FFE394" metalness={0.65} roughness={0.22} />
          </mesh>
        </group>
      )}
      {type === 'crescent_moon' && (
        <mesh rotation={[0, 0, -0.35]}>
          <torusGeometry args={[0.17, 0.042, 14, 30, Math.PI * 1.35]} />
          <meshPhysicalMaterial
            color="#F5D376"
            emissive="#E8B948"
            emissiveIntensity={0.9}
            metalness={0.88}
            roughness={0.14}
            clearcoat={0.8}
          />
        </mesh>
      )}
    </group>
  );
}

// ---------------- REALISTIC GLB ORNAMENT INSTANCE ----------------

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
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = true;
      }
    });
    return c;
  }, [scene, targetSize]);

  return <primitive object={cloned} />;
}

// ---------------- POLAROID PHOTO ORNAMENT ----------------

function PhotoFrameMesh({ photoData, accentColor }: { photoData?: string; accentColor: string }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);

  useEffect(() => {
    if (!photoData) {
      setTexture(null);
      return;
    }
    const loader = new THREE.TextureLoader();
    let active = true;
    loader.load(photoData, (tex) => {
      if (!active) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      setTexture(tex);
    });
    return () => {
      active = false;
    };
  }, [photoData]);

  useEffect(() => () => texture?.dispose(), [texture]);

  return (
    <group>
      <mesh castShadow>
        <boxGeometry args={[0.22, 0.27, 0.016]} />
        <meshStandardMaterial color="#FAF6EE" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.02, 0.01]}>
        <planeGeometry args={[0.18, 0.18]} />
        {texture ? (
          <meshStandardMaterial map={texture} roughness={0.42} />
        ) : (
          <meshStandardMaterial color="#234B3E" roughness={0.5} />
        )}
      </mesh>
      <mesh position={[0, 0.145, 0]}>
        <cylinderGeometry args={[0.016, 0.016, 0.032, 10]} />
        <meshStandardMaterial color={accentColor} metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}

// ---------------- INDIVIDUAL 3D ORNAMENT ----------------

function OrnamentMesh3D({
  ornament,
  isSelected,
  partnerHolder,
  onSelect,
}: {
  ornament: PlacedOrnament;
  isSelected: boolean;
  partnerHolder?: PresenceEntry;
  onSelect: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const accent = ornament.accentColor || '#DFBE74';
  const glbSpec = ORNAMENT_GLB[ornament.kind];

  const rotY = useMemo(
    () => Math.atan2(ornament.normal[0], ornament.normal[2]),
    [ornament.normal]
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    if (isSelected) {
      const pulse = 1 + Math.sin(clock.getElapsedTime() * 4.5) * 0.05;
      groupRef.current.scale.setScalar(ornament.scale * pulse);
    } else {
      groupRef.current.scale.setScalar(ornament.scale);
    }
  });

  return (
    <group
      ref={groupRef}
      position={ornament.pos}
      rotation={[0, rotY, 0]}
      scale={ornament.scale}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      {(isSelected || partnerHolder) && (
        <mesh position={[0, 0, 0.03]}>
          <ringGeometry args={[0.14, 0.16, 28]} />
          <meshBasicMaterial
            color={partnerHolder ? partnerHolder.color : '#F5F2EB'}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {partnerHolder && (
        <Html position={[0, 0.22, 0]} center distanceFactor={6}>
          <div className="partner-3d-badge" style={{ borderColor: partnerHolder.color }}>
            {partnerHolder.name}
          </div>
        </Html>
      )}

      {/* Use realistic CC0 GLB model when available */}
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
            <sphereGeometry args={[0.092, 24, 24]} />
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
          <mesh position={[0, 0.118, 0]}>
            <torusGeometry args={[0.016, 0.004, 8, 16]} />
            <meshStandardMaterial color={accent} metalness={0.9} roughness={0.2} />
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
          <mesh position={[0, 0.006, 0.015]}>
            <sphereGeometry args={[0.009, 8, 8]} />
            <meshStandardMaterial color={accent} />
          </mesh>
          <mesh position={[0, -0.024, 0.015]}>
            <sphereGeometry args={[0.009, 8, 8]} />
            <meshStandardMaterial color={accent} />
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
            emissiveIntensity={0.4}
            metalness={0.85}
            roughness={0.18}
            clearcoat={0.7}
          />
        </mesh>
      ) : ornament.kind === 'wish_tag' ? (
        <group>
          <mesh castShadow>
            <boxGeometry args={[0.14, 0.18, 0.012]} />
            <meshStandardMaterial color={ornament.color} roughness={0.72} />
          </mesh>
          <mesh position={[0, -0.025, 0.009]}>
            <cylinderGeometry args={[0.024, 0.024, 0.007, 16]} />
            <meshStandardMaterial color={accent} metalness={0.72} roughness={0.24} />
          </mesh>
        </group>
      ) : (
        <PhotoFrameMesh photoData={ornament.photoData} accentColor={accent} />
      )}

      {ornament.wish && ornament.kind !== 'wish_tag' && (
        <mesh position={[0.08, 0.08, 0.05]}>
          <sphereGeometry args={[0.02, 8, 8]} />
          <meshStandardMaterial color="#FFE699" emissive="#FFD56B" emissiveIntensity={1.4} />
        </mesh>
      )}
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
          <meshBasicMaterial color="#F5F2EB" side={THREE.DoubleSide} />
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
      pos[i * 3] = (rand() - 0.5) * 8;
      pos[i * 3 + 1] = rand() * 5.5;
      pos[i * 3 + 2] = (rand() - 0.5) * 8;
      spd[i] = 0.25 + rand() * 0.42;
    }
    return { positions: pos, speeds: spd };
  }, []);

  useFrame((_, delta) => {
    if (!enabled || !pointsRef.current) return;
    const arr = pointsRef.current.geometry.attributes.position.array as Float32Array;
    for (let i = 0; i < speeds.length; i++) {
      arr[i * 3 + 1] -= speeds[i] * delta;
      arr[i * 3] += Math.sin(arr[i * 3 + 1] * 1.4 + i) * 0.07 * delta;
      if (arr[i * 3 + 1] < 0.05) arr[i * 3 + 1] = 5.4;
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

export const TreeScene3D: React.FC<TreeScene3DProps> = ({
  theme,
  ornaments,
  gifts,
  lightsMode,
  snowEnabled,
  topperEnabled,
  placementMode,
  selectedOrnamentId,
  selectedGiftId,
  presence,
  currentUserId,
  readOnly = false,
  onPlaceAtPoint,
  onSelectOrnament,
  onSelectGift,
  canvasRef,
}) => {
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
        camera={{ position: [0, 2.35, 5.1], fov: 44, near: 0.1, far: 40 }}
        gl={{ preserveDrawingBuffer: true, antialias: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => {
          onSelectOrnament(null);
          onSelectGift(null);
        }}
      >
        <CanvasCaptureBinder canvasRef={canvasRef} />
        <fog attach="fog" args={[theme.fogColor, 7, 17]} />

        {/* Studio holiday lighting (100% local, zero external HDR fetch) */}
        <ambientLight intensity={theme.ambientIntensity * 0.95} />
        <hemisphereLight args={['#FFF6E4', theme.floorColor, 0.85]} />
        <directionalLight
          position={[3.5, 6.5, 4.5]}
          intensity={1.65}
          color="#FFF3D9"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-4, 4, -3]} intensity={0.7} color={theme.lightColors[0]} />
        <pointLight position={[0, 2.3, 2.9]} intensity={0.9} color="#FFE9B8" distance={7} />
        <pointLight position={[-3, 2.5, -2.5]} intensity={0.75} color={theme.lightColors[0]} />

        <Sparkles
          count={32}
          scale={[4.5, 4.2, 4.5]}
          position={[0, 2.1, 0]}
          size={1.4}
          speed={0.22}
          color={theme.lightColors[0]}
          opacity={0.48}
        />

        {/* Realistic CC0 GLB Christmas Tree */}
        <Suspense fallback={null}>
          <RealisticGLBTree
            theme={theme}
            placementMode={!readOnly && placementMode}
            onPlaceAtPoint={onPlaceAtPoint}
          />
        </Suspense>

        <SpiralFairyLights theme={theme} lightsMode={lightsMode} />
        <TreeTopper3D type={theme.topperType} enabled={topperEnabled} />

        {/* Placed 3D ornaments */}
        {ornaments.map((orn) => {
          const holder = presence.find(
            (p) => p.uid !== currentUserId && p.selectedOrnamentId === orn.id
          );
          return (
            <OrnamentMesh3D
              key={orn.id}
              ornament={orn}
              isSelected={selectedOrnamentId === orn.id}
              partnerHolder={holder}
              onSelect={() => {
                onSelectGift(null);
                onSelectOrnament(orn.id);
              }}
            />
          );
        })}

        {/* Placed realistic CC0 GLB gift boxes */}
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

        <OrbitControls
          target={[0, 1.9, 0]}
          enablePan={false}
          enableDamping
          dampingFactor={0.07}
          rotateSpeed={0.75}
          zoomSpeed={0.85}
          minDistance={2.4}
          maxDistance={7.0}
          minPolarAngle={Math.PI * 0.18}
          maxPolarAngle={Math.PI * 0.49}
        />
      </Canvas>
    </div>
  );
};
