/**
 * Research connections API
 * Get related content for a reference (ayah, hadith, sahabi, topic)
 * GET /api/research/connections?surah=2&ayah=153
 * GET /api/research/connections?hadith=1:2&collection=sahih-bukhari
 * GET /api/research/connections?node=patience
 */

import { NextResponse } from "next/server";
import { getRelations, getNode } from "@/lib/graph/knowledge-graph";
import { hybridSearch, type HybridSearchResult } from "@/lib/search/hybrid-search";
import {
  buildFigureConnectionQuery,
  filterFigureSemanticResults,
  parseQuranGraphNodeId,
} from "@/lib/research/figure-connection-relevance";
import { ProcessedChunkRepository } from "@/lib/data/processed-chunk-repository";
import {
  findHadithChunkByRef,
  hadithChunkKeyFromMetadata,
  hadithResultKey,
} from "@/lib/research/hadith-source-chunk";
import type { ChunkId } from "@/types/schema";
import type { HadithChunkMetadata } from "@/types/schema";
import { buildVectorQueryText } from "@/lib/search/query-normalizer";
import { searchRawHadithKeyword } from "@/lib/search/raw-hadith-keyword";
import { mergeHybridById, pickHadithBalancedBySect } from "@/lib/hadith/sect-balance";

const chunkRepo = new ProcessedChunkRepository();

/** Topic connections are expensive (embeddings + vector scan). Cache + dedupe concurrent requests. */
const TOPIC_CACHE_TTL_MS = 5 * 60 * 1000;
const topicResponseCache = new Map<
  string,
  { expires: number; body: Record<string, unknown> }
>();
const topicInflight = new Map<string, Promise<Record<string, unknown>>>();

/** Figure (Sahaba / Ahl al-Bayt) connections: hybrid search + filtered graph — cache like topic. */
const NODE_CACHE_TTL_MS = 5 * 60 * 1000;
const nodeResponseCache = new Map<
  string,
  { expires: number; body: Record<string, unknown> }
>();
const nodeInflight = new Map<string, Promise<Record<string, unknown> | null>>();

/** If the main search returns no Jafari hits, run Jafari-only passes so both sect corpora can surface. */
async function enrichHadithWithJafriIfMissing(
  searchQuery: string,
  hadithFromSearch: HybridSearchResult[],
  fallbackThreshold: number,
  embeddingQuery?: string
): Promise<HybridSearchResult[]> {
  const list = [...hadithFromSearch].sort((a, b) => b.score - a.score);
  if (list.some((h) => h.sect === "jafri")) return list;

  const jafriPass = async (th: number, pool: number) =>
    hybridSearch(searchQuery, {
      topK: 32,
      threshold: th,
      hadithOnly: true,
      sect: "jafri",
      skipDiversity: true,
      useReranker: false,
      vectorPoolSize: pool,
      embeddingQuery: embeddingQuery?.trim() || undefined,
    });

  let extra = await jafriPass(fallbackThreshold, 72);
  if (extra.length === 0) {
    extra = await jafriPass(0.08, 96);
  }
  if (extra.length === 0) {
    extra = await jafriPass(0.04, 120);
  }
  const seen = new Set(list.map((h) => h.id));
  for (const h of extra) {
    if (!seen.has(h.id)) {
      list.push(h);
      seen.add(h.id);
    }
  }
  return list.sort((a, b) => b.score - a.score);
}

function hadithConnectionPayload(r: HybridSearchResult) {
  return {
    reference: r.reference,
    collection: r.collection,
    hadith_number: r.hadith_number,
    book: r.book,
    sect: (r.sect ?? "sunni") as "sunni" | "jafri",
  };
}

/** Prefer family / social edges; deprioritize weak `mentioned_in` links to non-Quran nodes. */
function relationRank(relation: string): number {
  const rank: Record<string, number> = {
    spouse_of: 0,
    child_of: 1,
    parent_of: 2,
    sibling_of: 3,
    companion_of: 4,
    shared_event_with: 5,
    co_mentioned_in_quran: 6,
    preserves_tradition_of: 7,
    mentioned_in: 80,
  };
  return rank[relation] ?? 40;
}

function mergeFigureQuran(
  graphAyahs: Array<{ surah: number; ayah: number; reference: string }>,
  semantic: HybridSearchResult[],
  max: number
): Array<{ surah: number; ayah: number; reference: string }> {
  const seen = new Set<string>();
  const out: Array<{ surah: number; ayah: number; reference: string }> = [];
  for (const g of graphAyahs) {
    const k = `${g.surah}-${g.ayah}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(g);
    if (out.length >= max) return out;
  }
  for (const r of semantic) {
    if (r.type !== "quran" || r.surah == null || r.ayah == null) continue;
    const k = `${r.surah}-${r.ayah}`;
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({
      surah: r.surah,
      ayah: r.ayah,
      reference: r.reference ?? `Surah ${r.surah} Ayah ${r.ayah}`,
    });
    if (out.length >= max) break;
  }
  return out;
}

async function getNodeConnectionsResponse(nodeKey: string) {
  const now = Date.now();
  const cached = nodeResponseCache.get(nodeKey);
  if (cached && cached.expires > now) {
    return cached.body;
  }
  const existing = nodeInflight.get(nodeKey);
  if (existing) return existing;

  const promise = (async () => {
    const node = await getNode(nodeKey);
    if (!node) {
      return null;
    }

    const relations = await getRelations(nodeKey);
    const searchQuery = buildFigureConnectionQuery(node);

    /** Curated ayahs from graph edges (mentioned_in → quran-S-M) — shown first, not filtered by text match. */
    const graphQuranAyahs: Array<{ surah: number; ayah: number; reference: string }> = [];
    const graphAyahKeys = new Set<string>();
    for (const r of relations) {
      const other = r.source.id === nodeKey ? r.target : r.source;
      if (other.type !== "quran") continue;
      const p = parseQuranGraphNodeId(other.id);
      if (!p) continue;
      const k = `${p.surah}-${p.ayah}`;
      if (graphAyahKeys.has(k)) continue;
      graphAyahKeys.add(k);
      graphQuranAyahs.push({
        surah: p.surah,
        ayah: p.ayah,
        reference: `Surah ${p.surah}:${p.ayah}`,
      });
    }

    const runHybrid = (threshold: number) =>
      hybridSearch(searchQuery, {
        topK: 48,
        threshold,
        skipDiversity: true,
        useReranker: false,
        vectorPoolSize: 80,
      });

    let results = await runHybrid(0.34);
    let usedLowThreshold = false;
    if (results.filter((r) => r.type === "quran" || r.type === "hadith").length === 0) {
      results = await runHybrid(0.22);
      usedLowThreshold = true;
    }

    const quranSemantic = filterFigureSemanticResults(
      node,
      results.filter((r) => r.type === "quran")
    );
    let hadithRaw = filterFigureSemanticResults(
      node,
      results.filter((r) => r.type === "hadith")
    );
    const hadithScoped = await hybridSearch(searchQuery, {
      topK: 40,
      threshold: usedLowThreshold ? 0.14 : 0.22,
      hadithOnly: true,
      skipDiversity: true,
      useReranker: false,
      vectorPoolSize: 96,
    });
    hadithRaw = mergeHybridById(hadithRaw, hadithScoped);
    hadithRaw = filterFigureSemanticResults(node, hadithRaw);
    if (hadithRaw.length === 0) {
      const raw = (await searchRawHadithKeyword(
        searchQuery,
        40
      )) as HybridSearchResult[];
      hadithRaw = filterFigureSemanticResults(node, raw);
    }
    hadithRaw = await enrichHadithWithJafriIfMissing(
      searchQuery,
      hadithRaw,
      usedLowThreshold ? 0.12 : 0.18
    );
    hadithRaw = filterFigureSemanticResults(node, hadithRaw);
    const hadithBalanced = pickHadithBalancedBySect(hadithRaw, 8);

    const quranMerged = mergeFigureQuran(graphQuranAyahs, quranSemantic, 8);

    /** People / lineage — exclude Quran nodes (those are listed under Quran). */
    const bestByNeighborId = new Map<
      string,
      { rank: number; item: Record<string, unknown> }
    >();

    for (const r of relations) {
      const other = r.source.id === nodeKey ? r.target : r.source;
      if (other.id === nodeKey || other.type === "quran") continue;

      const rank = relationRank(r.relation);
      const item = {
        type: other.type,
        name: other.name,
        arabic: other.arabic,
        relation: r.relation,
        href: other.href,
      };
      const prev = bestByNeighborId.get(other.id);
      if (!prev || rank < prev.rank) {
        bestByNeighborId.set(other.id, { rank, item });
      }
    }

    const connections = [...bestByNeighborId.values()]
      .sort((a, b) => {
        if (a.rank !== b.rank) return a.rank - b.rank;
        const an = String(a.item.name ?? "");
        const bn = String(b.item.name ?? "");
        return an.localeCompare(bn, undefined, { sensitivity: "base" });
      })
      .map((x) => x.item);

    const body = {
      node,
      connections,
      quran: quranMerged,
      hadith: hadithBalanced.map(hadithConnectionPayload),
    };

    nodeResponseCache.set(nodeKey, {
      expires: Date.now() + NODE_CACHE_TTL_MS,
      body: body as Record<string, unknown>,
    });
    return body as Record<string, unknown>;
  })();

  nodeInflight.set(nodeKey, promise);
  promise.finally(() => nodeInflight.delete(nodeKey));
  return promise;
}

async function getTopicConnectionsResponse(topicKey: string) {
  const now = Date.now();
  const cached = topicResponseCache.get(topicKey);
  if (cached && cached.expires > now) {
    return cached.body;
  }
  const existing = topicInflight.get(topicKey);
  if (existing) return existing;

  const promise = (async () => {
    // Expand short labels ("Prayer") for embeddings only — single-word vectors weak vs hadith text.
    const embedQ = buildVectorQueryText(topicKey);

    const results = await hybridSearch(topicKey, {
      topK: 28,
      threshold: 0.28,
      skipDiversity: true,
      useReranker: false,
      vectorPoolSize: 56,
      embeddingQuery: embedQ,
    });
    const quran = results.filter((r) => r.type === "quran");
    let hadithRaw = results.filter((r) => r.type === "hadith");

    const hadithScopedSearch = async (th: number, pool: number) =>
      hybridSearch(topicKey, {
        topK: 48,
        threshold: th,
        hadithOnly: true,
        skipDiversity: true,
        useReranker: false,
        vectorPoolSize: pool,
        embeddingQuery: embedQ,
      });

    let hadithScoped = await hadithScopedSearch(0.18, 96);
    if (hadithScoped.length === 0) {
      hadithScoped = await hadithScopedSearch(0.1, 120);
    }
    if (hadithScoped.length === 0) {
      hadithScoped = await hadithScopedSearch(0.05, 150);
    }

    hadithRaw = mergeHybridById(hadithRaw, hadithScoped);
    if (hadithRaw.length === 0) {
      hadithRaw = (await searchRawHadithKeyword(topicKey, 40)) as HybridSearchResult[];
    }
    hadithRaw = await enrichHadithWithJafriIfMissing(topicKey, hadithRaw, 0.18, embedQ);
    const hadith = pickHadithBalancedBySect(hadithRaw, 8);
    const body = {
      topic: topicKey,
      quran: quran.slice(0, 8).map((r) => ({
        surah: r.surah,
        ayah: r.ayah,
        reference: r.reference ?? `Surah ${r.surah} Ayah ${r.ayah}`,
      })),
      hadith: hadith.map(hadithConnectionPayload),
    };
    topicResponseCache.set(topicKey, {
      expires: Date.now() + TOPIC_CACHE_TTL_MS,
      body,
    });
    return body;
  })();

  topicInflight.set(topicKey, promise);
  promise.finally(() => topicInflight.delete(topicKey));
  return promise;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const surah = searchParams.get("surah");
  const ayah = searchParams.get("ayah");
  const hadithRef = searchParams.get("hadith");
  const collection = searchParams.get("collection");
  const nodeId = searchParams.get("node");
  const topic = searchParams.get("topic");

  try {
    if (nodeId) {
      const body = await getNodeConnectionsResponse(nodeId.trim());
      if (!body || !body.node) {
        return NextResponse.json({ connections: [] });
      }
      return NextResponse.json(body, {
        headers: {
          "Cache-Control": "private, max-age=120, stale-while-revalidate=300",
        },
      });
    }

    if (topic) {
      const body = await getTopicConnectionsResponse(topic.trim());
      return NextResponse.json(body, {
        headers: {
          "Cache-Control": "private, max-age=120, stale-while-revalidate=300",
        },
      });
    }

    if (hadithRef && hadithRef.trim()) {
      const collectionName = collection?.trim() || "";
      let searchQuery = collectionName
        ? `${collectionName} ${hadithRef.trim()}`.replace(/\s+/g, " ").trim()
        : hadithRef.trim();

      let sourceHadithKey: string | null = null;
      try {
        const chunks = await chunkRepo.getAllChunks();
        const source = findHadithChunkByRef(
          chunks,
          collectionName || undefined,
          hadithRef.trim()
        );
        if (source?.type === "hadith" && source.metadata?.type === "hadith") {
          const m = source.metadata as HadithChunkMetadata;
          sourceHadithKey = hadithChunkKeyFromMetadata(m);
          const t = source.text?.trim();
          if (t && t.length >= 40) {
            searchQuery = t.slice(0, 4000);
          }
        }
      } catch {
        /* keep label-based query */
      }

      const excludeSourceHadith = (list: HybridSearchResult[]) => {
        if (!sourceHadithKey) return list;
        return list.filter((r) => {
          if (r.type !== "hadith") return true;
          const k = hadithResultKey(r);
          return !k || k !== sourceHadithKey;
        });
      };

      const runMixed = async (threshold: number) =>
        hybridSearch(searchQuery, {
          topK: 28,
          threshold,
          hadithOnly: false,
          skipDiversity: true,
          useReranker: false,
          vectorPoolSize: 72,
        });

      let results = await runMixed(0.14);
      if (results.filter((r) => r.type === "quran" || r.type === "hadith").length === 0) {
        results = await runMixed(0.08);
      }

      let hadithRaw = excludeSourceHadith(results.filter((r) => r.type === "hadith"));
      hadithRaw = await enrichHadithWithJafriIfMissing(searchQuery, hadithRaw, 0.12);
      hadithRaw = excludeSourceHadith(hadithRaw);

      if (hadithRaw.length === 0) {
        const fb = await hybridSearch(searchQuery, {
          topK: 40,
          threshold: 0.1,
          hadithOnly: true,
          skipDiversity: true,
          useReranker: false,
          vectorPoolSize: 96,
        });
        hadithRaw = excludeSourceHadith(fb);
      }
      if (hadithRaw.length === 0) {
        const fb2 = await hybridSearch(searchQuery, {
          topK: 48,
          threshold: 0.06,
          hadithOnly: true,
          skipDiversity: true,
          useReranker: false,
          vectorPoolSize: 120,
        });
        hadithRaw = excludeSourceHadith(fb2);
      }
      if (hadithRaw.length === 0) {
        hadithRaw = excludeSourceHadith(
          (await searchRawHadithKeyword(searchQuery, 24)) as HybridSearchResult[]
        );
      }

      const quran = results.filter((r) => r.type === "quran");
      const hadith = pickHadithBalancedBySect(hadithRaw, 6);

      return NextResponse.json({
        quran: quran.slice(0, 6).map((r) => ({
          surah: r.surah,
          ayah: r.ayah,
          reference: r.reference ?? `Surah ${r.surah} Ayah ${r.ayah}`,
        })),
        hadith: hadith.map(hadithConnectionPayload),
      });
    }

    if (surah && ayah) {
      const surahNum = parseInt(surah, 10);
      const ayahNum = parseInt(ayah, 10);
      if (isNaN(surahNum) || isNaN(ayahNum)) {
        return NextResponse.json({ connections: [] });
      }

      // Prefer full ayah text for embeddings — "Surah X Ayah Y" alone rarely matches hadith semantically.
      let searchQuery = `Surah ${surahNum} Ayah ${ayahNum}`;
      try {
        const chunk = await chunkRepo.getChunkById(
          `quran:${surahNum}:${ayahNum}` as ChunkId
        );
        const t = chunk?.text?.trim();
        if (t && t.length >= 20) {
          searchQuery = t.slice(0, 4000);
        }
      } catch {
        /* use fallback label */
      }

      const runSearch = async (threshold: number) =>
        hybridSearch(searchQuery, {
          topK: 24,
          threshold,
          skipDiversity: true,
          useReranker: false,
          vectorPoolSize: 72,
        });

      let results = await runSearch(0.14);
      if (results.length === 0) {
        results = await runSearch(0.06);
      }

      let hadithRaw = await hybridSearch(searchQuery, {
        topK: 36,
        threshold: 0.1,
        hadithOnly: true,
        skipDiversity: true,
        useReranker: false,
        vectorPoolSize: 96,
      });
      if (hadithRaw.length === 0) {
        hadithRaw = await hybridSearch(searchQuery, {
          topK: 48,
          threshold: 0.05,
          hadithOnly: true,
          skipDiversity: true,
          useReranker: false,
          vectorPoolSize: 120,
        });
      }
      if (hadithRaw.length === 0) {
        hadithRaw = (await searchRawHadithKeyword(
          searchQuery,
          40
        )) as HybridSearchResult[];
      }
      hadithRaw = await enrichHadithWithJafriIfMissing(searchQuery, hadithRaw, 0.08);
      const hadith = pickHadithBalancedBySect(hadithRaw, 8);
      const quranRelated = results
        .filter(
          (r) =>
            r.type === "quran" &&
            (r.surah !== surahNum || r.ayah !== ayahNum)
        )
        .slice(0, 6);

      const graphNodeId = `quran-${surahNum}-${ayahNum}`;
      const relations = await getRelations(graphNodeId).catch(() => []);

      return NextResponse.json({
        hadith: hadith.map(hadithConnectionPayload),
        quran: quranRelated.map((r) => ({
          surah: r.surah!,
          ayah: r.ayah!,
          reference: r.reference ?? `${r.surah}:${r.ayah}`,
        })),
        graphConnections: relations.map((r) => {
          const other = r.source.id === graphNodeId ? r.target : r.source;
          return {
            type: other.type,
            name: other.name,
            relation: r.relation,
            href: other.href,
          };
        }),
      });
    }

    return NextResponse.json({ connections: [] });
  } catch (err) {
    console.error("[API] /api/research/connections:", err);
    return NextResponse.json({ connections: [] }, { status: 500 });
  }
}
