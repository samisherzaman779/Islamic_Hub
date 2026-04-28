"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

const SUGGESTED = [
  "What does Quran say about patience?",
  "Hadith about intentions",
  "Explain Surah Fatiha",
  "نماز کا طریقہ",
  "زکوٰۃ کے احکام",
  "صبر کی فضیلت",
] as const;

interface SuggestedQueriesProps {
  onSelect?: (query: string) => void;
}

export function SuggestedQueries({ onSelect }: SuggestedQueriesProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {SUGGESTED.map((q) =>
        onSelect ? (
          <Button
            key={q}
            variant="outline"
            size="sm"
            onClick={() => onSelect(q)}
            className="transition-all hover:shadow-glow-sm max-w-full text-left h-auto py-2 whitespace-normal"
          >
            {q}
          </Button>
        ) : (
          <Button key={q} variant="outline" size="sm" asChild>
            <Link href={`/chat?q=${encodeURIComponent(q)}`}>{q}</Link>
          </Button>
        )
      )}
    </div>
  );
}
