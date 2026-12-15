import { spawn } from "node:child_process";
import net from "node:net";

const children = [];

function start(name, cmd, args, extraEnv = {}) {
  console.log(`[dev] starting ${name}...`);
  const child = spawn(cmd, args, {
    stdio: "inherit",
    shell: process.platform === "win32",
    env: { ...process.env, ...extraEnv },
  });
  child.on("exit", (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[dev] ${name} exited with code ${code}`);
    }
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

async function main() {
  const apiPort = Number(process.env.API_PORT ?? "8080");
  const webPort = Number(process.env.WEB_PORT ?? "5173");
  if (await isPortInUse(apiPort)) {
    console.log(`[dev] port ${apiPort} already in use — API server already running, skipping`);
  } else {
    start("api-server", "pnpm", ["--filter", "@workspace/api-server", "run", "dev"], {
      PORT: String(apiPort),
    });
  }

  if (await isPortInUse(webPort)) {
    console.log(`[dev] port ${webPort} already in use — frontend already running, skipping`);
  } else {
    start("heer-website", "pnpm", ["--filter", "@workspace/heer-website", "run", "dev"], {
      PORT: String(webPort),
      BASE_PATH: process.env.BASE_PATH ?? "/",
    });
  }
}

function shutdown() {
  for (const child of children) {
    child.kill("SIGTERM");
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

main().catch((err) => {
  console.error("[dev] failed to start:", err);
  process.exit(1);
});
