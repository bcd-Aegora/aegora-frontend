#!/usr/bin/env node
/**
 * Local full stack in one command: `npm run dev:stack`.
 *
 * 1. Postgres + Redis (docker compose in the backend checkout), waiting until healthy.
 * 2. Pending Prisma migrations.
 * 3. The Nest API (`npm run start:dev`), unless one is already answering.
 * 4. The console (`next dev`) once the API reports ready.
 *
 * Any failed step stops the whole stack with the reason. Ctrl+C stops both servers.
 *
 * Env:
 *   AEGORA_BACKEND_DIR   backend checkout (default: ../aegora-backend)
 *   AEGORA_API_BASE_URL  API origin to wait on (default: http://localhost:4000)
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = resolve(process.env.AEGORA_BACKEND_DIR ?? resolve(frontendDir, "..", "aegora-backend"));
const apiBase = (process.env.AEGORA_API_BASE_URL ?? "http://localhost:4000").replace(/\/$/, "");
const READY_TIMEOUT_MS = 120_000;
const isWindows = process.platform === "win32";

const children = new Set();
let stopping = false;

function log(message) {
  console.log(`\x1b[36m[stack]\x1b[0m ${message}`);
}

function fail(message) {
  console.error(`\x1b[31m[stack]\x1b[0m ${message}`);
  stopAll(1);
}

/**
 * npm/npx/docker are .cmd shims on Windows and need a shell. Node deprecates passing an args
 * array alongside `shell: true`, so on Windows the command goes in as one string (args here
 * are fixed literals with no spaces or quotes).
 */
function command(cmd, args) {
  return isWindows ? { file: [cmd, ...args].join(" "), args: [] } : { file: cmd, args };
}

/** Runs a setup command to completion, streaming its output. Non-zero exit stops the stack. */
function runStep(label, cmd, cmdArgs, cwd) {
  log(label);
  const { file, args } = command(cmd, cmdArgs);
  const result = spawnSync(file, args, { cwd, stdio: "inherit", shell: isWindows });
  if (result.error) fail(`${label} could not start: ${result.error.message}`);
  if (result.status !== 0) fail(`${label} failed (exit ${result.status}).`);
}

/** Starts a long-running server and prefixes each output line with its name. */
function startServer(name, color, cmd, cmdArgs, cwd) {
  const { file, args } = command(cmd, cmdArgs);
  const child = spawn(file, args, { cwd, shell: isWindows, env: process.env });
  children.add(child);
  const prefix = `\x1b[${color}m[${name}]\x1b[0m `;
  const pipe = (stream, target) => {
    let buffer = "";
    stream.on("data", (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? "";
      for (const line of lines) target.write(prefix + line + "\n");
    });
  };
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on("exit", (code) => {
    children.delete(child);
    if (!stopping) fail(`${name} exited (code ${code ?? "signal"}). Stopping the stack.`);
  });
  return child;
}

function killTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (isWindows) {
    // shell:true wraps the server in cmd.exe; only a tree kill reaches the node process.
    spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    child.kill("SIGTERM");
  }
}

function stopAll(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) killTree(child);
  process.exit(code);
}

async function isReady() {
  try {
    const response = await fetch(`${apiBase}/health/ready`, { signal: AbortSignal.timeout(3_000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForApi() {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await isReady()) return;
    await new Promise((done) => setTimeout(done, 1_500));
  }
  fail(`API at ${apiBase} was not ready after ${READY_TIMEOUT_MS / 1000}s. See the [api] output above.`);
}

process.on("SIGINT", () => stopAll(0));
process.on("SIGTERM", () => stopAll(0));

if (!existsSync(resolve(backendDir, "package.json"))) {
  fail(`Backend checkout not found at ${backendDir}. Clone aegora-backend there or set AEGORA_BACKEND_DIR.`);
}

runStep("Starting Postgres and Redis…", "docker", ["compose", "up", "-d", "--wait", "postgres", "redis"], backendDir);
runStep("Applying database migrations…", "npx", ["prisma", "migrate", "deploy"], backendDir);

if (await isReady()) {
  log(`API already running at ${apiBase}; using it.`);
} else {
  log(`Starting the API at ${apiBase}…`);
  startServer("api", "35", "npm", ["run", "start:dev"], backendDir);
  await waitForApi();
  log("API is ready.");
}

log("Starting the console…");
startServer("web", "32", "npm", ["run", "dev"], frontendDir);
