"use client";

import { useCallback, useEffect, useState, useMemo } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Link2, BookOpen, BookMarked, Sparkles, Network, MapPin, Clock, ShieldCheck, Zap } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollableProfileTabsList } from "@/components/ui/ScrollableProfileTabsList";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { Timeline } from "@/components/timeline/Timeline";
import { prophetMilestonesToTimelineEvents } from "@/lib/timeline/sort-timeline-events";
import { buildScholarTimeline } from "@/lib/timeline/scholar-life-events";
import { resolveCanonicalGraphEntityId } from "@/lib/references/entity-slug-alias";
import { getGraphEntityRichOverview } from "@/lib/data/graph-entity-rich-content";
import { formatGraphNodeDisplayName } from "@/lib/islamic/salawat";
import { formatHadithSectLabel } from "@/lib/references/hadith-links";

interface EntityData {
  node: string;
  type: string;
  arabic?: string;
  href?: string;
  neighbors: Array<{ id: string; name: string; type: string; relation: string; href?: string }>;
}

interface TopicConnections {
  topic: string;
  quran?: Array<{ surah: number; ayah: number; reference?: string; arabic?: string; score?: number }>;
  hadith?: Array<{
    reference?: string;
    arabic?: string;
    score?: number;
    collection?: string;
    sect?: "sunni" | "jafri";
  }>;
}

interface ProphetEventItem {
  id?: string;
  title?: string;
  description?: string;
  type?: string;
  location?: string;
  quranRef?: { surah: number; ayah: number };
}

interface ProphetSources {
  quran?: boolean;
  hadith?: string | null;
  tafsir?: string[];
}

interface MiracleStructured {
  id: string;
  title: string;
  description: string;
  quran_reference: string | null;
  hadith_reference: string | null;
  related_entities: string[];
}

interface ProphetData {
  id: string;
  name: string;
  arabic: string;
  summary?: string;
  key_events?: (string | ProphetEventItem)[];
  miracles?: string[];
  miracles_structured?: MiracleStructured[];
  qawm?: string;
  locations?: string[];
  timeline?: {
    era?: string;
    approximate?: string;
    milestones?: Array<{ id?: string; year: string; label: string }>;
  };
  sources?: ProphetSources;
  ai_insights?: { summary?: string; key_insights?: string[]; relationship_explanations?: string[] };
  quran_mentions: Array<{ surah: number; ayah: number }>;
}

/** From GET /api/entity/profile — sahabi.json or islamic-scholars.json */
interface SahabiProfile {
  id: string;
  name: string;
  arabic: string;
  biography?: string;
  role?: string;
  category?: string;
  hadith_narrated?: number;
  known_for?: string[];
  battles?: string[];
  birth_year?: number;
  death_year?: number;
  tribe?: string;
  kunya?: string;
  relations?: Record<string, string | string[]>;
}

interface ScholarProfile {
  id: string;
  name: string;
  arabic: string;
  href?: string;
  summary?: string;
  biography?: string;
  notable_works?: string[];
  references?: string[];
  era?: string;
  birth_year?: number;
  death_year?: number;
  milestones?: Array<{ id?: string; year?: string; label: string }>;
}

type EntityProfileResponse =
  | { kind: "sahabi"; data: SahabiProfile }
  | { kind: "scholar"; data: ScholarProfile }
  | { kind: "none"; data: null };

function isStructuredEvent(e: string | ProphetEventItem): e is ProphetEventItem {
  return typeof e === "object" && e !== null;
}

function parseQuranFromNeighbors(
  neighbors: EntityData["neighbors"]
): Array<{ surah: number; ayah: number; reference: string }> {
  const out: Array<{ surah: number; ayah: number; reference: string }> = [];
  for (const n of neighbors) {
    if (n.type !== "quran") continue;
    const m = n.id.match(/^quran-(\d+)-(\d+)$/);
    if (m) {
      out.push({
        surah: parseInt(m[1], 10),
        ayah: parseInt(m[2], 10),
        reference: n.name || `Surah ${m[1]}:${m[2]}`,
      });
    }
  }
  return out;
}

export default function EntityPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const id = params?.id as string | undefined;
  const tabParam = searchParams?.get("tab");
  const [entity, setEntity] = useState<EntityData | null>(null);
  const [topicData, setTopicData] = useState<TopicConnections | null>(null);
  const [prophetData, setProphetData] = useState<ProphetData | null>(null);
  const [prophetFetched, setProphetFetched] = useState(false);
  const [entityProfile, setEntityProfile] = useState<EntityProfileResponse | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEntity = useCallback(async (entityId: string) => {
    setLoading(true);
    setError(null);
    const graphId = resolveCanonicalGraphEntityId(entityId);
    try {
      const res = await fetch(`/api/graph?node=${encodeURIComponent(graphId)}&detail=1`);
      if (!res.ok) {
        if (res.status === 404) throw new Error("Entity not found");
        throw new Error("Failed to load entity");
      }
      const data = await res.json();
      setEntity({
        node: data.node ?? graphId,
        type: data.type ?? "unknown",
        arabic: data.arabic,
        href: data.href,
        neighbors: data.neighbors ?? [],
      });
    } catch (e) {
      setError((e as Error).message);
      setEntity(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!id) return;
    fetchEntity(id);
  }, [id, fetchEntity]);

  useEffect(() => {
    if (!entity?.node) return;
    fetch(`/api/research/connections?topic=${encodeURIComponent(entity.node)}`)
      .then((r) => r.json())
      .then((d) => setTopicData(d))
      .catch(() => setTopicData(null));
  }, [entity?.node]);

  useEffect(() => {
    if (entity?.type === "prophet" && id) {
      const prophetId = resolveCanonicalGraphEntityId(id);
      fetch(`/api/prophet/${encodeURIComponent(prophetId)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then(setProphetData)
        .catch(() => setProphetData(null));
    } else {
      setProphetData(null);
    }
  }, [entity?.type, id]);

  /** Load sahabi / scholar JSON by id — do not gate on graph `type` (often "unknown" if cache/API mismatch). */
  useEffect(() => {
    if (!id) {
      setEntityProfile(null);
      return;
    }
    let cancelled = false;
    setProfileLoading(true);
    fetch(`/api/entity/profile?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((d: EntityProfileResponse) => {
        if (!cancelled) setEntityProfile(d);
      })
      .catch(() => {
        if (!cancelled) setEntityProfile({ kind: "none", data: null });
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const quranLinksMerged = useMemo(() => {
    const neighbors = entity?.neighbors ?? [];
    const fromGraph = parseQuranFromNeighbors(neighbors);
    const fromTopic = topicData?.quran ?? [];
    const map = new Map<string, { surah: number; ayah: number; reference: string }>();
    for (const q of [...fromGraph, ...fromTopic]) {
      const surah = q.surah;
      const ayah = q.ayah;
      const key = `${surah}-${ayah}`;
      const ref =
        "reference" in q && (q as { reference?: string }).reference
          ? (q as { reference: string }).reference
          : `Surah ${surah}:${ayah}`;
      if (!map.has(key)) map.set(key, { surah, ayah, reference: ref });
    }
    return Array.from(map.values());
  }, [entity?.neighbors, topicData?.quran]);

  const prophetTimelineEvents = useMemo(() => {
    const m = prophetData?.timeline?.milestones;
    if (!m?.length) return [];
    return prophetMilestonesToTimelineEvents(m);
  }, [prophetData?.timeline?.milestones]);

  const scholarTimelineEvents = useMemo(() => {
    if (entityProfile?.kind !== "scholar" || !entityProfile.data) return [];
    return buildScholarTimeline(entityProfile.data);
  }, [entityProfile]);

  const graphRichOverview = useMemo(() => {
    if (!id || !entity) return null;
    return getGraphEntityRichOverview(resolveCanonicalGraphEntityId(id), entity.node, entity.type);
  }, [id, entity]);

  const entityDisplayName = useMemo(() => {
    if (!entity || !id) return "";
    return formatGraphNodeDisplayName({
      id: resolveCanonicalGraphEntityId(id),
      type: entity.type,
      name: entity.node,
    });
  }, [entity, id]);

  const canonicalEntityId = id ? resolveCanonicalGraphEntityId(id) : "";

  if (!id) {
    return (
      <Container maxWidth="2xl" className="py-8">
        <p className="text-muted-foreground">Invalid entity ID.</p>
      </Container>
    );
  }

  if (loading) {
    return (
      <Container maxWidth="2xl" className="py-8">
        <Skeleton className="h-10 w-48 mb-6" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </Container>
    );
  }

  if (error || !entity) {
    return (
      <Container maxWidth="2xl" className="py-8">
        <Button variant="ghost" asChild>
          <Link href="/explore">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Explore
          </Link>
        </Button>
        <Card className="mt-6 p-8 text-center">
          <p className="text-muted-foreground">{error ?? "Entity not found"}</p>
          <Button variant="outline" className="mt-4" asChild>
            <Link href="/explore">Explore Knowledge Graph</Link>
          </Button>
        </Card>
      </Container>
    );
  }

  const byRelation = entity.neighbors.reduce<Record<string, typeof entity.neighbors>>((acc, n) => {
    const r = n.relation || "related";
    if (!acc[r]) acc[r] = [];
    acc[r].push(n);
    return acc;
  }, {});

  return (
    <Container maxWidth="2xl" className="min-w-0 py-4 sm:py-8 lg:py-10">
      <Link href="/explore" className="inline-block mb-4 sm:mb-6">
        <Button variant="ghost" size="sm" className="gap-2 -ml-2">
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Back to Explore</span>
          <span className="sm:hidden">Back</span>
        </Button>
      </Link>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-6 sm:mb-8"
      >
        <h1 className="text-2xl sm:text-3xl font-bold">{entityDisplayName}</h1>
        {entity.arabic && (
          <p dir="rtl" lang="ar" className="font-arabic text-lg text-muted-foreground mt-1">
            {canonicalEntityId === "prophet-muhammad" ? `${entity.arabic} ${"\uFDFA"}` : entity.arabic}
          </p>
        )}
        <p className="text-sm text-muted-foreground capitalize mt-2">
          {entity.type === "hadith"
            ? "Hadith narrator"
            : entity.type.replace(/_/g, " ")}
        </p>
        {(entityProfile?.kind === "scholar" && entityProfile.data.href
          ? entityProfile.data.href
          : entity.href) && (
          <Button variant="outline" size="sm" className="mt-3" asChild>
            <Link
              href={
                (entityProfile?.kind === "scholar" && entityProfile.data.href) ||
                entity.href ||
                "#"
              }
            >
              {entityProfile?.kind === "scholar"
                ? "Open related collection / resource →"
                : "View full biography & details →"}
            </Link>
          </Button>
        )}
      </motion.div>

      {/* Tabs */}
      <Tabs
        defaultValue={tabParam === "miracles" && entity.type === "prophet" ? "miracles" : "overview"}
        className="w-full max-w-full min-w-0"
      >
        <ScrollableProfileTabsList>
          <TabsList className="!mb-4 !flex h-auto w-full min-w-0 max-w-full flex-wrap items-center justify-center gap-1.5 !p-1.5 min-h-0 sm:min-h-9 sm:justify-start sm:gap-1 sm:!p-1">
            <TabsTrigger value="overview" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              Overview
            </TabsTrigger>
            {entity.type === "prophet" && (
              <TabsTrigger value="miracles" className="flex-shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
                <Zap className="h-3.5 w-3.5 mr-1.5 inline" />
                Miracles
              </TabsTrigger>
            )}
            <TabsTrigger value="relations" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              <Link2 className="h-3.5 w-3.5 mr-1.5 inline" />
              Relations
            </TabsTrigger>
            <TabsTrigger value="sources" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              <BookOpen className="h-3.5 w-3.5 mr-1.5 inline" />
              Quran & Hadith
            </TabsTrigger>
            <TabsTrigger value="ai" className="shrink-0 text-xs sm:text-sm px-2.5 sm:px-3">
              <Sparkles className="h-3.5 w-3.5 mr-1.5 inline" />
              AI Insights
            </TabsTrigger>
          </TabsList>
        </ScrollableProfileTabsList>

        <TabsContent value="overview" className="mt-0">
          <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
            <CardHeader>
              <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                <Network className="h-4 w-4" />
                {entity.type === "prophet"
                  ? "Prophet Overview"
                  : id?.startsWith("scholar-") || entityProfile?.kind === "scholar"
                    ? "Scholar overview"
                    : entityProfile?.kind === "sahabi" || entity.type === "hadith"
                      ? "Companion & narrator overview"
                      : entity.type === "battle"
                        ? "Battle overview"
                        : entity.type === "location"
                          ? "Place overview"
                          : "Entity Overview"}
              </h2>
            </CardHeader>
            <CardContent className="space-y-5">
              {prophetData?.summary ? (
                <>
                  <p className="text-muted-foreground text-sm leading-relaxed">{prophetData.summary}</p>

                  {/* Timeline — structured milestones or era summary */}
                  {prophetTimelineEvents.length > 0 ? (
                    <Timeline variant="embedded" title="Timeline" events={prophetTimelineEvents} />
                  ) : (
                    prophetData.timeline &&
                    (prophetData.timeline.era || prophetData.timeline.approximate) && (
                      <div className="flex items-start gap-2">
                        <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <div className="text-sm">
                          {prophetData.timeline.era && <span>{prophetData.timeline.era}</span>}
                          {prophetData.timeline.era && prophetData.timeline.approximate && " · "}
                          {prophetData.timeline.approximate && (
                            <span className="text-muted-foreground">{prophetData.timeline.approximate}</span>
                          )}
                        </div>
                      </div>
                    )
                  )}

                  {/* Qawm & Locations */}
                  <div className="flex flex-wrap gap-4">
                    {prophetData.qawm && (
                      <p className="text-sm">
                        <span className="font-medium">Sent to:</span> {prophetData.qawm}
                      </p>
                    )}
                    {prophetData.locations && prophetData.locations.length > 0 && (
                      <div className="flex items-center gap-1.5 text-sm">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        <span>{prophetData.locations.join(", ")}</span>
                      </div>
                    )}
                  </div>

                  {/* Key Events - structured */}
                  {prophetData.key_events && prophetData.key_events.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-2">Key events</p>
                      <ul className="space-y-2">
                        {prophetData.key_events.slice(0, 8).map((e, i) =>
                          isStructuredEvent(e) ? (
                            <li key={e.id ?? i} className="text-sm border-l-2 border-primary/30 pl-3 py-1">
                              <span className="font-medium">{e.title ?? "Event"}</span>
                              {e.type && (
                                <span className="ml-2 text-xs text-muted-foreground capitalize">({e.type})</span>
                              )}
                              {e.description && <p className="text-muted-foreground mt-0.5">{e.description}</p>}
                              {e.location && (
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                                  <MapPin className="h-3 w-3" /> {e.location}
                                </p>
                              )}
                              {e.quranRef && (
                                <Link
                                  href={`/quran/surah/${e.quranRef.surah}?ayah=${e.quranRef.ayah}`}
                                  className="text-xs text-primary hover:underline mt-1 inline-block"
                                >
                                  Quran {e.quranRef.surah}:{e.quranRef.ayah} →
                                </Link>
                              )}
                            </li>
                          ) : (
                            <li key={i} className="text-sm text-muted-foreground">{e}</li>
                          )
                        )}
                      </ul>
                    </div>
                  )}

                  {/* Miracles */}
                  {prophetData.miracles && prophetData.miracles.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-1">Miracles</p>
                      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-0.5">
                        {prophetData.miracles.slice(0, 6).map((m, i) => (
                          <li key={i}>{m}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Sources / Authenticity */}
                  {prophetData.sources && (
                    <div className="flex items-start gap-2 pt-2 border-t">
                      <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="text-sm space-y-1">
                        {prophetData.sources.quran && <p>Quran: primary source</p>}
                        {prophetData.sources.hadith && (
                          <p className="text-muted-foreground">Hadith: {prophetData.sources.hadith}</p>
                        )}
                        {prophetData.sources.tafsir && prophetData.sources.tafsir.length > 0 && (
                          <p className="text-muted-foreground">Tafsir: {prophetData.sources.tafsir.join(", ")}</p>
                        )}
                      </div>
                    </div>
                  )}
                </>
              ) : profileLoading &&
                !prophetData?.summary &&
                entity.type !== "prophet" &&
                !["battle", "location", "topic", "quran", "miracle"].includes(entity.type) ? (
                <div className="space-y-3 py-1" aria-busy="true">
                  <Skeleton className="h-4 w-full max-w-lg" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-[85%]" />
                  <Skeleton className="h-20 w-full rounded-lg" />
                </div>
              ) : entity.type === "prophet" && !prophetData?.summary && !prophetFetched ? (
                <div className="space-y-2 py-1" aria-busy="true">
                  <Skeleton className="h-4 w-full max-w-lg" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-16 w-full rounded-lg" />
                  <p className="text-xs text-muted-foreground">Loading prophet biography…</p>
                </div>
              ) : entityProfile?.kind === "scholar" && entityProfile.data ? (
                <>
                  {entityProfile.data.summary && (
                    <p className="text-muted-foreground text-sm leading-relaxed font-medium">
                      {entityProfile.data.summary}
                    </p>
                  )}
                  {entityProfile.data.biography && (
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {entityProfile.data.biography}
                    </p>
                  )}
                  {scholarTimelineEvents.length > 0 ? (
                    <Timeline
                      variant="embedded"
                      title="Life & milestones"
                      events={scholarTimelineEvents}
                    />
                  ) : (
                    (entityProfile.data.era ||
                      entityProfile.data.birth_year != null ||
                      entityProfile.data.death_year != null) && (
                      <div className="flex items-start gap-2">
                        <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <div className="text-sm space-y-1">
                          {entityProfile.data.era && <p>{entityProfile.data.era}</p>}
                          {(entityProfile.data.birth_year != null ||
                            entityProfile.data.death_year != null) && (
                            <p className="text-muted-foreground">
                              {entityProfile.data.birth_year != null &&
                                `b. ~${entityProfile.data.birth_year} AH`}
                              {entityProfile.data.birth_year != null &&
                                entityProfile.data.death_year != null &&
                                " · "}
                              {entityProfile.data.death_year != null &&
                                `d. ${entityProfile.data.death_year} AH`}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  )}
                  {entityProfile.data.notable_works && entityProfile.data.notable_works.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-2">Notable works</p>
                      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                        {entityProfile.data.notable_works.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {entityProfile.data.references && entityProfile.data.references.length > 0 && (
                    <div className="flex items-start gap-2 pt-2 border-t border-border/60">
                      <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium text-sm mb-1">References & sources</p>
                        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                          {entityProfile.data.references.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </>
              ) : entityProfile?.kind === "sahabi" && entityProfile.data ? (
                <>
                  {entityProfile.data.biography && (
                    <p className="text-muted-foreground text-sm leading-relaxed">
                      {entityProfile.data.biography}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                    {entityProfile.data.role && (
                      <p>
                        <span className="font-medium">Role:</span> {entityProfile.data.role}
                      </p>
                    )}
                    {entityProfile.data.tribe && (
                      <p>
                        <span className="font-medium">Tribe:</span> {entityProfile.data.tribe}
                      </p>
                    )}
                    {entityProfile.data.category && (
                      <p>
                        <span className="font-medium">Category:</span>{" "}
                        <span className="capitalize">{entityProfile.data.category.replace(/-/g, " ")}</span>
                      </p>
                    )}
                  </div>
                  {(entityProfile.data.birth_year != null ||
                    entityProfile.data.death_year != null) && (
                    <div className="flex items-start gap-2">
                      <Clock className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <p className="text-sm text-muted-foreground">
                        {entityProfile.data.birth_year != null &&
                          `b. ${entityProfile.data.birth_year} CE`}
                        {entityProfile.data.birth_year != null &&
                          entityProfile.data.death_year != null &&
                          " · "}
                        {entityProfile.data.death_year != null &&
                          `d. ${entityProfile.data.death_year} CE`}
                      </p>
                    </div>
                  )}
                  {entityProfile.data.hadith_narrated != null && (
                    <p className="text-sm rounded-lg border bg-muted/40 px-3 py-2.5">
                      <span className="font-medium text-foreground">Hadith narrated: </span>
                      <span className="text-muted-foreground">
                        {entityProfile.data.hadith_narrated.toLocaleString()} reports (major indices)
                      </span>{" "}
                      <Link href="/hadith/full" className="text-primary text-xs underline">
                        Browse collections →
                      </Link>
                    </p>
                  )}
                  {entityProfile.data.known_for && entityProfile.data.known_for.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-2">Known for</p>
                      <div className="flex flex-wrap gap-1.5">
                        {entityProfile.data.known_for.map((k, i) => (
                          <span
                            key={i}
                            className="text-xs px-2 py-1 rounded-md bg-primary/10 text-foreground"
                          >
                            {k}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {entityProfile.data.battles && entityProfile.data.battles.length > 0 && (
                    <div>
                      <p className="font-medium text-sm mb-1">Battles & campaigns</p>
                      <p className="text-sm text-muted-foreground">
                        {entityProfile.data.battles.join(", ")}
                      </p>
                    </div>
                  )}
                </>
              ) : graphRichOverview ? (
                <div className="space-y-4">
                  <p className="text-muted-foreground text-sm leading-relaxed">{graphRichOverview.summary}</p>
                  {(graphRichOverview.year != null || graphRichOverview.locationLabel) && (
                    <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
                      {graphRichOverview.year != null && (
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>
                            <span className="font-medium text-foreground">Approx. year: </span>
                            <span className="text-muted-foreground">{graphRichOverview.year} CE</span>
                          </span>
                        </div>
                      )}
                      {graphRichOverview.locationLabel && (
                        <div className="flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>
                            <span className="font-medium text-foreground">Place: </span>
                            <span className="text-muted-foreground">{graphRichOverview.locationLabel}</span>
                            {graphRichOverview.arabic && (
                              <span dir="rtl" lang="ar" className="font-arabic mr-2 text-muted-foreground">
                                {" "}
                                ({graphRichOverview.arabic})
                              </span>
                            )}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                  {graphRichOverview.mapExploreHref && (
                    <Button asChild variant="outline" size="sm">
                      <Link href={graphRichOverview.mapExploreHref}>View on Islamic map →</Link>
                    </Button>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground text-sm">
                  This entity is part of the Islamic Knowledge Graph, connecting Quran, Hadith, Sahaba,
                  Ahl al-Bayt, battles, and locations.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {entity.type === "prophet" && (
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/prophets/genealogy/${encodeURIComponent(id)}`}>
                      View Family Tree
                    </Link>
                  </Button>
                )}
                {entityProfile?.kind === "scholar" && entityProfile.data.href ? (
                  <Button asChild size="sm">
                    <Link href={entityProfile.data.href}>View full details</Link>
                  </Button>
                ) : entity.href ? (
                  <Button asChild size="sm">
                    <Link href={entity.href}>View full details</Link>
                  </Button>
                ) : (
                  <Button asChild size="sm">
                    <Link href={`/explore?view=graph&entity=${encodeURIComponent(id)}`}>
                      View in Knowledge Graph
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {entity.type === "prophet" && (
          <TabsContent value="miracles" className="mt-0">
            <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
              <CardHeader>
                <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                  <Zap className="h-4 w-4" />
                  Miracles (Mu&apos;jizat)
                </h2>
                <p className="text-sm text-muted-foreground">
                  Signs and miracles from the Quran and authentic Islamic tradition
                </p>
              </CardHeader>
              <CardContent>
                {prophetData?.miracles_structured && prophetData.miracles_structured.length > 0 ? (
                  <div className="space-y-6">
                    {prophetData.miracles_structured.map((m) => (
                      <div
                        key={m.id}
                        className="border-l-2 border-primary/40 pl-4 py-2 space-y-2"
                      >
                        <h3 className="font-semibold text-sm">{m.title}</h3>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {m.description}
                        </p>
                        <div className="flex flex-wrap gap-3 text-xs">
                          {m.quran_reference && (() => {
                            const [surah, ayahPart] = m.quran_reference.split(":");
                            const ayah = ayahPart?.split("-")[0] ?? ayahPart;
                            return (
                              <Link
                                href={`/quran/surah/${surah}${ayah ? `?ayah=${ayah}` : ""}`}
                                className="text-primary hover:underline flex items-center gap-1"
                              >
                                <BookOpen className="h-3 w-3" />
                                Quran {m.quran_reference}
                              </Link>
                            );
                          })()}
                          {m.hadith_reference && (
                            <span className="text-muted-foreground flex items-center gap-1">
                              <BookMarked className="h-3 w-3" />
                              {m.hadith_reference}
                            </span>
                          )}
                          {m.related_entities && m.related_entities.length > 0 && (
                            <span className="text-muted-foreground">
                              Related: {m.related_entities.join(", ")}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : prophetData?.miracles && prophetData.miracles.length > 0 ? (
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {prophetData.miracles.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-sm">
                    No miracles recorded for this prophet in the current data.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}

        <TabsContent value="relations" className="mt-0">
          <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
            <CardHeader>
              <h2 className="text-base sm:text-lg font-semibold">Relationships</h2>
            </CardHeader>
            <CardContent>
              {Object.keys(byRelation).length === 0 ? (
                <p className="text-muted-foreground text-sm">No relations found.</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(byRelation).map(([rel, items]) => (
                    <div key={rel}>
                      <p className="text-sm font-medium text-muted-foreground capitalize mb-2">
                        {rel.replace(/_/g, " ")}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {items.map((n) =>
                          n.href ? (
                            <Link
                              key={n.id}
                              href={n.href}
                              className="text-sm px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                            >
                              {formatGraphNodeDisplayName({
                                id: n.id,
                                type: n.type,
                                name: n.name,
                              })}
                            </Link>
                          ) : (
                            <Link
                              key={n.id}
                              href={`/entity/${encodeURIComponent(n.id)}`}
                              className="text-sm px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
                            >
                              {formatGraphNodeDisplayName({
                                id: n.id,
                                type: n.type,
                                name: n.name,
                              })}
                            </Link>
                          )
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sources" className="mt-0">
          <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
            <CardHeader>
              <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                <BookMarked className="h-4 w-4" />
                Related Quran & Hadith
              </h2>
              <p className="text-xs text-muted-foreground">
                Quran links from the knowledge graph; hadith lines from the search index where
                available; scholars include classical work references.
              </p>
            </CardHeader>
            <CardContent>
              {(() => {
                const quranList =
                  entity.type === "prophet" && prophetData?.quran_mentions?.length
                    ? prophetData.quran_mentions
                    : quranLinksMerged;
                const hasQuran = quranList.length > 0;
                const hasHadith = !!(topicData?.hadith && topicData.hadith.length > 0);
                const hasScholarRefs =
                  entityProfile?.kind === "scholar" &&
                  !!entityProfile.data.references?.length;
                const hasSahabiNarration =
                  entityProfile?.kind === "sahabi" &&
                  entityProfile.data.hadith_narrated != null;

                if (!hasQuran && !hasHadith && !hasScholarRefs && !hasSahabiNarration) {
                  return (
                    <p className="text-muted-foreground text-sm">
                      No related Quran or Hadith entries matched this name in the search index yet.
                      Use the Overview tab for biography and classical references where listed.
                    </p>
                  );
                }

                return (
                  <div className="space-y-6">
                    {hasQuran && (
                      <div>
                        <h3 className="text-sm font-medium mb-2">Quran (from graph & index)</h3>
                        <ul className="space-y-2">
                          {quranList.slice(0, 14).map((q, i) => (
                            <li key={i}>
                              <Link
                                href={`/quran/surah/${q.surah}?ayah=${q.ayah}`}
                                className="text-sm text-primary hover:underline"
                              >
                                {"reference" in q && (q as { reference?: string }).reference
                                  ? (q as { reference: string }).reference
                                  : `Surah ${q.surah}:${q.ayah}`}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {hasHadith && (
                      <div>
                        <h3 className="text-sm font-medium mb-2">Hadith (search index)</h3>
                        <ul className="space-y-2">
                          {topicData!.hadith!.slice(0, 8).map((h, i) => (
                            <li key={i} className="text-sm text-muted-foreground flex flex-wrap items-baseline gap-x-2 gap-y-1">
                              <span>
                                {h.reference ?? "Hadith reference"}
                                {h.collection && (
                                  <span className="text-xs text-muted-foreground/80">
                                    {" "}
                                    · {h.collection}
                                  </span>
                                )}
                              </span>
                              <span
                                className={`text-[10px] font-semibold uppercase tracking-wide rounded px-1.5 py-0 ${
                                  h.sect === "jafri"
                                    ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200"
                                    : "bg-amber-500/15 text-amber-900 dark:text-amber-100"
                                }`}
                              >
                                {formatHadithSectLabel(h.sect)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {hasScholarRefs && entityProfile?.kind === "scholar" && (
                      <div>
                        <h3 className="text-sm font-medium mb-2">Classical references & works</h3>
                        <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1.5">
                          {entityProfile.data.references!.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {hasSahabiNarration && entityProfile?.kind === "sahabi" && (
                      <div className="rounded-lg border bg-muted/30 p-4 text-sm space-y-2">
                        <p className="font-medium text-foreground">Hadith narration</p>
                        <p className="text-muted-foreground">
                          Traditions narrated by {entityDisplayName} appear across major collections (e.g.
                          Sahih al-Bukhari, Sahih Muslim). Use the collections browser to read text and
                          chains.
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button asChild variant="outline" size="sm">
                            <Link href="/hadith/full">Browse all hadith</Link>
                          </Button>
                          <Button asChild variant="outline" size="sm">
                            <Link href="/hadith/collection/sahih-bukhari">Sahih al-Bukhari</Link>
                          </Button>
                          <Button asChild variant="outline" size="sm">
                            <Link href="/hadith/collection/sahih-muslim">Sahih Muslim</Link>
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai" className="mt-0">
          <Card className="border-primary/20 dark:border-primary/30 overflow-hidden">
            <CardHeader>
              <h2 className="text-base sm:text-lg font-semibold flex items-center gap-2">
                <Sparkles className="h-4 w-4" />
                AI Insights
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              {prophetData?.ai_insights?.key_insights && prophetData.ai_insights.key_insights.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">Key insights</h3>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {prophetData.ai_insights.key_insights.map((insight, i) => (
                      <li key={i}>{insight}</li>
                    ))}
                  </ul>
                </div>
              )}
              {prophetData?.ai_insights?.relationship_explanations && prophetData.ai_insights.relationship_explanations.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium mb-2">Relationships</h3>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    {prophetData.ai_insights.relationship_explanations.map((rel, i) => (
                      <li key={i}>{rel}</li>
                    ))}
                  </ul>
                </div>
              )}
              {entityProfile?.kind === "scholar" && entityProfile.data.summary && (
                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  <p className="font-medium text-foreground mb-1">Quick summary</p>
                  <p className="text-muted-foreground leading-relaxed">{entityProfile.data.summary}</p>
                </div>
              )}
              {entityProfile?.kind === "sahabi" && entityProfile.data.biography && (
                <div className="rounded-lg border bg-muted/30 p-3 text-sm max-h-40 overflow-y-auto">
                  <p className="font-medium text-foreground mb-1">From biography</p>
                  <p className="text-muted-foreground leading-relaxed line-clamp-6">
                    {entityProfile.data.biography}
                  </p>
                </div>
              )}
              <p className="text-muted-foreground text-sm">
                Ask the AI Scholar about {entityDisplayName} for deeper insights, explanations, and
                connections.
              </p>
              <Button asChild>
                <Link href={`/chat?context=${encodeURIComponent(entity.node)}`}>
                  Ask AI about {entityDisplayName}
                </Link>
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </Container>
  );
}
