/**
 * Tareekh al-Khulafa — text cleaning and light structuring helpers.
 * Used by parse-khulafa and preprocess; keep logic deterministic (no network).
 */

const STOPWORDS_EN = new Set(
  "the a an and or for of in on to is are was were be been being with from by as at it its this that these those".split(
    " "
  )
);

/** Normalize line endings, remove stray control chars, trim Urdu/Arabic space quirks. */
export function cleanUrduText(text: string): string {
  if (!text) return "";
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\u00AD\u200B\u200C\u200D\uFEFF]/g, "")
    .replace(/[ \t\u00A0]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Heuristic: split a long file into "sections" by headings like
 * (۱), (1), "باب", "باب" lines, or ALL CAPS Latin headers.
 * Returns blocks with optional title and body.
 */
export function splitIntoSections(raw: string): { title: string; body: string }[] {
  const cleaned = cleanUrduText(raw);
  if (!cleaned) return [];
  const lines = cleaned.split("\n");
  const out: { title: string; body: string }[] = [];
  let currentTitle = "Introduction";
  const bodyLines: string[] = [];
  const flush = () => {
    const body = bodyLines.join("\n").trim();
    if (body.length > 0 || out.length === 0) {
      out.push({ title: currentTitle, body: body || cleaned.slice(0, 4000) });
    }
    bodyLines.length = 0;
  };

  for (const line of lines) {
    const t = line.trim();
    if (!t) {
      if (bodyLines.length) bodyLines.push("");
      continue;
    }
    const isHeading =
      /^\(?[\u0660-\u06690-9٫،.]+\)?\s*[.)]?\s*[\S]/.test(t) && t.length < 200;
    if (isHeading && bodyLines.length > 2) {
      flush();
      currentTitle = t.replace(/^\(?[\d\u0660-\u0669٫.]+/u, "").trim() || t;
      continue;
    }
    if (/^باب\s+/u.test(t) && t.length < 160) {
      if (bodyLines.length > 1) {
        flush();
        currentTitle = t;
        continue;
      }
    }
    bodyLines.push(line);
  }
  currentTitle = out.length ? currentTitle : "Introduction";
  flush();
  if (out.length === 0) {
    return [{ title: "Full text", body: cleaned }];
  }
  return out;
}

const YEAR_PATTERNS: RegExp[] = [
  /(\b\d{1,4}\s*(?:BCE?|AD|CE|H\.?|AH|Hijr[a.]?)\b)/gi,
  /(\b(?:Hijrah|Hijri)\s+\d{1,4}\b)/gi,
  /(\b\d{1,4}\s*ھ(?:جری)?\b)/gi,
];

/**
 * Best-effort timeline lines: looks for 4-digit years or CE/AH / hijri words.
 */
export function extractTimeline(text: string, max = 20): { year: string; event: string }[] {
  const lines = cleanUrduText(text)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const out: { year: string; event: string }[] = [];
  for (const line of lines) {
    for (const re of YEAR_PATTERNS) {
      re.lastIndex = 0;
      const m = re.exec(line);
      if (m) {
        out.push({ year: m[1]!.trim(), event: line.slice(0, 500) });
        if (out.length >= max) return out;
        break;
      }
    }
  }
  return out;
}

function wordTokens(s: string): string[] {
  return s
    .toLowerCase()
    .split(/[^a-z0-9\u0600-\u06FF]+/i)
    .filter((w) => w.length > 2);
}

/**
 * Merged keywords from text + title (English-oriented + Latinized roots).
 * Add explicit list from caller for Urdu.
 */
export function generateKeywords(
  text: string,
  extra: string[] = [],
  cap = 24
): string[] {
  const set = new Set<string>();
  for (const w of wordTokens(cleanUrduText(`${text} ${extra.join(" ")}`))) {
    if (STOPWORDS_EN.has(w)) continue;
    set.add(w);
  }
  for (const e of extra) {
    const t = e.trim();
    if (t) set.add(t.toLowerCase());
  }
  return [...set].slice(0, cap);
}

/** ~4 characters per token (rough) */
export const APPROX_CHARS_PER_TOKEN = 4;

export function targetCharRange(
  minTokens: number,
  maxTokens: number
): { min: number; max: number } {
  return { min: minTokens * APPROX_CHARS_PER_TOKEN, max: maxTokens * APPROX_CHARS_PER_TOKEN };
}

/**
 * Split long body into 300–500 token (approx) parts for RAG.
 */
export function splitBodyForRag(
  text: string,
  minT = 300,
  maxT = 500
): string[] {
  const { min, max } = targetCharRange(minT, maxT);
  const t = cleanUrduText(text);
  if (t.length <= max) {
    if (t.length < min) return t.length < 8 ? [] : [t];
    return [t];
  }
  const parts: string[] = [];
  const paras = t.split(/\n\n+/);
  let buf = "";
  for (const p of paras) {
    if (!p.trim()) continue;
    if ((buf + "\n\n" + p).length > max && buf.length >= min) {
      parts.push(buf.trim());
      buf = p;
    } else {
      buf = buf ? `${buf}\n\n${p}` : p;
    }
    if (buf.length > max) {
      for (let i = 0; i < buf.length; i += max) {
        parts.push(buf.slice(i, i + max).trim());
      }
      buf = "";
    }
  }
  if (buf.trim().length) parts.push(buf.trim());
  return parts.length ? parts : [t.slice(0, max)];
}
