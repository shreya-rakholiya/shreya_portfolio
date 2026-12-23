import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import work1 from "@/assets/work1.jpg";
import work2 from "@/assets/work2.jpg";
import cloudSky from "@/assets/cloud-sky-soft.jpg";
import { Menu, Moon, Sun, Sunrise, X } from "lucide-react";
import type { SkyMode } from "@/components/PortfolioScene";

const PortfolioScene = lazy(() => import("@/components/PortfolioScene"));

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Shreyu Rakholiya — Creative Developer" },
      { name: "description", content: "Websites, 3D experiences, Shopify stores and AI automation built to stand out and sell." },
      { property: "og:title", content: "Shreyu Rakholiya — Creative Developer" },
      { property: "og:description", content: "Websites, 3D experiences, Shopify stores and AI automation built to stand out and sell." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const services = [
  { n: "01", t: "Full-stack development", tag: "Sites that pull their weight", d: "React, TypeScript, APIs and databases." },
  { n: "02", t: "3D & design", tag: "Hard to forget", d: "Three.js, shaders and motion." },
  { n: "03", t: "Shopify", tag: "Made to sell", d: "Custom themes and headless stores." },
  { n: "04", t: "AI automation", tag: "Works overnight", d: "n8n, Make, Zapier and AI assistants." },
];

const work = [
  { img: work1, title: "Studio Nova", line: "A portfolio that moves only when it matters.", year: "2026" },
  { img: work2, title: "Halo Goods", line: "A storefront built for launch-day traffic.", year: "2025" },
];

const quotes = [
  { q: "Fast, thoughtful and genuinely creative. The new site doubled our enquiries.", who: "Client name · Agency" },
  { q: "Clear communication, delivered on time, and the details were spot on.", who: "Client name · Brand" },
  { q: "Our store finally feels like our brand. Sales followed.", who: "Client name · Shop" },
];

function Index() {
  const [i, setI] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mode, setMode] = useState<SkyMode>("day");
  const story = useRef<HTMLElement>(null);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = story.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const p = Math.min(Math.max(-r.top / Math.max(r.height - window.innerHeight, 1), 0), 1);
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, []);
  const modes: { id: SkyMode; label: string; Icon: typeof Sun }[] = [
    { id: "day", label: "Day sky", Icon: Sun },
    { id: "dusk", label: "Sunset sky", Icon: Sunrise },
    { id: "night", label: "Night sky", Icon: Moon },
  ];
  return (
    <main className="min-h-screen">
      <header className="sky-navigation fixed top-0 z-30 flex w-full items-center justify-between px-6 py-5 md:px-12">
        <a href="#" className="sky-logo" aria-label="Shreyu Rakholiya home">SR</a>
        <a href="#" className="hidden text-lg font-medium sm:block">ShreyuRakholiya</a>
        <Button variant="ghost" aria-label={menuOpen ? "Close menu" : "Open menu"} onClick={() => setMenuOpen(!menuOpen)} className="sky-menu text-base tracking-wide">{menuOpen ? <X /> : <Menu className="sm:hidden" />}<span className="hidden sm:inline">MENU</span></Button>
        {menuOpen && <nav className="absolute right-6 top-20 flex min-w-48 flex-col gap-5 rounded-md border bg-background p-6 text-foreground shadow-lg md:right-12">
          {["Work", "Services", "About", "Contact"].map((l) => <a key={l} href={`#${l.toLowerCase()}`} onClick={() => setMenuOpen(false)} className="hover:text-muted-foreground">{l}</a>)}
        </nav>}
      </header>

      <section id="story" ref={story} className="story" data-mode={mode}>
        <div className="story-pin">
          <img src={cloudSky} alt="" width={1920} height={1088} className="sky-backdrop" />
          <div className="sky-tint" />
          <Suspense fallback={null}><PortfolioScene mode={mode} /></Suspense>
          <h1 className="story-headline pointer-events-none">Websites that refuse to look like everyone else.</h1>
          <p className="story-intro pointer-events-none">Shreyu Rakholiya, full-stack developer. I design and build websites, 3D experiences, Shopify stores and AI automation for brands that want to stand out, and sell.</p>
          <div className="story-name pointer-events-none" aria-hidden="true">SHREYU</div>
          <p className="story-note pointer-events-none">Every pixel, every interaction, built with intent — so your site works as hard as you do.</p>
          <div className="story-desk pointer-events-none">
            <h2>Get found. Get chosen.<br />Get bought.</h2>
            <ul><li>Fast on any phone</li><li>Seen on Google and in AI answers</li><li>Built to turn visits into sales</li></ul>
          </div>
          <p className="story-desk-note pointer-events-none"><span>Me, building your next site.</span>A website should do more than sit there. It should work for you every day, long after launch.</p>
          <div className="sky-modes" role="group" aria-label="Sky lighting">
            {modes.map(({ id, label, Icon }) => (
              <Button key={id} variant="ghost" size="icon" aria-label={label} aria-pressed={mode === id} onClick={() => setMode(id)} className="sky-mode"><Icon /></Button>
            ))}
            <span className="sky-mode-track" style={{ ["--mode-index" as string]: modes.findIndex((m) => m.id === mode) }} />
          </div>
        </div>
      </section>

      <section id="intro" className="px-6 py-24 md:px-12">
        <p className="mb-6 text-sm uppercase tracking-widest text-muted-foreground">01 — Who I am</p>
        <h2 className="max-w-5xl text-4xl leading-[1.08] md:text-6xl">I’m Shreyu, a developer who cares about how things feel. <span className="text-muted-foreground">Design, code and 3D — under one roof.</span></h2>
      </section>

      <div className="overflow-hidden border-y py-6">
        <div className="flex w-max animate-marquee gap-12 text-4xl md:text-6xl">
          {[...Array(2)].flatMap((_, k) => ["Full-stack", "·", "3D & WebGL", "·", "Shopify", "·", "AI automation", "·"].map((w, j) => <span key={`${k}-${j}`}>{w}</span>))}
        </div>
      </div>

      <section id="services" className="px-6 py-24 md:px-12">
        <p className="mb-4 text-sm uppercase tracking-widest text-muted-foreground">02 — Services</p><h2 className="mb-12 text-5xl md:text-7xl">What I do</h2>
        <div className="border-t">
          {services.map((s) => (
            <div key={s.n} className="group grid gap-2 border-b py-8 md:grid-cols-[120px_1fr_1fr] md:items-baseline">
              <span className="font-mono text-sm text-muted-foreground">{s.n}</span>
              <h3 className="text-3xl transition-transform duration-300 group-hover:translate-x-2 md:text-5xl">{s.t}</h3>
              <div className="md:text-right"><p className="text-lg">{s.tag}</p><p className="text-muted-foreground">{s.d}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section id="work" className="px-6 py-24 md:px-12">
        <div className="mb-12 flex items-end justify-between">
          <h2 className="text-5xl md:text-7xl">Selected work</h2>
          <span className="text-muted-foreground">’25–26</span>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {work.map((w) => (
            <a key={w.title} href="#" className="group block">
              <div className="overflow-hidden rounded-xl">
                <img src={w.img} alt={`${w.title} project preview`} width={1280} height={832} loading="lazy" className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              </div>
              <div className="mt-4 flex justify-between">
                <div>
                  <h3 className="text-2xl">{w.title}</h3>
                  <p className="text-muted-foreground">{w.line}</p>
                </div>
                <span className="text-muted-foreground">{w.year}</span>
              </div>
            </a>
          ))}
        </div>
      </section>

      <section id="about" className="px-6 py-24 md:px-12">
        <div className="mb-10 flex items-center justify-between border-b pb-4 font-mono text-sm uppercase text-muted-foreground"><span>What clients say</span><span>{String(i + 1).padStart(2, "0")}/{String(quotes.length).padStart(2, "0")}</span></div>
        <blockquote className="max-w-4xl text-3xl leading-tight md:text-5xl">“{quotes[i]?.q}”</blockquote>
        <div className="mt-8 flex items-center justify-between">
          <p className="text-muted-foreground">★ 5.0 · {quotes[i]?.who}</p>
          <div className="flex gap-2">
            {[-1, 1].map((d) => (
              <Button variant="outline" size="icon" key={d} aria-label={d < 0 ? "Previous" : "Next"} onClick={() => setI((i + d + quotes.length) % quotes.length)} className="h-12 w-12 rounded-full border transition-colors hover:border-primary hover:text-primary">
                {d < 0 ? "←" : "→"}
              </Button>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" className="px-6 py-32 text-center md:px-12">
        <p className="text-muted-foreground">Got a project in mind?</p>
        <h2 className="mt-4 text-6xl md:text-[8rem] leading-none">Let's make it <span className="text-primary">simple.</span></h2>
        <a href="mailto:hello@example.com" className="mt-10 inline-block rounded-full bg-primary px-10 py-4 text-lg font-medium text-primary-foreground transition-transform hover:scale-105">hello@example.com</a>
      </section>

      <footer className="flex flex-col justify-between gap-4 border-t px-6 py-8 text-sm text-muted-foreground md:flex-row md:px-12">
        <span>© 2026 Shreyu Rakholiya · India · Working worldwide</span>
        <div className="flex gap-6">
          {["LinkedIn", "Instagram", "GitHub"].map((s) => <a key={s} href="#" className="hover:text-primary">{s}</a>)}
        </div>
      </footer>
    </main>
  );
}
