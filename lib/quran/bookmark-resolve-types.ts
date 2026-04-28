import type { SurahInfo } from "@/lib/data/surah-names";

export type ResolvedQuranAyahPayload = {
  surah: number;
  ayahNumber: number;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  surahInfo: SurahInfo | undefined;
};

export type ResolveQuranBookmarkItem =
  | { id: string; ayah: ResolvedQuranAyahPayload }
  | { id: string; error: string };
