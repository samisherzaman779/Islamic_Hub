"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Search, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface ResearchSearchProps {
  className?: string;
  /** @default Search topics, ayat, hadith… */
  placeholder?: string;
}

interface SearchResults {
  quran: Array<{ surah: number; ayah: number; reference: string; surahName: string }>;
  hadith: Array<{ reference: string; collection: string }>;
  sahaba: Array<{ id: string; name: string }>;
  topics: Array<{ id: string; name: string }>;
}

export function ResearchSearch({
  className,
  placeholder = "Search topics, ayat, hadith, sahaba…",
}: ResearchSearchProps) {
  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const doSearch = useCallback(async () => {
    if (!query.trim() || query.length < 2) return;
    setLoading(true);
    setShowResults(false);
    try {
      const res = await fetch(
        `/api/research?q=${encodeURIComponent(query)}&type=all`
      );
      const data = await res.json();
      setResults({
        quran: data.quran?.slice(0, 5) ?? [],
        hadith: data.hadith?.slice(0, 5) ?? [],
        sahaba: data.sahaba?.slice(0, 5) ?? [],
        topics: data.topics?.slice(0, 5) ?? [],
      });
      setShowResults(true);
    } catch {
      setResults(null);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const hasResults = results && (results.quran.length > 0 || results.hadith.length > 0 || results.sahaba.length > 0 || results.topics.length > 0);

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="flex gap-2">
        <Input
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && doSearch()}
          className="h-10 min-h-[44px] text-base sm:h-9 sm:min-h-0 sm:text-sm"
        />
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="h-10 min-w-[44px] shrink-0 sm:h-9"
          onClick={doSearch}
          disabled={loading || query.length < 2}
          aria-label="Search"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
        </Button>
      </div>

      {hasResults && showResults && (
        <div className="absolute top-full left-0 right-0 mt-1 rounded-lg border bg-popover p-3 shadow-lg z-50 max-h-80 overflow-y-auto">
          <SearchResultsDropdown results={results!} onClose={() => setShowResults(false)} />
        </div>
      )}
    </div>
  );
}

function SearchResultsDropdown({
  results,
  onClose,
}: {
  results: SearchResults;
  onClose: () => void;
}) {
  return (
    <div className="space-y-3 text-sm">
      {results.quran.length > 0 && (
        <div>
          <p className="font-medium text-muted-foreground mb-1">Quran</p>
          <div className="space-y-0.5">
            {results.quran.map((r) => (
              <Link
                key={`${r.surah}-${r.ayah}`}
                href={`/research?tab=quran&surah=${r.surah}&ayah=${r.ayah}`}
                onClick={onClose}
                className="block rounded px-2 py-1 hover:bg-muted"
              >
                {r.surahName} {r.ayah}
              </Link>
            ))}
          </div>
        </div>
      )}
      {results.hadith.length > 0 && (
        <div>
          <p className="font-medium text-muted-foreground mb-1">Hadith</p>
          <div className="space-y-0.5">
            {results.hadith.map((r, i) => (
              <Link
                key={i}
                href="/research?tab=hadith"
                onClick={onClose}
                className="block rounded px-2 py-1 hover:bg-muted truncate"
              >
                {r.reference} — {r.collection}
              </Link>
            ))}
          </div>
        </div>
      )}
      {results.sahaba.length > 0 && (
        <div>
          <p className="font-medium text-muted-foreground mb-1">Sahaba</p>
          <div className="space-y-0.5">
            {results.sahaba.map((r) => (
              <Link
                key={r.id}
                href={`/sahaba/${r.id}`}
                onClick={onClose}
                className="block rounded px-2 py-1 hover:bg-muted"
              >
                {r.name}
              </Link>
            ))}
          </div>
        </div>
      )}
      {results.topics.length > 0 && (
        <div>
          <p className="font-medium text-muted-foreground mb-1">Topics</p>
          <div className="space-y-0.5">
            {results.topics.map((r) => (
              <Link
                key={r.id}
                href={`/research?tab=topics&topic=${encodeURIComponent(r.name)}`}
                onClick={onClose}
                className="block rounded px-2 py-1 hover:bg-muted"
              >
                {r.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
