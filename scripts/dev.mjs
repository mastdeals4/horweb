import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootEnvPath = resolve(__dirname, "../.env");
if (existsSync(rootEnvPath) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(rootEnvPath);
}

const children = [];
let shuttingDown = false;

function cleanup(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill("SIGTERM");
    }
  }
  setTimeout(() => process.exit(exitCode), 150);
}

function runAndWait(name, cmd, args, extraEnv = {}) {
  console.log(`[dev] building ${name}...`);
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      stdio: "inherit",
      shell: process.platform === "win32",
      env: { ...process.env, ...extraEnv },
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${name} exited with code ${code}`));
    });
  });
}

function startDaemon(name, cmd, args, extraEnv = {}) {
  console.log(`[dev] starting ${name}...`);
  const child = spawn(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...extraEnv },
  });
  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    console.error(`[dev] ${name} exited unexpectedly (code=${code}, signal=${signal})`);
    cleanup(code && code !== 0 ? code : 1);
  });
  children.push(child);
  return child;
}

function isPortInUse(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(true));
    server.once("listening", () => server.close(() => resolve(false)));
    server.listen(port, "0.0.0.0");
  });
}

async function waitForHttp(url, label, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (shuttingDown) return;
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // Not ready yet.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${label} at ${url}`);
}

async function main() {
  const apiPort = Number(process.env.API_PORT ?? "8080");
  const webPort = Number(process.env.WEB_PORT ?? "5173");

  if (await isPortInUse(apiPort)) {
    console.log(`[dev] port ${apiPort} already in use — API server already running`);
  } else {
    await runAndWait("server", "pnpm", ["--filter", "./server", "run", "build"]);
    startDaemon("server", "pnpm", ["--filter", "./server", "run", "start"], {
      NODE_ENV: process.env.NODE_ENV ?? "development",
      PORT: String(apiPort),
    });
    await waitForHttp(`http://127.0.0.1:${apiPort}/api/healthz`, "server");
    console.log(`[dev] api-server ready on http://localhost:${apiPort}`);
  }

  if (await isPortInUse(webPort)) {
    console.log(`[dev] port ${webPort} already in use — frontend already running`);
  } else {
    startDaemon("heer-website", "pnpm", ["run", "dev:web"], {
      PORT: String(webPort),
      BASE_PATH: process.env.BASE_PATH ?? "/",
    });
    await waitForHttp(`http://127.0.0.1:${webPort}/`, "heer-website");
    console.log(`[dev] heer-website ready on http://localhost:${webPort}`);
  }

  if (children.length === 0) {
    console.log("[dev] Both servers were already running.");
    return;
  }

  console.log(`[dev] Workspace ready (API :${apiPort}, Web :${webPort})`);
}

process.on("SIGINT", () => cleanup(0));
process.on("SIGTERM", () => cleanup(0));

main().catch((err) => {
  console.error("[dev] failed to start:", err.message);
  cleanup(1);
});
