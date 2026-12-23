"use client";

import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import { VRMLoaderPlugin, VRMUtils, type VRM } from "@pixiv/three-vrm";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { loadMixamoAnimation, preloadMixamoFBX } from "../../lib/loadMixamoAnimation";
import {
  storyBeat,
  storyProgressFromElement,
  textPush,
  type Beat,
} from "../../lib/story";
import { Desk, Laptop, type Palette } from "./DeskSet";

export type SkyMode = "day" | "dusk" | "night";

const VRM_URL = "/models/shreya.vrm";
const PALM_TEX_URL = "/images/scene/statue-palm.png";
const RIGHT_TEX_URL = "/images/scene/statue-right.png";

type AnimationConfig = {
  url: string;
  ignoreHipsPosition?: boolean;
  hipsPositionYOnly?: boolean;
};

const ANIMATIONS: Record<Beat, AnimationConfig> = {
  perch: {
    url: "/models/animations/Typing.fbx",
    hipsPositionYOnly: true,
  },
  wave: {
    url: "/models/animations/Waving.fbx",
    ignoreHipsPosition: true,
  },
  point: {
    url: "/models/animations/Pointing.fbx",
    ignoreHipsPosition: true,
  },
  walk: {
    url: "/models/animations/Walking.fbx",
    ignoreHipsPosition: true,
  },
  desk: {
    url: "/models/animations/Typing.fbx",
    hipsPositionYOnly: true,
  },
};

const STANDING_HEIGHT = { desktop: 2.8, mobile: 1.65 };
const SITTING_HIP_OFFSET = 0.78; // Lower the rig so hips sit directly on the stone palm

const CLIP_SPEED: Record<Beat, number> = {
  perch: 0.65,
  wave: 0.95,
  point: 0.9,
  walk: 1.05,
  desk: 0.85,
};

const FADE = 0.4;
const LIGHT = { day: 1.2, dusk: 1.05, night: 0.5 } as const;

function ease(x: number) {
  const c = THREE.MathUtils.clamp(x, 0, 1);
  return c * c * (3 - 2 * c);
}

function span(p: number, a: number, b: number) {
  return ease((p - a) / (b - a));
}

const registerVRMPlugin = (loader: GLTFLoader) => {
  loader.register((parser) => new VRMLoaderPlugin(parser));
};

let assetsPreloaded = false;
export function preloadStoryAssets() {
  if (typeof window === "undefined" || assetsPreloaded) return;
  assetsPreloaded = true;
  useLoader.preload(GLTFLoader, VRM_URL, registerVRMPlugin);
  useTexture.preload(PALM_TEX_URL);
  useTexture.preload(RIGHT_TEX_URL);
  void preloadMixamoFBX(ANIMATIONS.perch.url).catch(() => {});
}

// Kick off all critical first-frame assets in parallel before Suspense blocks.
preloadStoryAssets();

function useVRM(url: string) {
  const gltf = useLoader(GLTFLoader, url, registerVRMPlugin);

  return useMemo(() => {
    const vrm = gltf.userData.vrm as VRM;
    if (!vrm) return null;

    VRMUtils.removeUnnecessaryVertices(vrm.scene);
    VRMUtils.combineSkeletons(vrm.scene);
    VRMUtils.rotateVRM0(vrm);

    vrm.scene.traverse((obj) => {
      obj.frustumCulled = false;
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : [mesh.material];
      mats.forEach((m) => {
        const mat = m as THREE.MeshStandardMaterial;
        if ("envMapIntensity" in mat) mat.envMapIntensity = 0.9;
      });
    });

    return vrm;
  }, [gltf]);
}

type StoryProps = {
  reducedMotion: boolean;
  mode: SkyMode;
  palette: Palette;
  onReady: () => void;
};

export function StoryWorld({
  reducedMotion,
  mode,
  palette,
  onReady,
}: StoryProps) {
  const vrm = useVRM(VRM_URL);
  const textures = useTexture([PALM_TEX_URL, RIGHT_TEX_URL]);

  const { viewport, size } = useThree();
  const mobile = size.width < 768;
  const standing = mobile ? STANDING_HEIGHT.mobile : STANDING_HEIGHT.desktop;

  const [initialReady, setInitialReady] = useState(false);

  const mixer = useMemo(() => {
    if (!vrm) return null;
    return new THREE.AnimationMixer(vrm.scene);
  }, [vrm]);

  const actionsRef = useRef(new Map<Beat, THREE.AnimationAction>());
  const currentBeat = useRef<Beat | null>(null);
  const ready = useRef(false);
  const clock = useRef(0);
  const blinkClock = useRef(0);
  const nameAnchor = useMemo(() => new THREE.Vector3(), []);

  const character = useRef<THREE.Group>(null);
  const avatarRoot = useRef<THREE.Group>(null);
  const laptopRef = useRef<THREE.Group>(null);
  const deskRef = useRef<THREE.Group>(null);
  const left = useRef<THREE.Mesh>(null);
  const right = useRef<THREE.Mesh>(null);
  const leftMat = useRef<THREE.MeshBasicMaterial>(null);
  const rightMat = useRef<THREE.MeshBasicMaterial>(null);

  // Model scale factor so VRM avatar height matches standing viewport height
  const { modelScale, feetOffsetY } = useMemo(() => {
    if (!vrm) return { modelScale: 1, feetOffsetY: 0 };
    const bounds = new THREE.Box3().setFromObject(vrm.scene);
    const height = Math.max(bounds.max.y - bounds.min.y, 0.01);
    return { modelScale: standing / height, feetOffsetY: bounds.min.y };
  }, [vrm, standing]);

  const w = viewport.width;
  const h = viewport.height;
  const palmSize = mobile ? w * 1.25 : w * 0.6;
  const palmPos = useMemo(
    () =>
      mobile
        ? new THREE.Vector2(-w * 0.2, -h * 0.2)
        : new THREE.Vector2(-w * 0.27, -h * 0.29),
    [mobile, w, h],
  );
  const reachSize = mobile ? w * 0.95 : w * 0.5;
  const reachPos = useMemo(
    () =>
      mobile
        ? new THREE.Vector2(w * 0.36, h * 0.22)
        : new THREE.Vector2(w * 0.38, h * 0.13),
    [mobile, w, h],
  );

  // Palm cup where character sits with legs dangling over the front rim
  const seat = useMemo(
    () =>
      new THREE.Vector2(
        palmPos.x + palmSize * 0.145,
        palmPos.y + palmSize * 0.14,
      ),
    [palmPos, palmSize],
  );

  const floor = mobile ? -h * 0.28 : -h * 0.38;

  const playBeat = (beat: Beat) => {
    const actions = actionsRef.current;
    const next = actions.get(beat);
    if (!next) return;
    if (currentBeat.current === beat) return;

    const prev = currentBeat.current
      ? actions.get(currentBeat.current)
      : undefined;

    currentBeat.current = beat;
    next.enabled = true;
    next.timeScale = CLIP_SPEED[beat];
    next.reset().setEffectiveWeight(1).fadeIn(FADE).play();
    prev?.fadeOut(FADE);
  };

  // Progressive animation loader
  useEffect(() => {
    if (!vrm || !mixer) return;
    let cancelled = false;

    const loadSingleClip = async (beat: Beat) => {
      const cfg = ANIMATIONS[beat];
      try {
        const clip = await loadMixamoAnimation(cfg.url, vrm, beat, {
          ignoreHipsPosition: cfg.ignoreHipsPosition,
          hipsPositionYOnly: cfg.hipsPositionYOnly,
        });
        if (cancelled || !clip) return null;
        const action = mixer.clipAction(clip);
        action.clampWhenFinished = false;
        action.setLoop(THREE.LoopRepeat, Infinity);
        return { beat, action };
      } catch (err) {
        console.warn(`[StoryAvatar] Failed to load clip: ${beat}`, err);
        return null;
      }
    };

    (async () => {
      // 1. Start loading remaining beats in parallel without blocking the first frame.
      const remainingPromise = Promise.all([
        loadSingleClip("wave"),
        loadSingleClip("point"),
        loadSingleClip("walk"),
        loadSingleClip("desk"),
      ]);

      // 2. Show the scene as soon as the initial perch clip settles (even if it fails,
      //    never leave .portfolio-scene trapped at opacity: 0 forever).
      const perchRes = await loadSingleClip("perch");
      if (cancelled) return;

      if (perchRes) {
        actionsRef.current.set(perchRes.beat, perchRes.action);
        currentBeat.current = "perch";
        perchRes.action.reset().setEffectiveWeight(1).play();
        mixer.update(0);
        vrm.update(0);
      }
      setInitialReady(true);

      // 3. Register background clips as they finish (desk reuses cached Typing.fbx).
      const remaining = await remainingPromise;
      if (cancelled) return;

      remaining.forEach((res) => {
        if (res) actionsRef.current.set(res.beat, res.action);
      });
    })();

    const actions = actionsRef.current;
    return () => {
      cancelled = true;
      mixer.stopAllAction();
      actions.clear();
    };
  }, [mixer, vrm]);

  useFrame((state, delta) => {
    if (!character.current || !vrm || !mixer) return;

    if (initialReady && !ready.current) {
      ready.current = true;
      onReady();
    }

    const dt = Math.min(delta, 0.05);
    const storyEl =
      typeof document !== "undefined"
        ? document.getElementById("story")
        : null;

    const p = reducedMotion
      ? 0
      : storyProgressFromElement(storyEl as HTMLElement | null);

    const beat = storyBeat(p);
    if (actionsRef.current.has(beat) && beat !== currentBeat.current) {
      playBeat(beat);
    }

    if (!reducedMotion) {
      clock.current += dt;
      blinkClock.current += dt;
      mixer.update(dt);

      // Facial expressions
      if (vrm.expressionManager) {
        const cycle = blinkClock.current % 3.6;
        const blinkValue =
          cycle < 0.16 ? Math.sin((cycle / 0.16) * Math.PI) : 0;
        vrm.expressionManager.setValue("blink", blinkValue);

        const isSmiling = beat === "wave" || beat === "point";
        const targetSmile = isSmiling ? 0.65 : 0.1;
        const currentSmile = vrm.expressionManager.getValue("happy") ?? 0;
        vrm.expressionManager.setValue(
          "happy",
          THREE.MathUtils.lerp(currentSmile, targetSmile, dt * 6),
        );

        vrm.expressionManager.update();
      }

      // Dynamic hair and clothing secondary animation
      vrm.update(dt);
    } else {
      mixer.update(0);
      vrm.update(0);
    }

    const t = clock.current;

    // ── Motion Spans ──────────────────────────────────────────────────────
    const leave = span(p, 0.12, 0.3);
    const push = textPush(p);
    const walk = push.travel;
    const settle = span(p, 0.66, 0.80);

    const waveX = mobile ? -w * 0.22 : -w * 0.25;
    const walkFromX = waveX;
    const walkToX = mobile ? w * 0.5 : w * 0.58;
    const deskX = mobile ? -w * 0.08 : -w * 0.04;

    // In perch mode, character sits upright with legs hanging over palm
    const perchFeetY = seat.y - SITTING_HIP_OFFSET * modelScale;

    let x = THREE.MathUtils.lerp(seat.x, waveX, leave);
    let y = THREE.MathUtils.lerp(perchFeetY, floor, leave);
    // Face mostly toward the camera (as in target photo), slight 3/4 angle
    let rot = THREE.MathUtils.lerp(0.18, 0.05, leave);

    // Pointing beat: slight turn towards camera and headline
    if (p >= 0.35 && p < 0.5) {
      const pointTransition = span(p, 0.35, 0.42);
      rot = THREE.MathUtils.lerp(0.05, 0.2, pointTransition);
    }

    // Walking beat: turn right towards walk direction
    if (p >= 0.5) {
      x = THREE.MathUtils.lerp(walkFromX, walkToX, walk);
      rot = THREE.MathUtils.lerp(0.05, Math.PI / 2, span(p, 0.5, 0.56));
    }

    // Desk beat: rolls in from right edge already seated in chair
    if (p > 0.66) {
      x = THREE.MathUtils.lerp(walkToX, deskX, settle);
      rot = THREE.MathUtils.lerp(Math.PI / 2, 0.92, settle);
      y = floor;
    }

    character.current.position.set(
      x,
      y + Math.sin(t * 0.8) * 0.02 * (1 - leave),
      0.4,
    );
    character.current.rotation.y = rot + state.pointer.x * 0.1;

    // ── Laptop Prop ────────────────────────────────────────────────────────
    if (laptopRef.current) {
      const lapScale = Math.max(1 - span(p, 0.14, 0.22), 0.0001);
      laptopRef.current.scale.setScalar(lapScale);
      laptopRef.current.visible = p < 0.25;
    }

    // ── Desk Prop (seated in chair gliding into workstation) ────────────────
    if (deskRef.current) {
      deskRef.current.scale.setScalar(1);
      deskRef.current.position.y = 0;
      deskRef.current.visible = p > 0.66;
    }

    // ── Stone Hands Parallax & Fade ─────────────────────────────────────────
    const part = span(p, 0.12, 0.36);
    if (left.current) {
      left.current.position.set(
        palmPos.x - part * w * 0.55,
        palmPos.y - part * h * 0.35 + Math.sin(t * 0.6) * 0.03,
        -0.4,
      );
      left.current.rotation.z = Math.sin(t * 0.35) * 0.015 - part * 0.15;
    }
    if (right.current) {
      right.current.position.set(
        reachPos.x + part * w * 0.5,
        reachPos.y + part * h * 0.3 + Math.sin(t * 0.5 + 1) * 0.05,
        -0.6,
      );
      right.current.rotation.z = Math.sin(t * 0.35 + 2) * 0.03 + part * 0.12;
    }
    if (leftMat.current) leftMat.current.opacity = Math.max(1 - part, 0);
    if (rightMat.current) rightMat.current.opacity = Math.max(1 - part, 0);

    // ── Camera Cursor Parallax ──────────────────────────────────────────────
    state.camera.position.x = THREE.MathUtils.damp(
      state.camera.position.x,
      state.pointer.x * 0.18,
      3,
      dt,
    );
    state.camera.position.y = THREE.MathUtils.damp(
      state.camera.position.y,
      state.pointer.y * 0.1,
      3,
      dt,
    );
    state.camera.lookAt(0, 0, 0);

    // ── Floating Name Anchor Projection ────────────────────────────────────
    const name = document.querySelector<HTMLElement>(".story-name");
    if (name) {
      nameAnchor.set(
        walkFromX + (walkToX - walkFromX) * walk + standing * 0.28,
        floor + standing * 0.6,
        0.4,
      );
      nameAnchor.project(state.camera);
      name.style.left = `${((nameAnchor.x + 1) * size.width) / 2}px`;
      name.style.top = `${((1 - nameAnchor.y) * size.height) / 2}px`;
      name.style.opacity = String(push.opacity);
    }
  });

  const light = LIGHT[mode];
  const handTint = mode === "night" ? "#8890a8" : "#ffffff";

  if (!vrm) return null;

  return (
    <>
      {/* ── Lighting ── */}
      <ambientLight intensity={0.95 * light} />
      <directionalLight position={[4, 6, 5]} intensity={2.3 * light} />
      <directionalLight
        position={[-5, 2, -3]}
        intensity={0.85 * light}
        color={palette.fill}
      />
      <hemisphereLight args={["#f0f4ff", "#c4b8a8", 0.55 * light]} />

      {/* ── Left Stone Palm (Perch surface) ── */}
      <mesh
        ref={left}
        position={[palmPos.x, palmPos.y, -0.4]}
        scale={[palmSize, palmSize, 1]}
      >
        <planeGeometry />
        <meshBasicMaterial
          ref={leftMat}
          map={textures[0] ?? null}
          transparent
          depthWrite={false}
          toneMapped={false}
          color={handTint}
        />
      </mesh>

      {/* ── Right Stone Reaching Hand ── */}
      <mesh
        ref={right}
        position={[reachPos.x, reachPos.y, -0.6]}
        scale={[reachSize, reachSize, 1]}
      >
        <planeGeometry />
        <meshBasicMaterial
          ref={rightMat}
          map={textures[1] ?? null}
          transparent
          depthWrite={false}
          toneMapped={false}
          color={handTint}
        />
      </mesh>

      {/* ── Character & Props Root ── */}
      <group
        ref={character}
        position={[seat.x, seat.y - SITTING_HIP_OFFSET * modelScale, 0.4]}
        rotation={[0, 0.18, 0]}
      >
        <group ref={avatarRoot} scale={modelScale}>
          <primitive object={vrm.scene} position={[0, -feetOffsetY, 0]} />
          <group ref={laptopRef}>
            <Laptop palette={palette} />
          </group>
          <group ref={deskRef} scale={0.0001}>
            <Desk palette={palette} />
          </group>
        </group>
      </group>
    </>
  );
}
