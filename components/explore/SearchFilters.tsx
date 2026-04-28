"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { QURAN_SURAHS } from "@/lib/data/surah-names";
import { cn } from "@/lib/utils";

export type FilterType = "all" | "quran" | "hadith";

interface Collection {
  id: string;
  name: string;
  count: number;
}

interface SearchFiltersProps {
  filterType: FilterType;
  onFilterTypeChange: (type: FilterType) => void;
  filterSurah: string;
  onFilterSurahChange: (surah: string) => void;
  filterCollection: string;
  onFilterCollectionChange: (collection: string) => void;
  collections: Collection[];
  className?: string;
}

export function SearchFilters({
  filterType,
  onFilterTypeChange,
  filterSurah,
  onFilterSurahChange,
  filterCollection,
  onFilterCollectionChange,
  collections,
  className,
}: SearchFiltersProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center",
        className
      )}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium text-muted-foreground">Type:</span>
        <div className="flex gap-2">
          {(["all", "quran", "hadith"] as const).map((t) => (
            <Button
              key={t}
              variant={filterType === t ? "default" : "outline"}
              size="sm"
              onClick={() => {
                onFilterTypeChange(t);
                if (t === "quran") onFilterCollectionChange("");
                if (t === "hadith") onFilterSurahChange("");
              }}
            >
              {t === "all" ? "All" : t === "quran" ? "Quran" : "Hadith"}
            </Button>
          ))}
        </div>
      </div>

      {(filterType === "all" || filterType === "quran") && (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            Surah:
          </span>
          <Select
              value={filterSurah || "__all__"}
              onValueChange={(v) => onFilterSurahChange(v === "__all__" ? "" : v)}
            >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Surahs" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Surahs</SelectItem>
              {QURAN_SURAHS.map((s) => (
                <SelectItem key={s.number} value={String(s.number)}>
                  {s.number}. {s.transliteration}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {(filterType === "all" || filterType === "hadith") && (
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">
            Collection:
          </span>
          <Select
              value={filterCollection || "__all__"}
              onValueChange={(v) =>
                onFilterCollectionChange(v === "__all__" ? "" : v)
              }
            >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Collections" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">All Collections</SelectItem>
              {collections.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
