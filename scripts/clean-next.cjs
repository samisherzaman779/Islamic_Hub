/**
 * Remove .next and optional Next/turbopack caches. Fixes:
 * - missing next-font-manifest.json, routes-manifest.json
 * - MODULE_NOT_FOUND for numbered webpack chunks (e.g. ./1331.js) when runtime and chunks are out of sync
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");

function rm(name) {
  const p = path.join(root, name);
  try {
    fs.rmSync(p, { recursive: true, force: true });
  } catch (e) {
    if (e && e.code !== "ENOENT") {
      console.error(e);
      process.exit(1);
    }
  }
}

rm(".next");
/* SWC / tooling cache outside .next (safe to clear if chunks stay broken after only .next) */
rm("node_modules/.cache");
rm(".turbo");
