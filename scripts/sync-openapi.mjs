import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const here = path.dirname(fileURLToPath(import.meta.url));
const feRoot = path.resolve(here, "..");
const source = path.resolve(feRoot, "..", "aegora-backend", "openapi", "openapi.json");
const destDir = path.join(feRoot, "openapi");
const dest = path.join(destDir, "openapi.json");

if (!existsSync(source)) {
  console.error(
    `Missing backend OpenAPI at ${source}. Run \`npm run openapi:export\` in aegora-backend first.`,
  );
  process.exit(1);
}

mkdirSync(destDir, { recursive: true });
copyFileSync(source, dest);
console.log(`Copied ${source} -> ${dest}`);

const generate = spawnSync("npm", ["run", "openapi:generate"], {
  cwd: feRoot,
  stdio: "inherit",
  shell: true,
});
process.exit(generate.status ?? 1);
