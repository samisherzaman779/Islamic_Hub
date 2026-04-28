/**
 * Build EmbeddingPayload chunks for site knowledge (Sahaba, Ahl al-Bayt, manual prophets, genealogy, KG).
 * Consumed by run.ts; output merged into data/processed/chunks.json
 */

import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import type {
  EmbeddingPayload,
  KnowledgeCategory,
  KnowledgeChunkId,
} from "../../types/schema";
import { EMBEDDING_VERSION } from "../../types/schema";

const ROOT = process.cwd();

function makeId(category: KnowledgeCategory, entityId: string): KnowledgeChunkId {
  const safe = entityId
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 96);
  return `knowledge:${category}:${safe || "x"}` as KnowledgeChunkId;
}

function kPayload(
  id: KnowledgeChunkId,
  category: KnowledgeCategory,
  entityId: string,
  title: string,
  text: string,
  meta: { href?: string; topics?: string[]; keywords?: string[] }
): EmbeddingPayload | null {
  const trimmed = text.replace(/\s+/g, " ").trim();
  if (trimmed.length < 12) {
    return null;
  }
  return {
    id,
    type: "knowledge",
    embedding_version: EMBEDDING_VERSION,
    text: `${title}\n\n${trimmed}`,
    metadata: {
      type: "knowledge",
      category,
      entityId,
      title,
      href: meta.href,
      topics: meta.topics,
      keywords: meta.keywords,
    },
  };
}

function filterNulls(p: (EmbeddingPayload | null | undefined)[]): EmbeddingPayload[] {
  return p.filter((x): x is EmbeddingPayload => x != null);
}

export async function buildKnowledgeChunks(): Promise<EmbeddingPayload[]> {
  const out: EmbeddingPayload[] = [];

  out.push(...(await sahabaChunks()));
  out.push(...(await ahlChunks()));
  out.push(...(await manualProphetChunks()));
  out.push(...(await genealogyChunks()));
  out.push(...(await graphNodeChunks()));

  return out;
}

type SahabaRow = {
  id: string;
  name: string;
  arabic?: string;
  role?: string;
  tribe?: string;
  category?: string;
  biography?: string;
  known_for?: string[];
  battles?: string[];
  hadith_narrated?: number;
  relations?: Record<string, string | string[]>;
  birth_year?: number;
  death_year?: number;
};

async function sahabaChunks(): Promise<EmbeddingPayload[]> {
  const path = join(ROOT, "data", "sahaba", "sahaba.json");
  try {
    const raw = await readFile(path, "utf-8");
    const arr = JSON.parse(raw) as SahabaRow[];
    if (!Array.isArray(arr)) return [];
    return filterNulls(
      arr.map((r) => {
        if (!r?.id || !r?.name) return null;
        const lines: string[] = [
          r.arabic ? `Arabic name: ${r.arabic}` : "",
          r.role ? `Role: ${r.role}` : "",
          r.tribe ? `Tribe: ${r.tribe}` : "",
          r.category ? `Category: ${r.category}` : "",
          r.birth_year != null && r.death_year != null
            ? `Lived approximately ${r.birth_year}–${r.death_year} CE`
            : "",
          r.biography ? `Biography: ${r.biography}` : "",
          r.known_for?.length ? `Known for: ${r.known_for.join("; ")}` : "",
          r.battles?.length ? `Battles: ${r.battles.join(", ")}` : "",
          r.hadith_narrated != null ? `Hadith narrated (count): ${r.hadith_narrated}` : "",
        ];
        if (r.relations && Object.keys(r.relations).length) {
          lines.push(`Relations: ${JSON.stringify(r.relations)}`);
        }
        const id = makeId("sahaba", r.id);
        const title = r.name;
        const text = lines.filter(Boolean).join("\n");
        return kPayload(id, "sahaba", r.id, title, text, {
          href: `/sahaba/${r.id}`,
          topics: [r.name, "Sahaba", r.category, "Companion"].filter(Boolean) as string[],
          keywords: [r.id, r.name, ...(r.known_for ?? [])].map((s) => String(s).toLowerCase()),
        });
      })
    );
  } catch {
    return [];
  }
}

async function ahlChunks(): Promise<EmbeddingPayload[]> {
  const path = join(ROOT, "data", "ahl-al-bayt", "ahl-al-bayt.json");
  try {
    const raw = await readFile(path, "utf-8");
    const arr = JSON.parse(raw) as Record<string, unknown>[];
    if (!Array.isArray(arr)) return [];
    return filterNulls(
      arr.map((r) => {
        const id = String(r.id ?? "");
        const name = String(r.name ?? "");
        if (!id || !name) return null;
        const lines: string[] = [
          r.arabic != null ? `Arabic: ${r.arabic}` : "",
          r.title != null ? `Titles: ${r.title}` : "",
          r.shortDescription != null ? String(r.shortDescription) : "",
          r.biography != null ? `Biography: ${String(r.biography)}` : "",
          r.born != null ? `Born: ${r.born}` : "",
          r.martyrdom != null ? `Martyrdom: ${r.martyrdom}` : "",
          r.parents != null ? `Parents: ${JSON.stringify(r.parents)}` : "",
        ];
        const idK = makeId("ahl-al-bayt", id);
        return kPayload(
          idK,
          "ahl-al-bayt",
          id,
          name,
          lines.filter(Boolean).join("\n"),
          {
            href: id.startsWith("prophet-")
              ? `/prophets/genealogy/person/muhammad`
              : `/ahl-al-bayt`,
            topics: [name, "Ahl al-Bayt"],
            keywords: [id, name].map((s) => s.toLowerCase()),
          }
        );
      })
    );
  } catch {
    return [];
  }
}

async function manualProphetChunks(): Promise<EmbeddingPayload[]> {
  const dir = join(ROOT, "data", "manual", "prophets");
  let names: string[] = [];
  try {
    names = (await readdir(dir)).filter((f) => f.toLowerCase().endsWith(".json"));
  } catch {
    return [];
  }
  const out: EmbeddingPayload[] = [];
  for (const name of names) {
    try {
      const raw = await readFile(join(dir, name), "utf-8");
      const r = JSON.parse(raw) as Record<string, unknown>;
      const id = String(r.id ?? name.replace(/\.json$/i, ""));
      const lines: string[] = [];
      if (r.summary) lines.push(String(r.summary));
      if (Array.isArray(r.key_events)) {
        for (const ev of r.key_events) {
          if (!ev || typeof ev !== "object") continue;
          const e = ev as Record<string, unknown>;
          const t = e.title != null ? String(e.title) : "";
          const d = e.description != null ? String(e.description) : "";
          if (t || d) lines.push([t, d].filter(Boolean).join(" — "));
        }
      }
      const title = `Prophet / figure: ${id.replace(/-/g, " ")}`;
      const idK = makeId("prophet-manual", id);
      const p = kPayload(
        idK,
        "prophet-manual",
        id,
        title,
        lines.join("\n"),
        { href: `/entity/${id}`, topics: [id, "Prophet"], keywords: [id, "nabi", "prophet"] }
      );
      if (p) out.push(p);
    } catch {
      /* skip */
    }
  }
  return out;
}

async function genealogyChunks(): Promise<EmbeddingPayload[]> {
  const path = join(ROOT, "data", "genealogy", "prophets-genealogy.json");
  try {
    const raw = await readFile(path, "utf-8");
    const j = JSON.parse(raw) as {
      meta?: { description?: string; notes?: string };
      lineageBranches?: Array<{ name?: string; description?: string; rootId?: string }>;
    };
    const parts: string[] = [];
    if (j.meta?.description) parts.push(String(j.meta.description));
    if (j.meta?.notes) parts.push(String(j.meta.notes));
    for (const b of j.lineageBranches ?? []) {
      if (b.name || b.description)
        parts.push(
          [b.name, b.rootId ? `(root: ${b.rootId})` : "", b.description].filter(Boolean).join(" — ")
        );
    }
    const text = parts.join("\n");
    if (text.length < 40) return [];
    const id = makeId("genealogy", "prophets-genealogy-overview");
    const p = kPayload(
      id,
      "genealogy",
      "prophets-genealogy",
      "Prophetic genealogy (overview from site data)",
      text,
      { href: "/prophets/genealogy", topics: ["Genealogy", "Prophets"], keywords: ["genealogy", "lineage"] }
    );
    return p ? [p] : [];
  } catch {
    return [];
  }
}

type GraphNode = {
  id: string;
  type?: string;
  name: string;
  arabic?: string;
  href?: string;
};

async function graphNodeChunks(): Promise<EmbeddingPayload[]> {
  const path = join(ROOT, "data", "knowledge-graph", "nodes.json");
  try {
    const raw = await readFile(path, "utf-8");
    const arr = JSON.parse(raw) as GraphNode[];
    if (!Array.isArray(arr)) return [];
    return filterNulls(
      arr.map((n) => {
        if (!n?.id || !n?.name) return null;
        const line = [n.name, n.arabic ? `(${n.arabic})` : "", n.type ? `Type: ${n.type}` : "", n.href].filter(
          Boolean
        );
        const text = line.join(" | ");
        const id = makeId("knowledge_graph", n.id);
        return kPayload(
          id,
          "knowledge_graph",
          n.id,
          `Entity: ${n.name}`,
          text,
          {
            href: n.href,
            topics: [n.name, n.type, "Entity graph"].filter(Boolean) as string[],
            keywords: [n.id, n.name, n.type].filter(Boolean).map((s) => String(s).toLowerCase()),
          }
        );
      })
    );
  } catch {
    return [];
  }
}
