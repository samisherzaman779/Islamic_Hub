"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FilterInput } from "@/components/filters/FilterInput";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ExternalLink, Link2, List } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { CrossReferencePanel } from "./CrossReferencePanel";
import { ResearchNotes } from "./ResearchNotes";
import { cn } from "@/lib/utils";

interface SahabiSummary {
  id: string;
  name: string;
  arabic?: string;
  role?: string;
  type: "sahabi" | "ahl_al_bayt";
  href?: string;
}

type SahabaSidebarSection = "ahl" | "sahaba";

function sahabaListItemClass(selected: boolean, section: SahabaSidebarSection) {
  const base =
    "w-full text-left rounded-lg px-3 py-2 text-sm transition-all duration-200 flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 min-w-0 border";
  if (section === "ahl") {
    return cn(
      base,
      selected
        ? "border-emerald-500/55 bg-emerald-500/15 font-medium text-emerald-950 shadow-sm ring-1 ring-emerald-500/30 dark:text-emerald-50"
        : "border-transparent hover:bg-emerald-500/10 hover:border-emerald-500/25 dark:hover:bg-emerald-950/40"
    );
  }
  return cn(
    base,
    selected
      ? "border-sky-500/55 bg-sky-500/15 font-medium text-sky-950 shadow-sm ring-1 ring-sky-500/30 dark:text-sky-50"
      : "border-transparent hover:bg-sky-500/10 hover:border-sky-500/25 dark:hover:bg-sky-950/40"
  );
}

function SahabaListButton({
  s,
  selected,
  section,
  onSelect,
}: {
  s: SahabiSummary;
  selected: boolean;
  section: SahabaSidebarSection;
  onSelect: () => void;
}) {
  const accentSelected =
    selected &&
    (section === "ahl"
      ? "text-emerald-900 dark:text-emerald-100"
      : "text-sky-950 dark:text-sky-100");
  return (
    <button
      type="button"
      aria-current={selected ? true : undefined}
      onClick={onSelect}
      className={sahabaListItemClass(selected, section)}
    >
      <span className={cn("font-arabic truncate w-full sm:w-auto", accentSelected)}>
        {s.arabic ?? s.name}
      </span>
      <span
        className={cn(
          "truncate w-full sm:w-auto",
          selected ? accentSelected : "text-muted-foreground"
        )}
      >
        {s.name}
      </span>
    </button>
  );
}

/**
 * Graph data often sets type "ahl_al_bayt" for many figures; only nodes that map to our
 * `/ahl-al-bayt/...` pages belong in the Ahl al-Bayt sidebar group. Everyone else (including
 * mis-tagged nodes) appears under Sahaba Karam.
 */
function isAhlAlBaytExplorerEntry(s: SahabiSummary): boolean {
  const href = s.href ?? "";
  return href.startsWith("/ahl-al-bayt/");
}

function partitionBySection(list: SahabiSummary[]) {
  const ahlAlBayt = list.filter(isAhlAlBaytExplorerEntry);
  const sahabaKaram = list.filter((s) => !isAhlAlBaytExplorerEntry(s));
  const byName = (a: SahabiSummary, b: SahabiSummary) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  ahlAlBayt.sort(byName);
  sahabaKaram.sort(byName);
  return { ahlAlBayt, sahabaKaram };
}

/** Minimal visual split: emerald tint (Ahl al-Bayt) vs sky tint (Sahaba Karam). */
const SAHABA_SECTION_AHL = cn(
  "rounded-lg border border-emerald-500/45 bg-emerald-500/[0.06] p-1.5 shadow-sm",
  "dark:border-emerald-500/35 dark:bg-emerald-950/30"
);
const SAHABA_TITLE_AHL =
  "mb-1.5 rounded-md bg-emerald-500/25 px-2 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-emerald-950 ring-1 ring-emerald-600/20 dark:bg-emerald-500/20 dark:text-emerald-50 dark:ring-emerald-400/25";

const SAHABA_SECTION_COMPANIONS = cn(
  "rounded-lg border border-sky-500/45 bg-sky-500/[0.06] p-1.5 shadow-sm",
  "dark:border-sky-500/35 dark:bg-sky-950/30"
);
const SAHABA_TITLE_COMPANIONS =
  "mb-1.5 rounded-md bg-sky-500/25 px-2 py-1.5 text-center text-[10px] font-bold uppercase tracking-wider text-sky-950 ring-1 ring-sky-600/20 dark:bg-sky-500/20 dark:text-sky-50 dark:ring-sky-400/25";

export function SahabaExplorer() {
  const [sahaba, setSahaba] = useState<SahabiSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterQuery, setFilterQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sahabaSheetOpen, setSahabaSheetOpen] = useState(false);
  const [researchToolsOpen, setResearchToolsOpen] = useState(false);

  useEffect(() => {
    fetch("/api/graph?full=1")
      .then((res) => res.json())
      .then((data) => {
        const nodes = data.nodes ?? [];
        const sahabaNodes = nodes.filter(
          (n: { type: string }) => n.type === "sahabi" || n.type === "ahl_al_bayt"
        );
        setSahaba(
          sahabaNodes.map((n: { id: string; name: string; arabic?: string; type: string; href?: string }) => ({
            id: n.id,
            name: n.name,
            arabic: n.arabic,
            role: n.type === "ahl_al_bayt" ? "Ahl al-Bayt" : "Sahabi",
            type: n.type as "sahabi" | "ahl_al_bayt",
            href: n.href,
          }))
        );
      })
      .catch(() => setSahaba([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = filterQuery.trim()
    ? sahaba.filter(
        (s) =>
          s.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
          (s.arabic ?? "").includes(filterQuery)
      )
    : sahaba;

  const { ahlAlBayt, sahabaKaram: sahabaOnly } = partitionBySection(filtered);

  const sahabaListContent = (
    <div className="max-h-[70vh] space-y-3 overflow-y-auto p-2">
      {loading ? (
        Array.from({ length: 15 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))
      ) : (
        <>
          {ahlAlBayt.length > 0 && (
            <div className={cn("space-y-0.5", SAHABA_SECTION_AHL)}>
              <p className={SAHABA_TITLE_AHL}>Ahl al-Bayt</p>
              <div className="space-y-0.5">
                {ahlAlBayt.map((s) => (
                  <SahabaListButton
                    key={s.id}
                    s={s}
                    section="ahl"
                    selected={selectedId === s.id}
                    onSelect={() => {
                      setSelectedId(s.id);
                      setSahabaSheetOpen(false);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
          {sahabaOnly.length > 0 && (
            <div className={cn("space-y-0.5", SAHABA_SECTION_COMPANIONS)}>
              <p className={SAHABA_TITLE_COMPANIONS}>Sahaba Karam</p>
              <div className="space-y-0.5">
                {sahabaOnly.map((s) => (
                  <SahabaListButton
                    key={s.id}
                    s={s}
                    section="sahaba"
                    selected={selectedId === s.id}
                    onSelect={() => {
                      setSelectedId(s.id);
                      setSahabaSheetOpen(false);
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  const showSahabaConnections = selectedId !== null;

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col overflow-hidden px-2 pb-2 pt-1 sm:p-4 sm:pt-2">
      {/* Mobile: Sahaba selector sheet */}
      <div className="shrink-0 pb-2 lg:hidden">
        <Sheet open={sahabaSheetOpen} onOpenChange={setSahabaSheetOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-11 min-h-[44px] w-full gap-2 rounded-lg text-sm font-medium touch-manipulation"
            >
              <List className="h-4 w-4 shrink-0" aria-hidden />
              <span className="truncate">
                {selectedId ? sahaba.find((s) => s.id === selectedId)?.name ?? "Select Companion" : "Select Companion"}
              </span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[340px] p-0">
            <SheetTitle className="sr-only">Select Companion</SheetTitle>
            <div className="p-3 border-b">
              <FilterInput
                placeholder="Search companions..."
                value={filterQuery}
                onChange={setFilterQuery}
                className="h-8 text-sm"
              />
            </div>
            {sahabaListContent}
          </SheetContent>
        </Sheet>
      </div>

      <div className="flex min-h-0 max-lg:pb-24 flex-1 flex-col gap-3 overflow-y-auto overscroll-y-contain [-webkit-overflow-scrolling:touch] touch-pan-y sm:gap-4 lg:flex-row lg:items-stretch lg:gap-4 lg:overflow-hidden lg:pb-0">
      {/* Left - Sahaba & Ahl al-Bayt list (desktop) */}
      <aside className="hidden min-h-0 w-56 min-w-0 shrink-0 flex-col overflow-hidden rounded-lg border bg-muted/20 dark:border-white/10 lg:flex xl:w-64">
        <div className="shrink-0 border-b p-3">
          <FilterInput
            placeholder="Search companions..."
            value={filterQuery}
            onChange={setFilterQuery}
            className="h-8 text-sm"
          />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain [-webkit-overflow-scrolling:touch]">
          <div className="space-y-3 p-2">
            {loading ? (
              Array.from({ length: 15 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))
            ) : (
              <>
                {ahlAlBayt.length > 0 && (
                  <div className={cn("space-y-0.5", SAHABA_SECTION_AHL)}>
                    <p className={SAHABA_TITLE_AHL}>Ahl al-Bayt</p>
                    <div className="space-y-0.5">
                      {ahlAlBayt.map((s) => (
                        <SahabaListButton
                          key={s.id}
                          s={s}
                          section="ahl"
                          selected={selectedId === s.id}
                          onSelect={() => setSelectedId(s.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {sahabaOnly.length > 0 && (
                  <div className={cn("space-y-0.5", SAHABA_SECTION_COMPANIONS)}>
                    <p className={SAHABA_TITLE_COMPANIONS}>Sahaba Karam</p>
                    <div className="space-y-0.5">
                      {sahabaOnly.map((s) => (
                        <SahabaListButton
                          key={s.id}
                          s={s}
                          section="sahaba"
                          selected={selectedId === s.id}
                          onSelect={() => setSelectedId(s.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-none flex-col overflow-x-hidden px-1 sm:px-0 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-y-contain">
        {selectedId ? (
          <Card className="mx-2 my-3 border-primary/20 dark:border-primary/30 sm:mx-4 sm:my-4">
            <CardContent className="p-4 sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <h2 className="min-w-0 text-balance text-lg font-semibold break-words sm:text-xl">
                  {sahaba.find((s) => s.id === selectedId)?.name}
                </h2>
                {(() => {
                  const selected = sahaba.find((s) => s.id === selectedId);
                  const href = selected?.href ?? `/entity/${encodeURIComponent(selectedId)}`;
                  return (
                    <Button variant="outline" size="sm" className="w-full shrink-0 sm:w-auto" asChild>
                      <Link href={href} className="justify-center gap-1 sm:justify-start">
                        Full biography <ExternalLink className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  );
                })()}
              </div>
              <p className="text-sm text-muted-foreground">
                View full biography, battles, narrations, and family.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center justify-center px-4 py-10 text-center text-muted-foreground">
            <Users className="mb-4 h-12 w-12 shrink-0 opacity-50" />
            <p>Select a companion from the list to explore.</p>
          </div>
        )}
      </main>

      <aside
        className={cn(
          "hidden min-h-0 shrink-0 flex-col gap-3 overflow-y-auto overscroll-y-contain self-stretch border-l bg-transparent py-0 pl-3 lg:flex",
          showSahabaConnections ? "w-80 xl:w-80" : "w-64 xl:w-72"
        )}
      >
        <CrossReferencePanel type="sahabi" nodeId={selectedId ?? undefined} />
        <ResearchNotes type="sahabi" sahabiId={selectedId ?? undefined} />
      </aside>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
        <Button
          type="button"
          size="lg"
          className="pointer-events-auto h-12 max-w-[min(100%,20rem)] gap-2 rounded-full px-6 shadow-lg"
          onClick={() => setResearchToolsOpen(true)}
        >
          <Link2 className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">Connections & notes</span>
        </Button>
      </div>
      <Sheet open={researchToolsOpen} onOpenChange={setResearchToolsOpen}>
        <SheetContent
          side="bottom"
          className="flex h-[85dvh] max-h-[85dvh] flex-col gap-0 overflow-hidden rounded-t-2xl p-0 lg:hidden"
        >
          <SheetTitle className="sr-only">Connections and research notes</SheetTitle>
          <div className="border-b border-border/60 px-4 py-3 text-center text-sm font-semibold text-muted-foreground">
            Links & notes for this companion
          </div>
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-3 [-webkit-overflow-scrolling:touch] sm:px-4">
            <CrossReferencePanel type="sahabi" nodeId={selectedId ?? undefined} />
            <ResearchNotes type="sahabi" sahabiId={selectedId ?? undefined} />
          </div>
        </SheetContent>
      </Sheet>
      </div>
    </div>
  );
}
