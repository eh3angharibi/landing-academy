import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, rm, symlink } from "node:fs/promises";
import { createServer } from "node:net";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const workDirectory = join(root, ".cms");
const next = join(root, "node_modules", "next", "dist", "bin", "next");
export const setupScript = join(root, "scripts", "setup-cms.mjs");
export const seed = JSON.parse(await readFile(join(root, "content", "site.json"), "utf8"));
export const hash = (key) => createHash("sha256").update(key).digest("hex");

export function runNode(args, cwd, env = process.env) {
  const child = spawn(process.execPath, args, { cwd, env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = "";
  child.stdout.setEncoding("utf8").on("data", (text) => { output += text; });
  child.stderr.setEncoding("utf8").on("data", (text) => { output += text; });
  const done = new Promise((resolve) => {
    child.once("error", (error) => { output += error.message; });
    child.once("close", (code) => resolve({ code, output }));
  });
  return {
    done,
    stop: async () => { child.kill(); await done; },
    isRunning: () => child.exitCode === null && child.signalCode === null && Boolean(child.pid),
    output: () => output,
  };
}

async function availablePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => socket.once("error", reject).listen(0, "127.0.0.1", resolve));
  const { port } = socket.address();
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  return port;
}

export async function makeProject() {
  await mkdir(workDirectory, { recursive: true });
  const directory = await mkdtemp(join(workDirectory, "test-project-"));
  const databasePath = join(directory, "cms.sqlite");
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  const key = randomBytes(32).toString("hex");
  const env = {
    ...process.env,
    CMS_ORIGIN: origin,
    CMS_ACCESS_KEY_HASH: hash(key),
    CMS_DB_PATH: databasePath,
    NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "production",
  };
  delete env.PAGES_BASE_PATH;
  let server;

  async function dispose() {
    await server?.stop();
    if (dirname(directory) === workDirectory && basename(directory).startsWith("test-project-")) {
      await rm(directory, { recursive: true, force: true, maxRetries: 5 });
    }
  }

  try {
    await Promise.all([
      ...["app", "content", "public", "next.config.mjs", "postcss.config.mjs", "package.json"].map(
        (name) => cp(join(root, name), join(directory, name), { recursive: true }),
      ),
      symlink(join(root, "node_modules"), join(directory, "node_modules"), process.platform === "win32" ? "junction" : "dir"),
    ]);
  } catch (error) {
    await dispose();
    throw error;
  }

  return {
    directory, origin, key, dispose,
    async build(overrides) {
      const { code, output } = await runNode([next, "build"], directory, { ...env, ...overrides }).done;
      if (code !== 0) throw new Error(output);
    },
    async start(overrides) {
      await server?.stop();
      server = runNode([next, "start", "--hostname", "127.0.0.1", "--port", String(port)], directory, { ...env, ...overrides });
      for (let attempt = 0; attempt < 80 && server.isRunning(); attempt++) {
        const response = await fetch(origin, { signal: AbortSignal.timeout(1_500) }).catch(() => null);
        if (response?.ok) {
          await response.body.cancel();
          return;
        }
        await delay(125);
      }
      throw new Error(`Test server did not start.\n${server.output()}`);
    },
    withDatabase(action) {
      const database = new DatabaseSync(databasePath, { timeout: 5_000 });
      try {
        return action(database);
      } finally {
        database.close();
      }
    },
    api(operation, data, cookie, headers) {
      return fetch(`${origin}/admin/api`, {
        method: "POST",
        headers: { Origin: origin, "Content-Type": "application/json", ...(cookie && { Cookie: cookie }), ...headers },
        body: JSON.stringify({ operation, ...data }),
      });
    },
  };
}
