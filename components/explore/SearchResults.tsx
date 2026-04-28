"use client";

import { AyahCard } from "@/components/cards/AyahCard";
import { HadithCard } from "@/components/cards/HadithCard";
import { highlightTermsFromSearchQuery } from "@/lib/filters/highlight-terms";
import { EmptyState } from "@/components/cards/EmptyState";
import { SearchResultSkeleton } from "./SearchResultSkeleton";
import { motion } from "framer-motion";

export interface SearchResult {
  type: "quran" | "hadith";
  ref: string;
  arabic: string;
  urduTranslation: string;
  englishTranslation?: string;
  surah?: number;
  collection?: string;
  collectionId?: string;
  sect?: "sunni" | "jafri";
  grade?: string;
  chapter?: string;
  narrator?: string;
  topic?: string;
  keywords?: string[];
}

interface SearchResultsProps {
  results: SearchResult[];
  loading: boolean;
  searched: boolean;
  query: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function SearchResults({
  results,
  loading,
  searched,
  query,
  emptyTitle,
  emptyDescription,
}: SearchResultsProps) {
  if (loading) {
    return (
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <SearchResultSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (searched && query.length < 2) {
    return (
      <EmptyState
        title={emptyTitle ?? "Enter a search term"}
        description={
          emptyDescription ??
          "Type at least 2 characters to search across Quran and Hadith."
        }
      />
    );
  }

  const hadithHighlightTerms = highlightTermsFromSearchQuery(query);

  if (searched && results.length === 0) {
    return (
      <EmptyState
        title="No results found"
        description={`No matches for "${query}". Try different keywords.`}
      />
    );
  }

  return (
    <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
      {results.map((r, i) => (
        <motion.div
          key={`${r.type}-${i}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: i * 0.05 }}
        >
          {r.type === "quran" ? (
            <AyahCard
              ayahNumber={r.ref}
              arabic={r.arabic}
              urduTranslation={r.urduTranslation}
              englishTranslation={r.englishTranslation}
              surah={r.surah}
            />
          ) : (
            <HadithCard
              reference={r.ref}
              arabic={r.arabic}
              urduTranslation={r.urduTranslation}
              englishTranslation={r.englishTranslation}
              collection={r.collection}
              collectionId={r.collectionId}
              sect={r.sect}
              grade={r.grade}
              chapter={r.chapter}
              narrator={r.narrator}
              topic={r.topic}
              keywords={r.keywords}
              highlightTerms={hadithHighlightTerms}
            />
          )}
        </motion.div>
      ))}
    </div>
  );
}
