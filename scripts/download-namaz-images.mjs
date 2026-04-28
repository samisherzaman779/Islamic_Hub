#!/usr/bin/env node
/**
 * Download Salah step images from Pinterest into a fiqh subfolder.
 *
 * Output matches `data/ibadat/namaz-visual.json` (Hanafi) and `namaz-visual-jafari.json` (Jaʿfarī):
 *   public/images/namaz/hanafi/*.jfif
 *   public/images/namaz/jafari/*.png  (+ qunut.png for Fajr Qunūt)
 *
 * Run:
 *   node scripts/download-namaz-images.mjs
 *   node scripts/download-namaz-images.mjs --fiqh=hanafi
 *   node scripts/download-namaz-images.mjs --fiqh=jafari
 *
 * Pinterest may block automated requests. If it fails, use manual download:
 * See scripts/download-namaz-images.md
 */

import https from "https";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, "..");
const NAMAZ_DIR = path.join(ROOT, "public", "images", "namaz");

function parseFiqh() {
  const arg = process.argv.find((a) => a.startsWith("--fiqh="));
  const v = arg?.split("=")[1]?.toLowerCase();
  if (v === "jafari" || v === "jafri") return "jafari";
  return "hanafi";
}

const FIQH = parseFiqh();
const OUT_DIR = path.join(NAMAZ_DIR, FIQH === "jafari" ? "jafari" : "hanafi");

/** Matches each fiqh JSON: Hanafi → .jfif, Jaʿfarī → .png */
const IMAGE_EXT = FIQH === "jafari" ? "png" : "jfif";

/** Shared poses (Hanafi + Jaʿfarī visual guides) */
const SHARED_DOWNLOADS = [
  { base: "takbeer", url: "https://www.pinterest.com/pin/26599454039856100/" },
  { base: "qiyam", url: "https://www.pinterest.com/pin/26599454039856102/" },
  { base: "standing", url: "https://www.pinterest.com/pin/26599454039856109/" },
  { base: "ruku", url: "https://www.pinterest.com/pin/26599454039856107/" },
  { base: "sujood", url: "https://www.pinterest.com/pin/26599454039856107/" },
  { base: "sitting", url: "https://www.pinterest.com/pin/26599454039856110/" },
  { base: "salam", url: "https://www.pinterest.com/pin/26599454039856110/" },
];

/** Jaʿfarī Fajr Qunūt step — add a dedicated image; placeholder uses qiyam pin until you replace manually */
const JAFARI_ONLY = [
  {
    base: "qunut",
    url: "https://www.pinterest.com/pin/26599454039856102/",
    note: "Replace qunut file manually with hands-raised Qunūt image if needed",
  },
];

function fetchUrl(url) {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        {
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          },
        },
        (res) => {
          let data = "";
          res.on("data", (chunk) => (data += chunk));
          res.on("end", () => resolve(data));
        }
      )
      .on("error", reject);
  });
}

function extractImageUrl(html) {
  const ogMatch = html.match(
    /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/
  );
  if (ogMatch) return ogMatch[1];
  const pinimgMatch = html.match(/https:\/\/i\.pinimg\.com\/[^"'\s)]+/);
  return pinimgMatch ? pinimgMatch[0] : null;
}

function downloadFile(url, filepath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(filepath);
    https
      .get(
        url,
        { headers: { "User-Agent": "Mozilla/5.0" } },
        (res) => {
          if (res.statusCode === 302 || res.statusCode === 301) {
            const loc = res.headers.location;
            if (loc)
              downloadFile(loc, filepath).then(resolve).catch(reject);
            else reject(new Error("Redirect without location"));
            return;
          }
          res.pipe(file);
          file.on("finish", () => {
            file.close();
            resolve();
          });
        }
      )
      .on("error", (err) => {
        fs.unlink(filepath, () => {});
        reject(err);
      });
  });
}

async function main() {
  if (!fs.existsSync(OUT_DIR)) {
    fs.mkdirSync(OUT_DIR, { recursive: true });
  }

  console.log(
    `Downloading namaz step images → ${path.relative(ROOT, OUT_DIR)}/*.${IMAGE_EXT}\n`
  );

  const list =
    FIQH === "jafari"
      ? [...SHARED_DOWNLOADS, ...JAFARI_ONLY]
      : SHARED_DOWNLOADS;

  for (const item of list) {
    const name = `${item.base}.${IMAGE_EXT}`;
    const filepath = path.join(OUT_DIR, name);
    try {
      const html = await fetchUrl(item.url);
      const imgUrl = extractImageUrl(html);
      if (imgUrl) {
        await downloadFile(imgUrl, filepath);
        console.log(`  Saved: ${name}`);
        if (item.note) console.log(`  Note: ${item.note}`);
      } else {
        console.log(`  Could not extract image URL for ${name}`);
        console.log(`  Manual: ${item.url}`);
      }
    } catch (err) {
      console.log(`  Error ${name}: ${err.message}`);
    }
  }

  console.log(
    "\nDone. If downloads failed, see scripts/download-namaz-images.md for manual steps."
  );
}

main();
