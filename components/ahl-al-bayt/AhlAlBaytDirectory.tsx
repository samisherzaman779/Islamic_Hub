"use client";

import { useMemo, useState, useCallback } from "react";
import { PersonCard } from "./PersonCard";
import { FilterInput } from "@/components/filters/FilterInput";
import { Separator } from "@/components/ui/separator";
import type { AhlAlBaytPerson } from "@/types/ahl-al-bayt";
import { cn } from "@/lib/utils";
import { PROPHET_MUHAMMAD_EN } from "@/lib/islamic/salawat";

type CategoryFilter = "all" | AhlAlBaytPerson["category"];

const CATEGORY_CHIPS: { id: CategoryFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "prophet", label: "Prophet" },
  { id: "fatimah", label: "Sayyida Fatimah" },
  { id: "imam", label: "The 12 Imams" },
  { id: "prominent", label: "Prominent members" },
];

function matchesCategory(p: AhlAlBaytPerson, cat: CategoryFilter): boolean {
  if (cat === "all") return true;
  return p.category === cat;
}

function matchesSearch(p: AhlAlBaytPerson, q: string): boolean {
  const t = q.trim();
  if (!t) return true;
  const lower = t.toLowerCase();
  const blob = [
    p.name,
    p.arabic,
    p.title ?? "",
    p.kunya ?? "",
    p.shortDescription,
    p.biography?.slice(0, 500) ?? "",
    ...(p.teachings ?? []),
    p.spouse ?? "",
    p.parents?.father ?? "",
    p.parents?.mother ?? "",
    ...(p.children ?? []),
  ]
    .join(" ")
    .toLowerCase();
  if (blob.includes(lower)) return true;
  if (p.arabic.includes(t)) return true;
  if (p.imamNumber != null && String(p.imamNumber).includes(t)) return true;
  const words = lower.split(/\s+/).filter((w) => w.length > 1);
  if (words.length === 0) return true;
  return words.every((w) => blob.includes(w));
}

interface AhlAlBaytDirectoryProps {
  people: AhlAlBaytPerson[];
}

export function AhlAlBaytDirectory({ people }: AhlAlBaytDirectoryProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<CategoryFilter>("all");

  const filtered = useMemo(() => {
    return people
      .filter((p) => matchesCategory(p, category))
      .filter((p) => matchesSearch(p, search));
  }, [people, category, search]);

  const showGroupedSections = category === "all" && !search.trim();

  const grouped = useMemo(() => {
    const f = filtered;
    const imams = f
      .filter((p) => p.category === "imam")
      .sort((a, b) => (a.imamNumber ?? 0) - (b.imamNumber ?? 0));
    return {
      prophet: f.filter((p) => p.category === "prophet"),
      fatimah: f.filter((p) => p.category === "fatimah"),
      imams,
      prominent: f.filter((p) => p.category === "prominent"),
    };
  }, [filtered]);

  const { prophet, fatimah, imams, prominent } = grouped;

  const onChip = useCallback((id: CategoryFilter) => {
    setCategory(id);
  }, []);

  const gridProphet = "grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  const gridDefault = "grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";
  const gridImams = "grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

  return (
    <>
      <div className="mb-6 sm:mb-8 space-y-4">
        <FilterInput
          placeholder="Search by name, Arabic, title, or keyword…"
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
              ? "No profiles match your filters."
              : `Showing ${filtered.length} profile${filtered.length === 1 ? "" : "s"}`}
          </p>
        )}
      </div>

      {showGroupedSections ? (
        <>
          {prophet.length > 0 && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                {PROPHET_MUHAMMAD_EN}
              </h2>
              <div className={gridProphet}>
                {prophet.map((p) => (
                  <PersonCard key={p.id} person={p} />
                ))}
              </div>
            </section>
          )}

          {fatimah.length > 0 && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                Sayyida Fatimah al-Zahra
              </h2>
              <div className={gridDefault}>
                {fatimah.map((p) => (
                  <PersonCard key={p.id} person={p} />
                ))}
              </div>
            </section>
          )}

          {imams.length > 0 && (
            <section className="mb-8 sm:mb-12">
              <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                The 12 Successors (Imams)
              </h2>
              <div className={gridImams}>
                {imams.map((p) => (
                  <PersonCard key={p.id} person={p} />
                ))}
              </div>
            </section>
          )}

          {prominent.length > 0 && (
            <>
              <Separator className="my-8" />
              <section>
                <h2 className="mb-4 sm:mb-6 text-lg sm:text-xl font-semibold">
                  Other Prominent Members
                </h2>
                <div className={gridDefault}>
                  {prominent.map((p) => (
                    <PersonCard key={p.id} person={p} />
                  ))}
                </div>
              </section>
            </>
          )}
        </>
      ) : (
        <section>
          <h2 className="sr-only">Filtered results</h2>
          {filtered.length > 0 ? (
            <div
              className={
                category === "imam"
                  ? gridImams
                  : gridDefault
              }
            >
              {filtered
                .slice()
                .sort((a, b) => {
                  if (a.category === "imam" && b.category === "imam") {
                    return (a.imamNumber ?? 0) - (b.imamNumber ?? 0);
                  }
                  return 0;
                })
                .map((p) => (
                  <PersonCard key={p.id} person={p} />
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
