import { spawnSync } from "node:child_process";
import { existsSync, renameSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const apiDir = join(root, "src", "app", "api");
const parkedApiDir = join(root, "src", "app", "_api_static_export_parked");
const isStaticExport =
  process.env.GITHUB_PAGES === "true" || process.env.NEXT_PUBLIC_STATIC_EXPORT === "true";

function parkApiRoutes() {
  if (!isStaticExport || !existsSync(apiDir)) return false;
  if (existsSync(parkedApiDir)) {
    throw new Error("Static export park directory already exists: src/app/_api_static_export_parked");
  }
  renameSync(apiDir, parkedApiDir);
  return true;
}

function restoreApiRoutes(parked) {
  if (!parked) return;
  if (existsSync(apiDir)) return;
  if (existsSync(parkedApiDir)) renameSync(parkedApiDir, apiDir);
}

const parked = parkApiRoutes();
let status = 1;
try {
  const result = spawnSync("npx", ["next", "build"], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
    shell: process.platform === "win32",
  });
  status = result.status ?? 1;
} finally {
  restoreApiRoutes(parked);
}

process.exit(status);
