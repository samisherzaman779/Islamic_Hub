"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Link2, ScrollText } from "lucide-react";
import Link from "next/link";
import {
  formatHadithReferenceLabel,
  formatHadithSectLabel,
  hadithCollectionDeepHref,
} from "@/lib/references/hadith-links";
import { ensureQuranReaderDeepLink, quranSurahDeepHref } from "@/lib/references/quran-links";

interface CrossReferencePanelProps {
  type: "ayah" | "hadith" | "sahabi" | "topic";
  surah?: number;
  ayah?: number | null;
  surahName?: string;
  topic?: string;
  nodeId?: string;
  hadithRef?: string | null;
  hadithCollection?: string | null;
}

type HadithRefItem = {
  reference: string;
  collection: string;
  hadith_number?: number;
  book?: number;
  /** Indexed corpus: Sunni vs Jafari collections. */
  sect?: "sunni" | "jafri";
};

type ConnectionsPayload = {
  hadith?: HadithRefItem[];
  graphConnections?: Array<{
    type: string;
    name: string;
    arabic?: string;
    relation: string;
    href?: string;
  }>;
  quran?: Array<{ surah: number; ayah: number; reference: string }>;
};

/** Avoid repeat heavy API calls when revisiting same topic (navigation / Strict Mode). */
const TOPIC_CLIENT_TTL_MS = 5 * 60 * 1000;
const topicConnectionsClientCache = new Map<string, { at: number; data: ConnectionsPayload }>();

const NODE_CLIENT_TTL_MS = 5 * 60 * 1000;
const nodeConnectionsClientCache = new Map<string, { at: number; data: ConnectionsPayload }>();

const GRAPH_TYPE_LABELS: Record<string, string> = {
  sahabi: "Companions",
  ahl_al_bayt: "Ahl al-Bayt",
  prophet: "Prophet ﷺ & messengers",
  hadith: "Narrators & hadith",
  scholar: "Scholars",
  battle: "Battles",
  location: "Places",
  topic: "Topics",
  miracle: "Miracles",
  quran: "Quran",
};

function hadithSectBadgeClass(sect?: string): string {
  return sect === "jafri"
    ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200"
    : "bg-amber-500/15 text-amber-900 dark:text-amber-100";
}

export function CrossReferencePanel({
  type,
  surah,
  ayah,
  surahName,
  topic,
  nodeId,
  hadithRef,
  hadithCollection,
}: CrossReferencePanelProps) {
  const panelTitle =
    type === "topic" ? "Quran and Hadith" : type === "sahabi" ? "Related sources" : "Connections";

  const [data, setData] = useState<ConnectionsPayload | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (type === "ayah" && surah != null && ayah != null) {
      setLoading(true);
      fetch(`/api/research/connections?surah=${surah}&ayah=${ayah}`)
        .then((r) => r.json())
        .then(setData)
        .finally(() => setLoading(false));
    } else if (type === "hadith" && hadithRef) {
      setLoading(true);
      const params = new URLSearchParams({ hadith: hadithRef.trim() });
      if (hadithCollection?.trim()) params.set("collection", hadithCollection.trim());
      fetch(`/api/research/connections?${params}`)
        .then((r) => r.json())
        .then(setData)
        .finally(() => setLoading(false));
    } else if (type === "topic" && topic) {
      const tKey = topic.trim();
      const hit = topicConnectionsClientCache.get(tKey);
      if (hit && Date.now() - hit.at < TOPIC_CLIENT_TTL_MS) {
        setData(hit.data);
        setLoading(false);
        return;
      }
      setLoading(true);
      fetch(`/api/research/connections?topic=${encodeURIComponent(tKey)}`)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .then((d: ConnectionsPayload) => {
          topicConnectionsClientCache.set(tKey, { at: Date.now(), data: d });
          setData(d);
        })
        .catch(() => setData({ hadith: [], quran: [] }))
        .finally(() => setLoading(false));
    } else if (nodeId) {
      const nKey = nodeId.trim();
      const hit = nodeConnectionsClientCache.get(nKey);
      if (hit && Date.now() - hit.at < NODE_CLIENT_TTL_MS) {
        setData(hit.data);
        setLoading(false);
        return;
      }
      setLoading(true);
      fetch(`/api/research/connections?node=${encodeURIComponent(nKey)}`)
        .then((r) => {
          if (!r.ok) throw new Error(String(r.status));
          return r.json();
        })
        .then((d: ConnectionsPayload & { connections?: ConnectionsPayload["graphConnections"] }) => {
          const payload: ConnectionsPayload = {
            graphConnections: d.connections?.map((c) => ({
              type: c.type,
              name: c.name,
              arabic: c.arabic,
              relation: c.relation,
              href: c.href,
            })),
            quran: d.quran,
            hadith: d.hadith,
          };
          nodeConnectionsClientCache.set(nKey, { at: Date.now(), data: payload });
          setData(payload);
        })
        .catch(() =>
          setData({
            graphConnections: [],
            hadith: [],
            quran: [],
          })
        )
        .finally(() => setLoading(false));
    } else {
      setData(null);
    }
  }, [type, surah, ayah, topic, nodeId, hadithRef, hadithCollection]);

  if (loading) {
    return (
      <Card className="border-primary/20 dark:border-primary/30 overflow-hidden shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Link2 className="h-4 w-4 text-primary shrink-0" />
            <h3 className="font-semibold text-sm">{panelTitle}</h3>
          </div>
          <Skeleton className="h-16 w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return (
      <Card className="border-primary/20 dark:border-primary/30">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Link2 className="h-4 w-4 text-primary shrink-0" />
            <h3 className="font-semibold text-sm">{panelTitle}</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Select an ayah, hadith, or topic to see related content.
          </p>
        </CardContent>
      </Card>
    );
  }

  const connections = data.graphConnections ?? [];
  const hadithList = data.hadith ?? [];
  const quranList = data.quran ?? [];

  const hasContent = connections.length > 0 || hadithList.length > 0 || quranList.length > 0;

  if (!hasContent) {
    return (
      <Card className="border-primary/20 dark:border-primary/30">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-3">
            <Link2 className="h-4 w-4 text-primary shrink-0" />
            <h3 className="font-semibold text-sm">{panelTitle}</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            No related content found.
          </p>
        </CardContent>
      </Card>
    );
  }

  const byType = connections.reduce<Record<string, typeof connections>>((acc, c) => {
    if (!acc[c.type]) acc[c.type] = [];
    acc[c.type].push(c);
    return acc;
  }, {});

  const quranItems = quranList.slice(0, 8);
  const hadithItems = hadithList.slice(0, 8);
  /** Side-by-side on md+ whenever both lists exist — less vertical scroll. */
  const splitQuranHadith = quranItems.length > 0 && hadithItems.length > 0;

  const quranChipClass =
    "inline-flex items-center rounded-md border border-border/60 bg-muted/30 px-2 py-0.5 text-xs font-medium tabular-nums text-foreground shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary hover:bg-primary/15 hover:text-primary hover:shadow-md hover:ring-1 hover:ring-primary/30 active:translate-y-0 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:hover:bg-primary/20";
  /** Stacked layout: badge never overlaps long book names (narrow sidebars / 2-col splits). */
  const hadithCompactClass =
    "block w-full min-w-0 rounded-md border border-border/50 bg-muted/20 px-2.5 py-2 text-left text-[11px] leading-snug text-foreground shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary hover:bg-primary/10 hover:text-primary hover:shadow-md hover:ring-1 hover:ring-primary/25 active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:text-xs dark:hover:bg-primary/15";
  const graphCompactClass =
    "inline-flex min-w-0 max-w-full rounded-md border border-border/60 bg-muted/25 px-2 py-1 text-xs text-foreground shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:border-primary hover:bg-primary/12 hover:text-primary hover:shadow-md hover:ring-1 hover:ring-primary/25 active:scale-[0.98] dark:hover:bg-primary/18 break-words [overflow-wrap:anywhere]";

  return (
    <Card className="border-primary/20 dark:border-primary/30 flex flex-col min-h-0 overflow-hidden shadow-sm">
      <div className="shrink-0 border-b px-3 py-2 flex items-center gap-2 bg-muted/20">
        <Link2 className="h-3.5 w-3.5 text-primary shrink-0" />
        <h3 className="font-semibold text-xs sm:text-sm">{panelTitle}</h3>
      </div>
      <div className="flex-1 min-h-0 max-h-[min(75vh,min(32rem,100dvh))] overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable]">
        <CardContent className="p-2 sm:p-3 space-y-3 min-w-0">
          {(quranItems.length > 0 || hadithItems.length > 0) && (
            <div
              className={
                splitQuranHadith
                  ? "grid gap-3 grid-cols-1 xl:grid-cols-2 xl:items-start"
                  : "space-y-3"
              }
            >
              {quranItems.length > 0 && (
                <div className="min-w-0 rounded-lg border border-border/40 bg-muted/10 p-2 sm:p-2.5">
                  <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <BookOpen className="h-3 w-3 shrink-0 text-primary" aria-hidden />
                    {type === "sahabi" ? "Quran (semantic)" : "Quran"}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {quranItems.map((q: { surah?: number; ayah?: number; reference?: string }, i: number) => (
                      <Link
                        key={i}
                        href={quranSurahDeepHref(q.surah ?? 1, q.ayah ?? 1)}
                        scroll={false}
                        className={quranChipClass}
                      >
                        {q.reference ?? `${q.surah}:${q.ayah}`}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
              {hadithItems.length > 0 && (
                <div className="min-w-0 rounded-lg border border-border/40 bg-muted/10 p-2 sm:p-2.5">
                  <p className="mb-1.5 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    <ScrollText className="h-3 w-3 shrink-0 text-primary" aria-hidden />
                    {type === "sahabi" ? "Hadith (semantic)" : "Hadith"}
                  </p>
                  <ul className="grid grid-cols-1 gap-2 min-w-0">
                    {hadithItems.map((h: HadithRefItem, i: number) => {
                      const href = hadithCollectionDeepHref(h.collection, h.reference ?? "", h.hadith_number);
                      const label = formatHadithReferenceLabel(h.collection, h.reference ?? "");
                      const sectName = formatHadithSectLabel(h.sect);
                      return (
                        <li key={i} className="min-w-0">
                          <Link
                            href={href}
                            scroll={false}
                            className={hadithCompactClass}
                            title={`${label} (${sectName})`}
                          >
                            <span className="flex flex-col gap-1.5 items-stretch min-w-0">
                              <span
                                className={`self-start rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide leading-none ${hadithSectBadgeClass(h.sect)}`}
                              >
                                {sectName}
                              </span>
                              <span className="min-w-0 break-words [overflow-wrap:anywhere] leading-snug">
                                {label}
                              </span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          )}
          {Object.keys(byType).length > 0 &&
            (quranItems.length > 0 || hadithItems.length > 0) &&
            type === "sahabi" && (
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                People & lineage (graph)
              </p>
            )}
          {Object.entries(byType).map(([t, items]) => (
            <div key={t} className="rounded-lg border border-border/40 bg-muted/10 p-2 sm:p-2.5 min-w-0">
              <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                {GRAPH_TYPE_LABELS[t] ?? t.replace(/_/g, " ")}
              </p>
              <div className="flex flex-wrap gap-1.5 min-w-0">
                {items.slice(0, 8).map((c, i) => {
                  const rel = c.relation.replace(/_/g, " ");
                  const tip = `${rel} · ${c.name}`;
                  return c.href ? (
                    <Link
                      key={i}
                      href={ensureQuranReaderDeepLink(c.href)}
                      scroll={false}
                      className={`${graphCompactClass} flex-col items-stretch gap-0.5 w-full max-w-full sm:w-auto sm:max-w-[min(100%,18rem)]`}
                      title={tip}
                    >
                      <span className="min-w-0 break-words [overflow-wrap:anywhere]">{c.name}</span>
                      {c.arabic ? (
                        <span className="font-arabic min-w-0 break-words text-[10px] text-muted-foreground [overflow-wrap:anywhere]">
                          {c.arabic}
                        </span>
                      ) : null}
                    </Link>
                  ) : (
                    <span
                      key={i}
                      title={tip}
                      className="inline-flex min-w-0 w-full max-w-full sm:w-auto sm:max-w-[min(100%,18rem)] flex-col rounded-md bg-muted/40 px-2 py-1 text-xs text-muted-foreground"
                    >
                      <span className="break-words [overflow-wrap:anywhere]">{c.name}</span>
                      {c.arabic ? (
                        <span className="font-arabic break-words text-[10px] opacity-90 [overflow-wrap:anywhere]">
                          {c.arabic}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </div>
    </Card>
  );
}
