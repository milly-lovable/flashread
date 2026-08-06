/* Deploy the PWA to GitHub Pages: sync shared code, stamp the service-worker
   cache version (cache-first would otherwise pin returning users to stale
   assets forever), commit, push. */
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const run = (cmd) => execSync(cmd, { cwd: HERE, stdio: "inherit" });

run("node sync-shared.mjs");

const swPath = join(HERE, "sw.js");
const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
const sw = readFileSync(swPath, "utf8").replace(
  /const CACHE = "flashread-[^"]*";/,
  `const CACHE = "flashread-${stamp}";`
);
writeFileSync(swPath, sw);
console.log(`sw cache stamped: flashread-${stamp}`);

run("git add -A");
try {
  run(`git -c user.name="milly" -c user.email="milly@lovable.dev" commit -m "deploy ${stamp}"`);
} catch {
  console.log("nothing to commit");
}
run("git push origin master");
console.log("✓ pushed — GitHub Pages redeploys in ~1 min");
