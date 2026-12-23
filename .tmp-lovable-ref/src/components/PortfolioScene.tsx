import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, useGLTF, useTexture } from '@react-three/drei';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import characterModel from '@/assets/models/hoodie-multi.glb.asset.json';
import palmHand from '@/assets/statue-palm.png';
import reachHand from '@/assets/statue-right.png';
import { storyBeat, textPush, type Beat } from '@/lib/story';

export type SkyMode = 'day' | 'dusk' | 'night';
type Palette = { silver: string; fill: string; laptop: string; screen: string; hoodie: string; wood: string; metal: string; glow: string; seat: string };

// Feel / framing constants
const STANDING_HEIGHT = { desktop: 2.9, mobile: 1.65 };
const HIP_RATIO = 0.51; // hip height / standing height of the rig
const CLIP_SPEED: Record<Beat, number> = { perch: 0.55, wave: 0.8, walk: 0.9, desk: 0.75 };
const CLIP_NAME: Record<Beat, string> = { perch: 'SitType', wave: 'Wave_B', walk: 'Walk_B', desk: 'SitType' };
const FADE = 0.45;
const LIGHT = { day: 1.15, dusk: 1, night: 0.45 } as const;

function storyProgress() {
  const el = document.getElementById('story');
  if (!el) return 0;
  const r = el.getBoundingClientRect();
  return THREE.MathUtils.clamp(-r.top / Math.max(r.height - window.innerHeight, 1), 0, 1);
}
const ease = (x: number) => { const c = THREE.MathUtils.clamp(x, 0, 1); return c * c * (3 - 2 * c); };
const span = (p: number, a: number, b: number) => ease((p - a) / (b - a));

function Laptop({ palette }: { palette: Palette }) {
  return <group>
    <mesh position={[0, 1.02, 0.33]}>
      <boxGeometry args={[0.38, 0.018, 0.26]} />
      <meshStandardMaterial color={palette.laptop} roughness={0.35} metalness={0.3} />
    </mesh>
    <group position={[0, 1.03, 0.45]} rotation={[0.28, 0, 0]}>
      <mesh position={[0, 0.125, 0]}>
        <boxGeometry args={[0.38, 0.25, 0.012]} />
        <meshStandardMaterial color={palette.laptop} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.13, 0.0065]}>
        <circleGeometry args={[0.022, 24]} />
        <meshStandardMaterial color={palette.silver} roughness={0.2} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.125, -0.0065]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.35, 0.22]} />
        <meshStandardMaterial color={palette.screen} emissive={palette.screen} emissiveIntensity={0.25} />
      </mesh>
    </group>
  </group>;
}

/** Floating desk set in character-model units: character faces +Z. */
function Desk({ palette }: { palette: Palette }) {
  const leg = (x: number, z: number) => <mesh position={[x, 0.62, z]}><boxGeometry args={[0.035, 1.0, 0.035]} /><meshStandardMaterial color={palette.metal} roughness={0.4} metalness={0.6} /></mesh>;
  return <group>
    {/* desk */}
    <mesh position={[0.15, 1.14, 0.72]}><boxGeometry args={[1.5, 0.04, 0.62]} /><meshStandardMaterial color={palette.wood} roughness={0.7} /></mesh>
    {leg(-0.55, 0.47)}{leg(0.85, 0.47)}{leg(-0.55, 0.98)}{leg(0.85, 0.98)}
    {/* keyboard */}
    <mesh position={[0, 1.17, 0.55]}><boxGeometry args={[0.42, 0.018, 0.13]} /><meshStandardMaterial color={palette.metal} roughness={0.5} /></mesh>
    {/* monitor */}
    <mesh position={[0, 1.2, 0.9]}><boxGeometry args={[0.2, 0.02, 0.14]} /><meshStandardMaterial color={palette.metal} /></mesh>
    <mesh position={[0, 1.3, 0.92]}><boxGeometry args={[0.04, 0.2, 0.03]} /><meshStandardMaterial color={palette.metal} /></mesh>
    <mesh position={[0, 1.55, 0.9]}><boxGeometry args={[0.72, 0.42, 0.03]} /><meshStandardMaterial color={palette.metal} roughness={0.3} /></mesh>
    <mesh position={[0, 1.55, 0.884]} rotation={[0, Math.PI, 0]}><planeGeometry args={[0.68, 0.38]} /><meshStandardMaterial color={palette.glow} emissive={palette.glow} emissiveIntensity={0.9} toneMapped={false} /></mesh>
    {/* tower */}
    <mesh position={[0.66, 1.42, 0.8]}><boxGeometry args={[0.24, 0.52, 0.46]} /><meshStandardMaterial color={palette.metal} roughness={0.35} metalness={0.4} /></mesh>
    <mesh position={[0.535, 1.42, 0.8]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[0.38, 0.4]} /><meshStandardMaterial color={palette.glow} emissive={palette.glow} emissiveIntensity={0.6} transparent opacity={0.7} toneMapped={false} /></mesh>
    {/* chair */}
    <mesh position={[0, 0.88, -0.02]}><boxGeometry args={[0.5, 0.08, 0.48]} /><meshStandardMaterial color={palette.seat} roughness={0.6} /></mesh>
    <mesh position={[0, 1.35, -0.28]} rotation={[-0.12, 0, 0]}><boxGeometry args={[0.48, 0.85, 0.08]} /><meshStandardMaterial color={palette.seat} roughness={0.6} /></mesh>
    <mesh position={[0, 0.5, -0.02]}><cylinderGeometry args={[0.03, 0.03, 0.7]} /><meshStandardMaterial color={palette.metal} metalness={0.6} /></mesh>
    <mesh position={[0, 0.16, -0.02]}><cylinderGeometry args={[0.3, 0.3, 0.03, 5]} /><meshStandardMaterial color={palette.metal} metalness={0.6} /></mesh>
  </group>;
}

function Story({ reducedMotion, mode, palette, onReady }: { reducedMotion: boolean; mode: SkyMode; palette: Palette; onReady: () => void }) {
  const { scene, animations } = useGLTF(characterModel.url);
  const textures = useTexture([palmHand, reachHand]);
  const { viewport, size } = useThree();
  const mobile = size.width < 768;
  const standing = mobile ? STANDING_HEIGHT.mobile : STANDING_HEIGHT.desktop;

  const person = useMemo(() => {
    const copy = clone(scene);
    const bounds = new THREE.Box3().setFromObject(copy);
    copy.userData['scale'] = standing / Math.max(bounds.max.y - bounds.min.y, 0.01);
    copy.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => { if (m.name === 'Hoodie') (m as THREE.MeshStandardMaterial).color.set(palette.hoodie); });
    });
    return copy;
  }, [scene, standing, palette.hoodie]);
  const mixer = useMemo(() => new THREE.AnimationMixer(person), [person]);
  const actionsRef = useRef(new Map<string, THREE.AnimationAction>());

  const character = useRef<THREE.Group>(null);
  const laptop = useRef<THREE.Group>(null);
  const desk = useRef<THREE.Group>(null);
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const leftMat = useRef<THREE.MeshBasicMaterial>(null);
  const rightMat = useRef<THREE.MeshBasicMaterial>(null);
  const clock = useRef(0);
  const ready = useRef(false);
  const current = useRef<Beat | null>(null);
  const nameAnchor = useMemo(() => new THREE.Vector3(), []);

  const w = viewport.width, h = viewport.height;
  const palmSize = mobile ? w * 1.25 : w * 0.6;
  const palmPos = mobile ? new THREE.Vector2(-w * 0.2, -h * 0.2) : new THREE.Vector2(-w * 0.27, -h * 0.29);
  const reachSize = mobile ? w * 0.95 : w * 0.5;
  const reachPos = mobile ? new THREE.Vector2(w * 0.36, h * 0.22) : new THREE.Vector2(w * 0.38, h * 0.13);
  const seat = new THREE.Vector2(palmPos.x + palmSize * 0.17, palmPos.y + palmSize * 0.07);
  const hipLift = standing * HIP_RATIO;
  const floor = mobile ? -h * 0.28 : -h * 0.4;

  const play = (beat: Beat) => {
    const actions = actionsRef.current;
    const next = actions.get(CLIP_NAME[beat]);
    if (!next) return;
    const prev = current.current ? actions.get(CLIP_NAME[current.current]) : undefined;
    current.current = beat;
    next.timeScale = CLIP_SPEED[beat];
    if (prev === next) return;
    next.reset().setEffectiveWeight(1).fadeIn(FADE).play();
    prev?.fadeOut(FADE);
  };

  useEffect(() => {
    const map = new Map<string, THREE.AnimationAction>();
    animations.forEach((clip) => map.set(clip.name, mixer.clipAction(clip)));
    actionsRef.current = map;
    current.current = null;
    play('perch');
    mixer.update(0);
    return () => { mixer.stopAllAction(); actionsRef.current = new Map(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animations, mixer, person]);

  useFrame((state, delta) => {
    const c = character.current;
    if (!c) return;
    if (!ready.current) { ready.current = true; onReady(); }
    const dt = Math.min(delta, 0.05);
    const p = reducedMotion ? 0 : storyProgress();
    const beat = storyBeat(p);
    if (beat !== current.current) play(beat);
    if (!reducedMotion) { clock.current += dt; mixer.update(dt); }
    const t = clock.current;

    // Beat 1 → 2: leave the palm and land on the clouds, facing the viewer
    const leave = span(p, 0.12, 0.3);
    // Beat 3: walk to the right; Beat 4: settle at the desk
    const push = textPush(p);
    const walk = push.travel;
    const settle = span(p, 0.68, 0.8);
    const waveX = -w * 0.25;
    const walkFromX = waveX, walkToX = w * 0.58;
    const deskX = mobile ? -w * 0.08 : -w * 0.04;

    let x = THREE.MathUtils.lerp(seat.x, waveX, leave);
    let y = THREE.MathUtils.lerp(seat.y - hipLift, floor, leave);
    let rot = THREE.MathUtils.lerp(0.55, 0.05, leave);
    if (p > 0.5) { x = THREE.MathUtils.lerp(walkFromX, walkToX, walk); rot = THREE.MathUtils.lerp(0.05, Math.PI / 2, span(p, 0.5, 0.56)); }
    if (p > 0.68) { x = THREE.MathUtils.lerp(walkToX, deskX, settle); rot = THREE.MathUtils.lerp(Math.PI / 2, 0.9, settle); y = floor + (mobile ? h * 0.04 : h * 0.06) * settle; }
    c.position.set(x, y + Math.sin(t * 0.8) * 0.02 * (1 - leave), 0.4);
    c.rotation.y = rot + state.pointer.x * 0.1;

    if (laptop.current) laptop.current.scale.setScalar(Math.max(1 - span(p, 0.14, 0.2), 0.0001));
    if (desk.current) {
      const d = span(p, 0.7, 0.8);
      desk.current.scale.setScalar(Math.max(d, 0.0001));
      desk.current.position.y = (1 - d) * -0.6;
    }

    const part = span(p, 0.12, 0.36);
    if (left.current) {
      left.current.position.set(palmPos.x - part * w * 0.55, palmPos.y - part * h * 0.35 + Math.sin(t * 0.6) * 0.03, -0.4);
      left.current.rotation.z = Math.sin(t * 0.35) * 0.015 - part * 0.15;
    }
    if (right.current) {
      right.current.position.set(reachPos.x + part * w * 0.5, reachPos.y + part * h * 0.3 + Math.sin(t * 0.5 + 1) * 0.05, -0.6);
      right.current.rotation.z = Math.sin(t * 0.35 + 2) * 0.03 + part * 0.12;
    }
    if (leftMat.current) leftMat.current.opacity = 1 - part;
    if (rightMat.current) rightMat.current.opacity = 1 - part;

    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, state.pointer.x * 0.18, 3, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, state.pointer.y * 0.1, 3, dt);
    state.camera.lookAt(0, 0, 0);
    // Project the contact point into the page: letters and character share one travel value.
    const name = document.querySelector<HTMLElement>('.story-name');
    if (name) {
      nameAnchor.set(walkFromX + (walkToX - walkFromX) * walk + standing * 0.28, floor + standing * 0.6, 0.4);
      nameAnchor.project(state.camera);
      name.style.left = `${(nameAnchor.x + 1) * size.width / 2}px`;
      name.style.top = `${(1 - nameAnchor.y) * size.height / 2}px`;
      name.style.opacity = String(push.opacity);
    }
  });

  const light = LIGHT[mode];
  const handTint = mode === 'night' ? '#8890a8' : '#ffffff';
  return <>
    <ambientLight intensity={0.9 * light} />
    <directionalLight position={[4, 6, 5]} intensity={2.2 * light} />
    <directionalLight position={[-5, 2, -3]} intensity={0.8 * light} color={palette.fill} />
    <mesh ref={left} position={[palmPos.x, palmPos.y, -0.4]} scale={[palmSize, palmSize, 1]}>
      <planeGeometry /><meshBasicMaterial ref={leftMat} map={textures[0] ?? null} transparent depthWrite={false} toneMapped={false} color={handTint} />
    </mesh>
    <mesh ref={right} position={[reachPos.x, reachPos.y, -0.6]} scale={[reachSize, reachSize, 1]}>
      <planeGeometry /><meshBasicMaterial ref={rightMat} map={textures[1] ?? null} transparent depthWrite={false} toneMapped={false} color={handTint} />
    </mesh>
    <group ref={character} position={[seat.x, seat.y - hipLift, 0.4]} rotation={[0, 0.55, 0]}>
      <group scale={person.userData['scale'] as number}>
        <primitive object={person} />
        <group ref={laptop}><Laptop palette={palette} /></group>
        <group ref={desk} scale={0.0001}><Desk palette={palette} /></group>
      </group>
    </group>
  </>;
}

export default function PortfolioScene({ mode = 'day' }: { mode?: SkyMode }) {
  const [palette, setPalette] = useState<Palette>();
  const [reducedMotion, setReducedMotion] = useState(true);
  const wrapper = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const css = getComputedStyle(document.documentElement);
    const v = (n: string) => css.getPropertyValue(n).trim();
    setPalette({
      silver: v('--scene-silver'), fill: v('--scene-fill'), laptop: v('--scene-laptop'), screen: v('--scene-screen'),
      hoodie: v('--scene-hoodie'), wood: v('--scene-wood'), metal: v('--scene-metal'), glow: v('--scene-glow'), seat: v('--scene-seat'),
    });
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(media.matches);
    sync(); media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return <div ref={wrapper} className="portfolio-scene" role="img" aria-label="3D character in a hoodie and glasses typing on a stone hand, waving, then walking to a floating desk in the clouds">
    {palette && <Canvas camera={{ position: [0, 0, 8], fov: 36 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <Environment resolution={64}>
        <Lightformer position={[0, 4, 2]} intensity={1.6} scale={[8, 3, 1]} color={palette.silver} />
        <Lightformer position={[-4, 1, 2]} rotation-y={Math.PI / 2} intensity={1.1} scale={[8, 2, 1]} color={palette.fill} />
      </Environment>
      <Suspense fallback={null}>
        <Story reducedMotion={reducedMotion} mode={mode} palette={palette} onReady={() => wrapper.current?.setAttribute('data-scene-ready', 'true')} />
      </Suspense>
    </Canvas>}
  </div>;
}
