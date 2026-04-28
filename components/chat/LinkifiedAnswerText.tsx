"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import { quranSurahDeepHref } from "@/lib/references/quran-links";

type SpanMatch = { s: number; e: number; href: string; label: string };

let surahNameToNumber: Map<string, number> | null = null;

function normName(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[ʾʼ'ˈ`ː]/g, "")
    .replace(/[^a-z0-9]+/g, "");
}

function getSurahLookup(): Map<string, number> {
  if (surahNameToNumber) return surahNameToNumber;
  const m = new Map<string, number>();
  for (const { number, transliteration } of QURAN_SURAHS) {
    m.set(normName(transliteration), number);
    const noArticle = transliteration.replace(
      /^(Al|An|Ar|As|At|Ad|Az|Ash|Adh|A[Ss]h?)-/i,
      ""
    );
    m.set(normName(noArticle), number);
    for (const part of transliteration.split(/[-\s]+/)) {
      if (part.length < 2) continue;
      const k = normName(part);
      if (k) m.set(k, number);
    }
  }
  surahNameToNumber = m;
  return m;
}

function resolveSurahNumberFromPhrase(nameRaw: string): number | null {
  const map = getSurahLookup();
  const n = normName(nameRaw.trim());
  if (map.has(n)) return map.get(n)!;
  for (const part of nameRaw.split(/[-\s]+/)) {
    if (part.length < 2) continue;
    const k = normName(part);
    if (k && map.has(k)) return map.get(k)!;
  }
  return null;
}

const RE_SURAH_NAME_AYAH =
  /\bSurah\s+([\s\-'ʼʿA-Za-zĀ-ž]+?)\s+(?:Ayat|Ayah|verses?|verse)\s+(\d+)\b/gi;

const RE_INNER_PATH = /(\/[A-Za-z0-9][A-Za-z0-9/_-]*)/g;

/** e.g. 2:255, 9:18 — validated so times like 12:30 are rejected */
const RE_SURAH_AYAH_NUM = /\b(\d{1,3})[:：](\d{1,3})\b/g;

function validQuranRef(su: number, ay: number): boolean {
  if (su < 1 || su > 114) return false;
  if (ay < 1 || ay > 286) return false;
  return true;
}

function isWordCharPathPrefix(before: string): boolean {
  if (!before) return false;
  const c = before[before.length - 1] ?? "";
  return /[A-Za-z0-9_]/.test(c);
}

function collectSurahNameAyah(text: string): SpanMatch[] {
  const out: SpanMatch[] = [];
  const re = new RegExp(RE_SURAH_NAME_AYAH.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const name = m[1] ?? "";
    const ay = parseInt(m[2] ?? "0", 10);
    if (!Number.isFinite(ay) || ay < 1) continue;
    const su = resolveSurahNumberFromPhrase(name);
    if (su == null) continue;
    if (!validQuranRef(su, ay)) continue;
    out.push({
      s: m.index,
      e: m.index + m[0].length,
      href: quranSurahDeepHref(su, ay),
      label: m[0],
    });
  }
  return out;
}

function collectPaths(text: string): SpanMatch[] {
  const out: SpanMatch[] = [];
  const re = new RegExp(RE_INNER_PATH.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const start = m.index;
    if (isWordCharPathPrefix(text.slice(0, start))) continue;
    const href = m[1]!;
    if (href.length < 2) continue;
    if (href.startsWith("//")) continue;
    out.push({
      s: start,
      e: start + m[0].length,
      href,
      label: m[0],
    });
  }
  return out;
}

function collectNumericAyah(text: string): SpanMatch[] {
  const out: SpanMatch[] = [];
  const re = new RegExp(RE_SURAH_AYAH_NUM.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const su = parseInt(m[1] ?? "0", 10);
    const ay = parseInt(m[2] ?? "0", 10);
    if (!validQuranRef(su, ay)) continue;
    out.push({
      s: m.index,
      e: m.index + m[0].length,
      href: quranSurahDeepHref(su, ay),
      label: m[0],
    });
  }
  return out;
}

function mergeNonOverlapping(matches: SpanMatch[]): SpanMatch[] {
  const sorted = matches.sort(
    (a, b) => a.s - b.s || b.e - b.s - (a.e - a.s)
  );
  const chosen: SpanMatch[] = [];
  for (const m of sorted) {
    if (chosen.some((c) => m.s < c.e && m.e > c.s)) continue;
    chosen.push(m);
  }
  chosen.sort((a, b) => a.s - b.s);
  return chosen;
}

const linkClass =
  "text-primary underline decoration-primary/50 underline-offset-[3px] transition-colors hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-sm";

/**
 * Linkifies in-answer paths (/ibadat/...), "Surah … Ayah N", and surah:ayah numbers
 * the model often emits (e.g. 9:18, 2:255).
 */
export function LinkifiedAnswerText({ text }: { text: string }): ReactNode {
  if (!text) return null;
  const all = [
    ...collectSurahNameAyah(text),
    ...collectPaths(text),
    ...collectNumericAyah(text),
  ];
  const chosen = mergeNonOverlapping(all);
  if (chosen.length === 0) {
    return <span className="whitespace-pre-wrap break-words">{text}</span>;
  }

  const parts: ReactNode[] = [];
  let pos = 0;
  for (let i = 0; i < chosen.length; i++) {
    const m = chosen[i]!;
    if (m.s > pos) {
      parts.push(text.slice(pos, m.s));
    }
    const k = `l-${m.s}-${m.e}`;
    parts.push(
      <Link key={k} href={m.href} scroll={false} className={linkClass} prefetch={false}>
        {m.label}
      </Link>
    );
    pos = m.e;
  }
  if (pos < text.length) {
    parts.push(text.slice(pos));
  }
  return <span className="whitespace-pre-wrap break-words">{parts}</span>;
}
