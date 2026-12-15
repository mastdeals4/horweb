import { spawn } from "node:child_process";

const children = [];

function start(name, cmd, args, extraEnv = {}) {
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

start("api-server", "pnpm", ["--filter", "@workspace/api-server", "run", "dev"], {
  PORT: process.env.API_PORT ?? "8080",
});

start("heer-website", "pnpm", ["--filter", "@workspace/heer-website", "run", "dev"], {
  PORT: process.env.PORT ?? "5173",
  BASE_PATH: process.env.BASE_PATH ?? "/",
});

function shutdown() {
  for (const child of children) {
    child.kill("SIGTERM");
  }
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
