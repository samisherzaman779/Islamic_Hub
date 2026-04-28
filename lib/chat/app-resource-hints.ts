/**
 * Injected into AI Scholar context so the model can point users to in-app features
 * (ibadat guides, scriptures, explore) with real paths — not inventing URLs.
 */

import { isFigureOrBiographyQuery } from "@/lib/chat/figure-biography-query";

const SITE_BASE = process.env.NEXT_PUBLIC_SITE_URL || "";

function u(path: string): string {
  if (!SITE_BASE) return path;
  return `${SITE_BASE.replace(/\/$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

/**
 * A fixed [Source] block the scholar may cite as type "knowledge" (internal app feature map).
 * Only paths that exist in the Next.js app.
 */
export function buildChatAppResourceBlock(query: string, lang: "ur" | "ar" | "en"): string {
  const q = `${query}`.toLowerCase();
  const has =
    (patterns: RegExp[]) =>
    patterns.some((re) => re.test(q) || re.test(query));

  const figureQ = isFigureOrBiographyQuery(query);
  /** For "who is X?" we must not list worship guides — model otherwise cites /ibadat/namaz inappropriately. */
  const allowIbadatHints =
    !figureQ ||
    has([/namaz|نماز|salah|salat|wudu|وضو|roza|fast|hajj|haj|zakat|زک|umrah|dua|دعا|ibadat|worship|prayer|صلا|صوم/i]);

  const lines: string[] = [
    "Official in-app resources (user can open in this same website) — include one short line in the answer when relevant, with the path in backticks or plain text.",
  ];

  if (
    allowIbadatHints &&
    has([/\bnamaz\b|نماز|salah|salat|wudu|وضو|ablution|prayer\b/i, /طریق|طريق|تَرِیق|method|how to/i])
  ) {
    lines.push(
      `- Step-by-step prayer (visual guide, rakaat, fiqh): ${u("/ibadat/namaz")} — label: Ibadat — Namaz guide`
    );
  }
  if (
    allowIbadatHints &&
    has([/نماز|namaz|salah|ibadat|worship|زکا|زکو|zakat|roza|fast|hajj|haj|عمرة|umrah|dua|دعا/i])
  ) {
    lines.push(`- Ibadat hub (all practice sections): ${u("/ibadat")}`);
  }
  if (allowIbadatHints && has([/دعا|dua|supplication/i])) {
    lines.push(`- Duas collection: ${u("/ibadat/duas")}`);
  }
  if (allowIbadatHints && has([/kalma|کلمہ|creed|شہادت/i])) {
    lines.push(`- Kalmas: ${u("/ibadat/kalmas")}`);
  }
  if (has([/quran|قرآن|سور|surah|ayah|آیة/i])) {
    lines.push(`- Quran reader / explorer: ${u("/scriptures")} and research mode ${u("/research")}`);
  }
  if (has([/hadith|حدیث|bukhari|muslim|collection/i])) {
    lines.push(`- Hadith collections: ${u("/hadith")}`);
  }
  if (has([/map|graph|topic|explore|learn/i, /نقش|موضوع|تعلم/i])) {
    lines.push(`- Explore (topics, graph): ${u("/explore")}`);
  }
  if (has([/sahaba|sahabi|companion|ashab|hazrat|صحاب|صحابی|خلیف|caliph|khalif/i])) {
    lines.push(`- Companions (Sahaba) directory: ${u("/sahaba")}`);
  }
  if (has([/ahl|bait|ahlulbayt|imam|fatim|زہرا|کربلا|karbala|معصوم/i, /بیت|اهل|اهل بیت|آل|آل \u0628\u06CC\u062A/i])) {
    lines.push(`- Ahl al-Bayt (profiles): ${u("/ahl-al-bayt")}`);
  }
  if (has([/prophet|nabi|rasool|انبیاء|نبی|مرسل|موسی|ادم|ابراهیم|ابراهيم|نوح|یعقوب|israelite/i, /messenger of allah/i])) {
    lines.push(`- Prophets & figures (knowledge graph): ${u("/entity")} and browse from Explore`);
  }

  if (lines.length === 1) {
    return "";
  }

  const intro =
    lang === "ur"
      ? "یہ ویب سائٹ پر مواد (اندرونی صفحات) — جواب کے آخر میں اگر کام آئے تو مختصراََ ذِکر کیجیے۔"
      : lang === "ar"
        ? "روابط داخلية في هذا الموقع — أشر إليها بجملة عند الاقتضاء."
        : "These are internal site pages on this app — mention briefly when they help the user go deeper.";

  return `[Source app | knowledge | in-app feature map | hybrid=1.0 | vector=1.0]
${intro}
${lines.slice(1).join("\n")}`;
}
