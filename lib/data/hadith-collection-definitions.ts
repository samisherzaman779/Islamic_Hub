/**
 * Canonical hadith collection names for Sunni vs Jafari corpora.
 * Populate data/raw/hadith-sunni/*.json and data/raw/hadith-jafri/*.json (see preprocess/run.ts).
 * Use only verified exports (e.g. Sunnah.com, Thaqalayn.net, Al-Islam.org) — do not invent text.
 */

export const SUNNI_COLLECTION_CANONICAL = [
  "Sahih Bukhari",
  "Sahih Muslim",
  "Sunan Abu Dawood",
  "Jami at-Tirmidhi",
  "Sunan an-Nasa'i",
  "Sunan Ibn Majah",
  "Muwatta Imam Malik",
  "Musnad Ahmad ibn Hanbal",
  "Sunan ad-Darimi",
] as const;

export const JAFRI_COLLECTION_CANONICAL = [
  "Al-Kafi",
  "Man La Yahduruhu al-Faqih",
  "Tahdhib al-Ahkam",
  "Al-Istibsar",
  "Al-Amālī (al-Mufīd)",
  "Al-Amālī (al-Ṣaduq)",
  "Al-Khiṣāl",
  "Al-Tawḥīd",
  "Maʿānī al-Akhbār",
  "Thawāb al-Aʿmāl wa ʿIqāb al-Aʿmāl",
  "ʿUyūn akhbār al-Riḍā",
  "Nahj al-Balāgha",
  "Bihar al-Anwar",
  "Wasa'il al-Shia",
] as const;

/** Expected JSON filenames under data/raw/hadith-sunni/ (optional; any *.json is loaded). */
export const SUNNI_RAW_FILES = [
  "bukhari.json",
  "muslim.json",
  "abu-dawood.json",
  "tirmidhi.json",
  "nasai.json",
  "ibn-majah.json",
  "muwatta.json",
  "musnad-ahmad.json",
  "darimi.json",
] as const;

/** Expected JSON filenames under data/raw/hadith-jafri/ */
export const JAFRI_RAW_FILES = [
  "al-kafi.json",
  "al-faqih.json",
  "tahdhib.json",
  "istibsar.json",
  "al-amali-mufid.json",
  "al-amali-saduq.json",
  "al-khisal.json",
  "al-tawhid.json",
  "maani-al-akhbar.json",
  "thawab-al-amal.json",
  "uyoon-al-rida.json",
  "nahj-al-balagha.json",
  "bihar.json",
  "wasail.json",
] as const;

export type SunniCollectionId = (typeof SUNNI_COLLECTION_CANONICAL)[number];
export type JafriCollectionId = (typeof JAFRI_COLLECTION_CANONICAL)[number];
