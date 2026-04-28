"use client";

import { useMemo, useState, useCallback } from "react";
import { SahabiCard } from "./SahabiCard";
import { FilterInput } from "@/components/filters/FilterInput";
import type { Sahabi } from "@/types/sahaba";
import { cn } from "@/lib/utils";

type CategoryFilter =
  | "all"
  | "khulafa"
  | "ashra-mubashra"
  | "narrator"
  | "muhajir"
  | "ansar"
  | "other";

const CATEGORY_CHIPS: { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "khulafa", label: "Khulafa Rashideen" },
  { id: "ashra-mubashra", label: "Ashra Mubashra" },
  { id: "narrator", label: "Narrators" },
  { id: "muhajir", label: "Muhajirin" },
  { id: "ansar", label: "Ansar" },
  { id: "other", label: "Other" },
];

function matchesCategory(s: Sahabi, cat: CategoryFilter): boolean {
  if (cat === "all") return true;
  if (cat === "other") return s.category === "other" || !s.category;
  return s.category === cat;
}

function matchesSearch(s: Sahabi, q: string): boolean {
  const t = q.trim();
  if (!t) return true;
  const lower = t.toLowerCase();
  const blob = [
    s.name,
    s.arabic,
    s.role,
    s.kunya ?? "",
    ...s.known_for,
    s.tribe ?? "",
    s.biography?.slice(0, 400) ?? "",
  ]
    .join(" ")
    .toLowerCase();
  if (blob.includes(lower)) return true;
  if (s.arabic.includes(t)) return true;
  const words = lower.split(/\s+/).filter((w) => w.length > 1);
  if (words.length === 0) return true;
  return words.every((w) => blob.includes(w));
}

interface SahabaDirectoryProps {
  sahaba: Sahabi[];
}

export function SahabaDirectory({ sahaba }: SahabaDirectoryProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const filtered = useMemo(() => {
    return sahaba.filter((s) => matchesCategory(s, category)).filter((s) => matchesSearch(s, search));
  }, [sahaba, category, search]);

  const showGroupedSections = category === "all" && !search.trim();

  const grouped = useMemo(() => {
    const f = filtered;
    return {
      khulafa: f.filter((s) => s.category === "khulafa"),
      ashraMubashra: f.filter((s) => s.category === "ashra-mubashra"),
      narrators: f.filter((s) => s.category === "narrator"),
      muhajirin: f.filter((s) => s.category === "muhajir"),
      ansar: f.filter((s) => s.category === "ansar"),
      other: f.filter((s) => s.category === "other" || !s.category),
    };
  }, [filtered]);

  const { khulafa, ashraMubashra, narrators, muhajirin, ansar, other } = grouped;

  const onChip = useCallback((id: CategoryFilter) => {
    setCategory(id);
  }, []);

  const gridClassKhulafa = "grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4";
  const gridClassDefault = "grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <>
      <div className="mb-6 sm:mb-8 space-y-4">
        <FilterInput
          placeholder="Search by name, Arabic, role, or keyword…"
          value={search}
          onChange={setSearch}
          className="w-full max-w-xl"
        />
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filter by category"
        >
          {CATEGORY_CHIPS.map(({ id, label }) => {
            const active = category === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChip(id)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors",
                  active
                    ? "border-primary bg-primary/15 text-primary shadow-sm"
                    : "border-border/80 bg-muted/30 text-muted-foreground hover:border-primary/50 hover:bg-muted/50 hover:text-foreground"
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {(search.trim() || category !== "all") && (
          <p className="text-sm text-muted-foreground">
            {filtered.length === 0
              ? "No companions match your filters."
              : `Showing ${filtered.length} companion${filtered.length === 1 ? "" : "s"}`}
          </p>
        )}
      </div>

      {showGroupedSections ? (
        <>
          {khulafa.length > 0 && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                Khulafa Rashideen (Rightly Guided Caliphs)
              </h2>
              <div className={gridClassKhulafa}>
                {khulafa.map((s) => (
                  <SahabiCard key={s.id} sahabi={s} />
                ))}
              </div>
            </section>
          )}

          {ashraMubashra.length > 0 && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                Ashra Mubashra (Ten Promised Paradise)
              </h2>
              <div className={gridClassDefault}>
                {ashraMubashra.map((s) => (
                  <SahabiCard key={s.id} sahabi={s} />
                ))}
              </div>
            </section>
          )}

          {narrators.length > 0 && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                Major Hadith Narrators
              </h2>
              <div className={gridClassDefault}>
                {narrators.map((s) => (
                  <SahabiCard key={s.id} sahabi={s} />
                ))}
              </div>
            </section>
          )}

          {(muhajirin.length > 0 || ansar.length > 0) && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                Muhajirin & Ansar
              </h2>
              <div className={gridClassDefault}>
                {[...muhajirin, ...ansar].map((s) => (
                  <SahabiCard key={s.id} sahabi={s} />
                ))}
              </div>
            </section>
          )}

          {other.length > 0 && (
            <section>
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                Other Prominent Companions
              </h2>
              <div className={gridClassDefault}>
                {other.map((s) => (
                  <SahabiCard key={s.id} sahabi={s} />
                ))}
              </div>
            </section>
          )}
        </>
      ) : (
        <section>
          <h2 className="sr-only">Filtered results</h2>
          {filtered.length > 0 ? (
            <div className={gridClassDefault}>
              {filtered.map((s) => (
                <SahabiCard key={s.id} sahabi={s} />
              ))}
            </div>
          ) : (
            <p className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-4 py-10 text-center text-sm text-muted-foreground">
              Try a different search term or choose &quot;All&quot; categories.
            </p>
          )}
        </section>
      )}
    </>
  );
}
