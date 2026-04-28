/**
 * Post-filter for hadith search: at least one "anchor" term must appear
 * in English / Urdu / Arabic (used for Ahl al-Bayt figure pages, etc.).
 */

import type { RawHadithKeywordHit } from "./raw-hadith-keyword";

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const AR_CHAR_RE =
  /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/;

/**
 * True if `term` matches within English/Urdu (Latin) or Arabic-script fields.
 * Latin tokens use whole-word matching when short; phrases use substring.
 */
export function hadithTextMatchesTerm(
  english: string,
  urdu: string,
  arabic: string,
  term: string
): boolean {
  const t = term.trim();
  if (t.length < 2) return false;

  if (AR_CHAR_RE.test(t)) {
    return arabic.includes(t) || urdu.includes(t);
  }

  const en = english.toLowerCase();
  const ur = urdu.toLowerCase();
  const arL = arabic.toLowerCase();
  const tl = t.toLowerCase();

  if (tl.includes(" ")) {
    return en.includes(tl) || ur.includes(tl) || arL.includes(tl);
  }

  if (/[a-z]/i.test(t) && tl.length <= 6) {
    const re = new RegExp(
      `(?:^|[^a-z0-9])${escapeRegExp(tl)}(?:$|[^a-z0-9])`,
      "i"
    );
    return re.test(en) || re.test(ur);
  }

  return (
    en.includes(tl) ||
    ur.includes(tl) ||
    arL.includes(tl) ||
    new RegExp(
      `(?:^|[^a-z0-9])${escapeRegExp(tl)}(?:$|[^a-z0-9])`,
      "i"
    ).test(en)
  );
}

export function hadithMatchesRelevanceAnchors(
  h: {
    arabic: string;
    urdu_translation: string;
    english_translation?: string;
  },
  anchors: string[]
): boolean {
  if (anchors.length === 0) return true;
  const en = h.english_translation ?? "";
  const ur = h.urdu_translation ?? "";
  const ar = h.arabic ?? "";
  return anchors.some((a) => hadithTextMatchesTerm(en, ur, ar, a));
}

export function filterHadithByRelevanceAnchors<T extends { type: string; arabic: string; urdu_translation: string; english_translation?: string }>(
  results: T[],
  anchors: string[] | undefined
): T[] {
  if (!anchors?.length) return results;
  return results.filter((r) => {
    if (r.type !== "hadith") return true;
    return hadithMatchesRelevanceAnchors(
      {
        arabic: r.arabic,
        urdu_translation: r.urdu_translation,
        english_translation: r.english_translation,
      },
      anchors
    );
  });
}

export function filterRawHadithHitsByAnchors(
  hits: RawHadithKeywordHit[],
  anchors: string[] | undefined
): RawHadithKeywordHit[] {
  if (!anchors?.length) return hits;
  return hits.filter((h) =>
    hadithMatchesRelevanceAnchors(
      {
        arabic: h.arabic,
        urdu_translation: h.urdu_translation,
        english_translation: h.english_translation,
      },
      anchors
    )
  );
}
