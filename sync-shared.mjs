/* Copy the shared reader code from the Chrome extension source (source of truth). */
import { cpSync, rmSync, copyFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const CHROME = resolve(HERE, "../flashread-chrome");
const APP = resolve(HERE, "../flashread-app");

for (const dir of ["shared", "vendor", "fonts"]) {
  rmSync(join(HERE, dir), { recursive: true, force: true });
  cpSync(join(CHROME, dir), join(HERE, dir), { recursive: true });
}
copyFileSync(join(CHROME, "app/app.css"), join(HERE, "app.css"));
// same localStorage-backed FRStore as the desktop app
copyFileSync(join(APP, "storage-desktop.js"), join(HERE, "storage-local.js"));
// shared/storage.js needs extension APIs — not used on the web
rmSync(join(HERE, "shared/storage.js"), { force: true });
console.log("flashread-web synced from flashread-chrome");
