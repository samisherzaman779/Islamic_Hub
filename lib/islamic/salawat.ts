/**
 * Honorific for Prophet Muhammad ﷺ (U+FDFA — ARABIC LIGATURE SALLALLAHOU ALAYHE WASALLAM).
 */

export const SALAWAT = "\uFDFA";

/** English: "Muhammad ﷺ" */
export const MUHAMMAD_EN = `Muhammad ${SALAWAT}`;

/** English: "Prophet Muhammad ﷺ" */
export const PROPHET_MUHAMMAD_EN = `Prophet Muhammad ${SALAWAT}`;

/** Arabic script + ﷺ */
export const MUHAMMAD_AR = `محمد ${SALAWAT}`;

/**
 * English / mixed UI copy: add ﷺ for the Prophet where appropriate.
 * Skips: "Muhammad al-…", "Abu Muhammad", "Imam Muhammad…", "Muhammad, son of…", "descendant Muhammad", etc.
 */
export function honorProphetMuhammadInEnglish(text: string): string {
  if (!text) return text;

  let t = text;

  t = t.replace(/\bProphet Muḥammad\b(?!\s*[\uFDFA])/g, `Prophet Muḥammad ${SALAWAT}`);
  t = t.replace(/\bProphet Muhammad\b(?!\s*[\uFDFA])/g, `Prophet Muhammad ${SALAWAT}`);

  t = t.replace(/\b(bint|bin) Muḥammad\b(?!\s*[\uFDFA])/gi, (m) => `${m} ${SALAWAT}`);
  t = t.replace(/\b(bint|bin) Muhammad\b(?!\s*[\uFDFA])/gi, (m) => `${m} ${SALAWAT}`);

  t = replaceBareEnglishMuhammad(t, "Muḥammad");
  t = replaceBareEnglishMuhammad(t, "Muhammad");

  return t;
}

/** Only for English / transliteration — not Arabic script. */
function replaceBareEnglishMuhammad(text: string, name: "Muhammad" | "Muḥammad"): string {
  const re = new RegExp(
    `\\b(?<!Abu )(?<!Imam )${name}\\b(?![\\s]*[\\uFDFA])(?!\\s+ibn)(?!\\s+al-)(?!\\s+al\\b)`,
    "gi"
  );
  return text.replace(re, (match, offset) => {
    const after = text.slice(offset + match.length);
    const before = text.slice(0, offset);
    if (/^\s*,\s*(?:son|daughter)\s+of\b/i.test(after)) return match;
    if (/^\s+(?:son|daughter)\s+of\b/i.test(after)) return match;
    if (/\b(?:descendant|predecessor|successor|kinsman|kinswoman|foretold|nephew|uncle|brother|cousin|niece)\s*$/i.test(before)) {
      return match;
    }
    return `${match} ${SALAWAT}`;
  });
}

/**
 * After "محمد" we may see another name: "بن" lineages, "ال" + imam kunyas, etc. Do not add ﷺ for those.
 * Do add when clearly the Prophet: "محمد" + "بن عبد" (patronym), or "النبي محمد", etc. — handled by English pass; here we avoid imam-style "محمد الباقر".
 */
function shouldSkipSalawatAfterMuhammadArabic(before: string, after: string): boolean {
  if (/^\s*[\uFDFA]/.test(after)) return true;
  const a = after.replace(/^[\s\u200c,،\u061B:؛\[\(—–-]+/u, "");
  if (a.startsWith("ال")) {
    const j = a.slice(2).replace(/[\u064B-\u065F\u0670\u0640]/g, "");
    // المهدي: data often uses "مهدي" (ي) vs "مهدی" (ی) — both must skip; same for other مَهْد* spellings
    if (j.startsWith("مهد") || /^م[َ]?ه[َْ]?د[یٌٍىي]/.test(j)) {
      return true;
    }
    if (
      /^(باقر|صادق|جواد|نقی|نقى|کاظم|هادی|هادى|تقی|تقى|رضا|رِض[ىیٍ]?|عسکری|عسکرى|مَهْد[ِیٍ]?(?:[ىی])?|مَهْد[ىی]|حسن|حَسَن|حسنٍ|حس[ىی]ن|سَبْ?ط?|نَفْ?س?|زَک[ىی]ّ?|أم[یى]ن|کاظ[ىی]م?)/u.test(
        j
      )
    ) {
      return true;
    }
  }
  if (/(بن|ابن|بنت)\s*$/u.test(before.trimEnd())) return true;
  if (/^[\s\u200c,،\u061B:؛\[\(—–-]*بن/u.test(after)) {
    const afterBin = after.replace(/^[\s\u200c,،\u061B:؛\[\(—–-]*بن[\s\u200c,،\u061B:؛\[\(—–-]+/u, "");
    if (/^ع(َبْ?د|بد)/.test(afterBin) || afterBin.trimStart().startsWith("عبد")) {
      return false;
    }
    return true;
  }
  return false;
}

/**
 * Arabic / Urdu: append ﷺ only to contexts that refer to the Prophet, not to other Muhammads (e.g. Imams, بن chains).
 */
export function honorProphetMuhammadInArabicScript(text: string): string {
  if (!text || !text.includes("محمد")) return text;
  return text.replace(/محمد/g, (m, offset) => {
    const after = text.slice(offset + m.length);
    if (/^\s*[\uFDFA]/.test(after)) return m;
    const before = text.slice(0, offset);
    if (shouldSkipSalawatAfterMuhammadArabic(before, after)) return m;
    return `محمد ${SALAWAT}`;
  });
}

/**
 * Apply English + Arabic/Urdu honorifics (for mixed UI copy).
 * Order: English patterns first, then Arabic script (محمد).
 */
export function honorProphetMuhammadFull(text: string): string {
  if (!text) return text;
  return honorProphetMuhammadInArabicScript(honorProphetMuhammadInEnglish(text));
}

/**
 * Display name for a knowledge-graph node (entity panel, tooltips, graph search).
 */
export function formatGraphNodeDisplayName(node: {
  id: string;
  type: string;
  name: string;
}): string {
  if (!node.name) return node.name;
  if (node.name.includes(SALAWAT)) return node.name;
  if (node.id === "prophet-muhammad") {
    return `${node.name} ${SALAWAT}`;
  }
  return honorProphetMuhammadFull(node.name);
}
