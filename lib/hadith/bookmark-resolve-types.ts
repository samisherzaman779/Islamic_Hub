export type ResolvedHadithPayload = {
  reference: string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  collection: string;
  hadithNumber?: number;
  sect: "sunni" | "jafri";
  grade: string;
  chapter?: string;
  narrator?: string;
  topic?: string;
  keywords?: string[];
};

export type ResolveBookmarkItem =
  | { id: string; hadith: ResolvedHadithPayload }
  | { id: string; error: string };
