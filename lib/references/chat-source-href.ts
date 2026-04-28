/**
 * Resolves chat citation / source chips to in-app paths for Next.js <Link>.
 */

import { quranSurahDeepHref } from "./quran-links";
import { hadithCollectionDeepHref, extractHadithNumberFromReference } from "./hadith-links";

/**
 * From strings like "9:18", "Quran 9:18", "Surah 2 · 255", "2:255".
 * Uses the first surah:ayah pair that looks like a valid verse reference.
 */
export function parseQuranSurahAyahFromRef(ref: string): { surah: number; ayah: number } | null {
  const t = ref.replace(/·/g, " ").replace(/[٫٬،]/g, ":").replace(/\s+/g, " ").trim();
  for (const m of t.matchAll(/(\d{1,3})\s*:\s*(\d{1,4})/g)) {
    const surah = parseInt(m[1]!, 10);
    const ayah = parseInt(m[2]!, 10);
    if (surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= 300) {
      return { surah, ayah };
    }
  }
  return null;
}

function hrefForIbadatRef(ref: string): string {
  const r = ref.toLowerCase();
  if (/\/(ibadat\/[a-z0-9-]+)/i.test(ref)) {
    const p = ref.match(/(\/ibadat\/[a-z0-9-]+)/i);
    if (p) return p[1]!.startsWith("/") ? p[1]! : `/${p[1]}`;
  }
  if (/namaz|نماز|salah|salat|prayer|wudu|وضو|صلاة|صلاۃ|qiyam|ruku|sujud|sujood|rakat|rakʿa/i.test(r)) {
    return "/ibadat/namaz";
  }
  if (/dua|دعا|supplicat|adhkar/i.test(r)) {
    return "/ibadat/duas";
  }
  if (/kalma|kalimah|کلم|شهاد|شہاد|creed/i.test(r)) {
    return "/ibadat/kalmas";
  }
  if (/ayat|آی|aya\b|relevant quran/i.test(r)) {
    return "/ibadat/ayats";
  }
  if (/zakat|زک|zka|sadaq|صم|صیام|sawm|roza|حج|hajj|haj|عمر|umra/i.test(r)) {
    return "/ibadat";
  }
  return "/ibadat";
}

function hrefForKnowledgeRef(ref: string): string | null {
  const slash = ref.match(/(\/[a-z0-9][a-z0-9/\-_]*)/i);
  if (slash?.[1]?.startsWith("/") && !slash[1].includes("..") && slash[1].length < 200) {
    return slash[1].replace(/\/+$/, "");
  }
  return null;
}

export function hrefForChatRef(
  type: "quran" | "hadith" | "ibadat" | "knowledge" | "history",
  ref: string
): string | null {
  const r = (ref || "").trim();
  if (!r) return null;

  if (type === "quran") {
    const p = parseQuranSurahAyahFromRef(r);
    return p ? quranSurahDeepHref(p.surah, p.ayah) : null;
  }

  if (type === "hadith") {
    const num = extractHadithNumberFromReference(r);
    if (num == null) return "/hadith";
    const collectionPart = r.replace(/\s+\d+:\d+\s*$/i, "").trim();
    if (collectionPart) {
      return hadithCollectionDeepHref(collectionPart, r, num);
    }
    return hadithCollectionDeepHref(undefined, r, num);
  }

  if (type === "ibadat") {
    return hrefForIbadatRef(r);
  }

  if (type === "knowledge") {
    return hrefForKnowledgeRef(r) ?? (r.includes("ibadat") || r.includes("Namaz") || r.includes("نماز") ? hrefForIbadatRef(r) : null);
  }

  if (type === "history") {
    const readM = r.match(/\/history\/read\/([^)\s"']+)/i);
    if (readM?.[1]) {
      try {
        return `/history/read/${decodeURIComponent(readM[1]!)}`;
      } catch {
        return `/history/read/${readM[1]}`;
      }
    }
    const m = r.match(/\b([a-z0-9][a-z0-9-]{1,64})\s*\(/i);
    if (m?.[1]) return `/history/${m[1]!.toLowerCase()}`;
    const path = r.match(/(\/history\/[a-z0-9-]+)/i);
    if (path?.[1]) return path[1].toLowerCase();
    return "/history";
  }

  return null;
}
