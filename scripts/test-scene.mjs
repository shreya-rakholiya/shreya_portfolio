import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const outDir = join(process.cwd(), ".tmp-test");
mkdirSync(outDir, { recursive: true });

const errors = [];
const warnings = [];
const logs = [];

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--use-gl=angle", "--use-angle=swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
});

page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
page.on("console", (msg) => {
  const text = msg.text();
  const type = msg.type();
  if (type === "error") errors.push(`console.error: ${text}`);
  else if (type === "warning") warnings.push(text);
  else if (text.includes("[StoryAvatar]") || text.includes("Failed"))
    logs.push(text);
});

page.on("response", (res) => {
  if (res.url().includes("/models/") && res.status() >= 400) {
    errors.push(`asset ${res.status()}: ${res.url()}`);
  }
});

console.log("Navigating", BASE);
await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 120000 });

// Wait for canvas + scene ready (VRM is large)
const ready = await page
  .waitForFunction(
    () => {
      const scene = document.querySelector(".portfolio-scene");
      const canvas = document.querySelector(".portfolio-scene canvas");
      return !!(scene && canvas && scene.getAttribute("data-scene-ready") === "true");
    },
    { timeout: 120000 },
  )
  .then(() => true)
  .catch(() => false);

console.log("scene-ready:", ready);

await page.waitForTimeout(4000);
await page.screenshot({
  path: join(outDir, "01-perch.png"),
  fullPage: false,
});

const story = page.locator("#story");
const box = await story.boundingBox();
if (box) {
  // Scroll through story beats
  const targets = [0.25, 0.45, 0.62, 0.85].map(
    (t) => box.y + (box.height - 900) * t,
  );
  let i = 2;
  for (const y of targets) {
    await page.evaluate((scrollY) => window.scrollTo(0, scrollY), Math.max(0, y));
    await page.waitForTimeout(2500);
    await page.screenshot({
      path: join(outDir, `${String(i).padStart(2, "0")}-scroll.png`),
      fullPage: false,
    });
    if (i === 5) {
      await page.screenshot({
        path: join(outDir, "desk-close-up.png"),
        clip: { x: 500, y: 460, width: 500, height: 320 },
      });
    }
    i += 1;
  }
}

const diag = await page.evaluate(() => {
  const el = document.getElementById("story");
  const canvas = document.querySelector(".portfolio-scene canvas");
  const p = el?.style.getPropertyValue("--p") || "unset";
  return {
    p,
    hasCanvas: !!canvas,
    canvasSize: canvas
      ? { w: canvas.width, h: canvas.height }
      : null,
    sceneReady: document
      .querySelector(".portfolio-scene")
      ?.getAttribute("data-scene-ready"),
    webgl:
      !!document.createElement("canvas").getContext("webgl") ||
      !!document.createElement("canvas").getContext("webgl2"),
  };
});

const report = { ready, diag, errors, warnings: warnings.slice(0, 20), logs };
writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

await browser.close();
process.exit(errors.length ? 1 : 0);
