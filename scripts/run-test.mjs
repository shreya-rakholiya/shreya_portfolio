import { spawn } from "child_process";
import http from "http";

function waitForServer(url, maxAttempts = 30) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const req = http.get(url, (res) => {
        if (res.statusCode === 200) {
          resolve(true);
        } else {
          retry();
        }
      });
      req.on("error", () => retry());
      req.setTimeout(2000, () => {
        req.destroy();
        retry();
      });
    };

    const retry = () => {
      if (attempts >= maxAttempts) {
        reject(new Error("Server did not become ready in time"));
      } else {
        setTimeout(check, 1000);
      }
    };

    check();
  });
}

const PORT = process.env.PORT || 3888;
const HOST = "127.0.0.1";
const URL = `http://${HOST}:${PORT}`;

console.log(`[Runner] Starting Next.js server on ${HOST}:${PORT}...`);
const server = spawn("node", ["./node_modules/next/dist/bin/next", "start", "-p", String(PORT), "-H", HOST], {
  stdio: ["ignore", "pipe", "pipe"],
  shell: false,
});

let isReady = false;
let readyCallback = null;

server.stdout.on("data", (data) => {
  const msg = data.toString();
  if (msg.includes("Ready in") || msg.includes("http")) {
    console.log("[Server]", msg.trim());
    if (!isReady) {
      isReady = true;
      if (readyCallback) readyCallback();
    }
  }
});

server.stderr.on("data", (data) => {
  console.error("[Server Error]", data.toString().trim());
});

try {
  if (!isReady) {
    await new Promise((resolve) => {
      readyCallback = resolve;
      // also fallback to polling
      waitForServer(URL, 15).then(() => {
        if (!isReady) {
          isReady = true;
          resolve();
        }
      }).catch(() => {});
    });
  }
  console.log("[Runner] Server is ready! Launching Playwright scene test...");

  const testScript = process.argv[2] || "scripts/test-scene.mjs";
  const testProc = spawn("node", [testScript], {
    stdio: "inherit",
    shell: false,
    env: { ...process.env, BASE_URL: URL },
  });

  const exitCode = await new Promise((resolve) => {
    testProc.on("close", resolve);
  });

  console.log(`[Runner] Test process finished with exit code ${exitCode}`);
  process.exit(exitCode || 0);
} catch (err) {
  console.error("[Runner Error]", err);
  process.exit(1);
} finally {
  console.log("[Runner] Stopping server...");
  server.kill("SIGTERM");
  setTimeout(() => server.kill("SIGKILL"), 2000);
}
