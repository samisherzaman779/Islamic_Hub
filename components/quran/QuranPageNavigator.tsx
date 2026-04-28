"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight, BookOpen, Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";
import { honorProphetMuhammadFull } from "@/lib/islamic/salawat";

interface QuranPageNavigatorProps {
  page: number;
  totalPages?: number;
  onPageChange: (page: number) => void;
  onJumpToPara?: (juz: number) => void;
  onJumpToSurah?: (surah: number) => void;
  surahs?: Array<{ number: number; arabic: string; transliteration: string }>;
  juzStartPages?: number[];
  className?: string;
}

const TOTAL_PAGES = 604;

export function QuranPageNavigator({
  page,
  totalPages = TOTAL_PAGES,
  onPageChange,
  onJumpToPara,
  onJumpToSurah,
  surahs = [],
  juzStartPages = [],
  className = "",
}: QuranPageNavigatorProps) {
  const goPrev = useCallback(() => {
    if (page > 1) onPageChange(page - 1);
  }, [page, onPageChange]);

  const goNext = useCallback(() => {
    if (page < totalPages) onPageChange(page + 1);
  }, [page, totalPages, onPageChange]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goPrev, goNext]);

  const [selectedSurah, setSelectedSurah] = useState<string>("__none__");
  const hasJuzData = juzStartPages.length === 30;

  const handlePageInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = parseInt(e.target.value, 10);
    if (!isNaN(v) && v >= 1 && v <= totalPages) onPageChange(v);
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-xl border bg-card p-3 sm:gap-6 sm:p-6",
        "shadow-sm transition-theme dark:border-white/10",
        className
      )}
    >
      {/* Prev / Page / Next */}
      <div className="flex items-center justify-center gap-3 sm:gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={goPrev}
          disabled={page <= 1}
          aria-label="Previous page"
          className="h-11 w-11 sm:h-12 sm:w-12"
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-2">
          <Input
            type="number"
            min={1}
            max={totalPages}
            value={page}
            onChange={handlePageInputChange}
            className="h-11 w-20 text-center text-base font-semibold sm:w-24 sm:h-12"
          />
          <span className="text-muted-foreground text-sm sm:text-base">
            / {totalPages}
          </span>
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={goNext}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="h-11 w-11 sm:h-12 sm:w-12"
        >
          <ChevronRight className="h-5 w-5" />
        </Button>
      </div>

      {/* Jump to Para (30 Paras) */}
      {hasJuzData && (
        <div className="space-y-3">
          <p className="text-center text-sm font-medium text-muted-foreground">
            Jump to Para
          </p>
          <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
              const startPage = juzStartPages[j - 1] ?? 1;
              const endPage = juzStartPages[j] ?? 605;
              const isActive = page >= startPage && page < endPage;

              return (
                <Button
                  key={j}
                  variant={isActive ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "h-8 w-8 p-0 font-medium sm:h-9 sm:w-9",
                    isActive && "ring-2 ring-primary/30"
                  )}
                  onClick={() => onPageChange(startPage)}
                >
                  {j}
                </Button>
              );
            })}
          </div>
        </div>
      )}

      {/* Jump to Surah */}
      {onJumpToSurah && surahs.length > 0 && (
        <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-center">
          <BookOpen className="h-4 w-4 text-muted-foreground hidden sm:block" />
          <Select
            value={selectedSurah}
            onValueChange={(v) => {
              if (v === "__none__") return;
              const num = parseInt(v, 10);
              if (!isNaN(num)) {
                onJumpToSurah(num);
                setSelectedSurah("__none__");
              }
            }}
          >
            <SelectTrigger className="w-full sm:w-[220px]">
              <SelectValue placeholder="Jump to Surah" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__" className="text-muted-foreground">
                Jump to Surah
              </SelectItem>
              {surahs.map((s) => (
                <SelectItem key={s.number} value={String(s.number)}>
                  {s.number}. {honorProphetMuhammadFull(s.transliteration)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Keyboard hint */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <Keyboard className="h-3.5 w-3.5" />
        <span>← → arrow keys to navigate</span>
      </div>
    </div>
  );
}
