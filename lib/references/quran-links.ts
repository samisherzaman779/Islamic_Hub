/**
 * Deep links to the main Quran reader (surah page).
 * Use with Next.js <Link scroll={false}> so the page can scroll to the ayah in-column.
 */

export function quranSurahDeepHref(surah: number, ayah: number): string {
  const s = Math.min(114, Math.max(1, Math.floor(surah)));
  const a = Math.max(1, Math.floor(ayah));
  return `/quran/surah/${s}?ayah=${a}`;
}

/**
 * Graph data and older links often use `/quran/surah/N` without `?ayah=`, so the reader opens at the top.
 * Appends `ayah=1` when missing so the surah page scrolls/highlights the first verse by default.
 * Leaves URLs that already include `ayah=` unchanged.
 */
export function ensureQuranReaderDeepLink(href: string): string {
  if (!href.startsWith("/quran/surah/")) return href;
  const hashIdx = href.indexOf("#");
  const base = hashIdx >= 0 ? href.slice(0, hashIdx) : href;
  const hash = hashIdx >= 0 ? href.slice(hashIdx) : "";
  if (/[?&]ayah=/.test(base)) return href;
  const joiner = base.includes("?") ? "&" : "?";
  return `${base}${joiner}ayah=1${hash}`;
}
