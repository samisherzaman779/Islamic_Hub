import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const dir = path.join(root, "data", "ibadat");
fs.copyFileSync(path.join(dir, "namaz.json"), path.join(dir, "namaz-hanafi.json"));
console.log("Copied namaz.json -> namaz-hanafi.json");
