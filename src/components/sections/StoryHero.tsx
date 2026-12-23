"use client";

import dynamic from "next/dynamic";
import { Moon, Sun, Sunrise } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { portfolioData } from "../../data/portfolioData";
import { storyProgressFromElement } from "../../lib/story";
import type { SkyMode } from "../scene/PortfolioScene";

const PortfolioScene = dynamic(() => import("../scene/PortfolioScene"), {
  ssr: false,
  loading: () => null,
});

const modes: { id: SkyMode; label: string; Icon: typeof Sun }[] = [
  { id: "day", label: "Day sky", Icon: Sun },
  { id: "dusk", label: "Sunset sky", Icon: Sunrise },
  { id: "night", label: "Night sky", Icon: Moon },
];

export function StoryHero() {
  const story = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<SkyMode>("day");
  const [webglOk, setWebglOk] = useState(true);
  // intro states: "loading" → "revealing" → "done"
  const [introPhase, setIntroPhase] = useState<"loading" | "revealing" | "done">("loading");
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => {
      try {
        const canvas = document.createElement("canvas");
        const ok = !!(
          canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
        );
        setWebglOk(ok);
        if (!ok) {
          setIntroPhase("done");
        }
      } catch {
        setWebglOk(false);
        setIntroPhase("done");
      }
    });
  }, []);

  // Once the 3D scene signals ready, start the reveal sequence
  const handleSceneReady = () => {
    setSceneReady(true);
    // Small pause so first frame is fully rendered, then begin reveal
    setTimeout(() => {
      setIntroPhase("revealing");
      // Add class to section to trigger coordinated entrance animations
      story.current?.classList.add("story-revealed");
    }, 200);
    // After reveal animation completes, mark done
    setTimeout(() => setIntroPhase("done"), 2000);
  };

  // Safety: force dismiss intro after 8s even if scene never signals ready
  useEffect(() => {
    const safety = setTimeout(() => {
      setIntroPhase((prev) => (prev === "loading" ? "revealing" : prev));
      document.getElementById("story")?.classList.add("story-revealed");
      setTimeout(() => setIntroPhase("done"), 1800);
    }, 8000);
    return () => clearTimeout(safety);
  }, []);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = story.current;
      if (!el) return;
      const p = storyProgressFromElement(el);
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Cursor parallax
    const onMouseMove = (e: MouseEvent) => {
      const mx = ((e.clientX / window.innerWidth) - 0.5) * 2;
      const my = ((e.clientY / window.innerHeight) - 0.5) * 2;
      story.current?.style.setProperty("--mx", mx.toFixed(4));
      story.current?.style.setProperty("--my", my.toFixed(4));
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("mousemove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("mousemove", onMouseMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  const fullName = portfolioData.name.toUpperCase();

  return (
    <>
      {/* ── Cinematic intro overlay ── */}
      {introPhase !== "done" && (
        <div
          className="story-intro-overlay"
          data-phase={introPhase}
          aria-hidden="true"
        >
          <div className="story-intro-overlay-inner">
            {/* Sky gradient that matches the backdrop before it loads */}
            <div className="story-intro-sky" />
            {/* Animated name mark */}
            <div className="story-intro-brand">
              <span className="story-intro-initial">S</span>
              <span className="story-intro-name">hreya Rakholiya</span>
            </div>
            {/* Loading indicator — hides when scene ready */}
            {!sceneReady && (
              <div className="story-intro-loader" aria-label="Loading 3D scene">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>
        </div>
      )}

      <section
        id="story"
        ref={story}
        className="story"
        data-mode={mode}
        aria-label="Cinematic introduction"
      >
        <div className="story-pin">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/scene/cloud-sky-soft.jpg"
            alt=""
            width={1920}
            height={1088}
            className="sky-backdrop"
          />
          <div className="sky-tint" />

          {webglOk ? (
            <PortfolioScene mode={mode} onReady={handleSceneReady} />
          ) : (
            <div className="story-fallback" aria-hidden="true" />
          )}

          <h1 className="story-headline pointer-events-none">
            websites that refuse to look like everyone else.
          </h1>
          <p className="story-intro pointer-events-none">
            {portfolioData.name}, {portfolioData.role.toLowerCase()}.{" "}
            {portfolioData.subheadline}
          </p>
          <div className="story-name pointer-events-none" aria-hidden="true">
            {fullName}
          </div>
          <p className="story-note pointer-events-none">
            APIs, realtime servers, queues and AI pipelines — built to ship and
            stay up.
          </p>
          <div className="story-desk pointer-events-none">
            <h2>
              Get found. Get trusted.
              <br />
              Get shipped.
            </h2>
            <ul>
              <li>Production APIs that scale</li>
              <li>Realtime systems that hold up</li>
              <li>Automation that keeps working</li>
            </ul>
          </div>
          <p className="story-desk-note pointer-events-none">
            <span>Me, building your next backend.</span>
            A service should do more than respond. It should stay fast, stay
            secure, and keep earning trust long after launch.
          </p>

          <div className="sky-modes" role="group" aria-label="Sky lighting">
            {modes.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                aria-pressed={mode === id}
                onClick={() => setMode(id)}
                className="sky-mode"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
            <span
              className="sky-mode-track"
              style={
                {
                  "--mode-index": modes.findIndex((m) => m.id === mode),
                } as CSSProperties
              }
            />
          </div>
        </div>
      </section>
    </>
  );
}
