"use client";

import { Canvas } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { preloadStoryAssets, StoryWorld, type SkyMode } from "./StoryAvatar";
import type { Palette } from "./DeskSet";

export type { SkyMode };

type Props = {
  mode?: SkyMode;
  onReady?: () => void;
};

class SceneErrorBoundary extends Component<
  { children: ReactNode; onError?: () => void },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("[PortfolioScene] 3D scene failed to render:", error);
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) {
      return <div className="story-fallback" aria-hidden="true" />;
    }
    return this.props.children;
  }
}

const DEFAULT_PALETTE: Palette = {
  silver: "#f1f0f4",
  fill: "#c9c4e6",
  laptop: "#f4f3f0",
  screen: "#d9dbe3",
  wood: "#e6d3b3",
  metal: "#1d1e22",
  glow: "#22d3ee",
  seat: "#2a2b30",
};

export default function PortfolioScene({ mode = "day", onReady }: Props) {
  const [palette, setPalette] = useState<Palette>(DEFAULT_PALETTE);
  const [reducedMotion, setReducedMotion] = useState(true);
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    preloadStoryAssets();
    requestAnimationFrame(() => {
      const css = getComputedStyle(document.documentElement);
      const v = (n: string) => css.getPropertyValue(n).trim();
      setPalette({
        silver: v("--scene-silver") || "#f1f0f4",
        fill: v("--scene-fill") || "#c9c4e6",
        laptop: v("--scene-laptop") || "#f4f3f0",
        screen: v("--scene-screen") || "#d9dbe3",
        wood: v("--scene-wood") || "#e6d3b3",
        metal: v("--scene-metal") || "#1d1e22",
        glow: v("--scene-glow") || "#22d3ee",
        seat: v("--scene-seat") || "#2a2b30",
      });
    });

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const handleReady = () => {
    wrapper.current?.setAttribute("data-scene-ready", "true");
    onReady?.();
  };

  return (
    <div
      ref={wrapper}
      className="portfolio-scene"
      role="img"
      aria-label="3D avatar of Shreya perched on a stone hand, waving, then walking to a floating desk in the clouds"
    >
      {palette && (
        <SceneErrorBoundary onError={handleReady}>
          <Canvas
            camera={{ position: [0, 0, 8], fov: 36 }}
            dpr={[1, 1.5]}
            gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
          >
            <Environment resolution={64}>
              <Lightformer
                position={[0, 4, 2]}
                intensity={1.6}
                scale={[8, 3, 1]}
                color={palette.silver}
              />
              <Lightformer
                position={[-4, 1, 2]}
                rotation-y={Math.PI / 2}
                intensity={1.1}
                scale={[8, 2, 1]}
                color={palette.fill}
              />
            </Environment>
            <Suspense fallback={null}>
              <StoryWorld
                reducedMotion={reducedMotion}
                mode={mode}
                palette={palette}
                onReady={handleReady}
              />
            </Suspense>
          </Canvas>
        </SceneErrorBoundary>
      )}
    </div>
  );
}
