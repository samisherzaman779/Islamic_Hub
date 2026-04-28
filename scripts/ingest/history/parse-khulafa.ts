#!/usr/bin/env node
/**
 * Ingest pipeline: plain text (from PDF export) → structured JSON for Tareekh al-Khulafa.
 *
 * Usage:
 *   npx tsx scripts/ingest/history/parse-khulafa.ts --out data/raw/history/tarikh-al-khulafa.json --template
 *   npx tsx scripts/ingest/history/parse-khulafa.ts --in path/to/book.txt --out data/raw/history/tarikh-al-khulafa.json
 *
 * Manual curation is expected: run with --template, then edit JSON, or paste cleaned text with
 * clear per-caliph headings and re-run.
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { RawHistoryEntry, RawHistorySection } from "../../../types/schema";
import {
  cleanUrduText,
  splitIntoSections,
  extractTimeline,
  generateKeywords,
} from "./utils";

const ROOT = process.cwd();

function slugId(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80) || "x";
}

function templateData(): RawHistoryEntry[] {
  return [
    {
      id: "abu-bakr",
      name: "Abu Bakr al-Siddiq",
      era: "rashidun",
      summary_urdu:
        "حضرت ابو بکر رضی اللہ عنہ پہلے خلیفہ راشد ہیں، جنہوں نے apostasy کی جنگیں منظم کیں اور قرآن کی جمع میں اہم کردار ادا کیا۔",
      summary_en:
        "Abu Bakr (Allah be pleased with him) was the first Rightly Guided Caliph, known for unifying the community and compiling the Qur'an during the wars of apostasy.",
      keywords: ["abu bakr", "rashidun", "caliph", "khilafah"],
      timeline: [
        { year: "632 CE", event: "Became Caliph after the Messenger of Allah ﷺ" },
        { year: "634 CE", event: "Death; Umar succeeded" },
      ],
      sections: [
        {
          title: "Governance",
          urdu: "حضرت ابو بکر نے سخت مگر منصفانہ انتظام کیا، اور زکوٰۃ کے نفاذ کو جاری رکھا۔",
          english:
            "Abu Bakr upheld zakat collection, appointed capable governors, and responded to threats to unity with firmness guided by consultation.",
          keywords: ["governance", "zakat", "unity"],
        },
        {
          title: "Character",
          urdu: "ان کی سادگی، خشوع، اور قرآن کی محبت مشہور ہے۔",
          english: "His humility, closeness to revelation, and care for community welfare are emphasised in classical sources.",
          keywords: ["character", "humility"],
        },
      ],
    },
    {
      id: "umar-ibn-khattab",
      name: "Umar ibn al-Khattab",
      era: "rashidun",
      summary_urdu:
        "حضرت عمر رضی اللہ عنہ دوسرے خلیفہ راشد ہیں؛ انصاف، دیوان، اور فتوحات کے انتظام میں ان کا نام نمایاں ہے۔",
      summary_en:
        "Umar ibn al-Khattab (Allah be pleased with him) was the second Rightly Guided Caliph, noted for administrative reforms and justice.",
      keywords: ["umar", "justice", "rashidun", "khalifa"],
      timeline: [
        { year: "634 CE", event: "Became Caliph" },
        { year: "644 CE", event: "Martyrdom" },
      ],
      sections: [
        {
          title: "Governance",
          urdu: "دیوان کی بنیاد اور صوبوں کی تنظیم سے ریاستی انتظام مستحکم ہوا۔",
          english:
            "Central registers (dīwān) and provincial organisation expanded; consultative practice (shūrā) remained central in accounts of his rule.",
          keywords: ["governance", "diwan", "justice"],
        },
        {
          title: "Teachings",
          urdu: "عوام میں انصاف، سادگی، اور ذمہ داری کی تاکید۔",
          english:
            "Sources stress accountability of officials, care for non-Muslim subjects under treaty, and emphasis on measured use of public funds.",
          keywords: ["justice", "accountability"],
        },
      ],
    },
    {
      id: "harun-al-rashid",
      name: "Harun al-Rashid",
      era: "abbasid",
      summary_urdu: "عباسی خلیفہ؛ بغداد کے عہد میں سیاست و ثقافت کے حوالے سے معروف نام۔",
      summary_en:
        "Abbasid caliph associated with the high period of Baghdad; political and cultural developments are discussed in narrative histories (not hadith).",
      keywords: ["abbasid", "baghdad", "harun"],
      timeline: [{ year: "786 CE", event: "Accession (classical dating varies by source)" }],
      sections: [
        {
          title: "Court and administration",
          urdu: "درباری انتظام اور صوبوں سے تعلقات کے بیانات تاریخی مآخذ میں ملتے ہیں۔",
          english:
            "Court protocol, viziers, and provincial relations appear in chronicles; treat these as historical narrative, not Prophetic hadith.",
          keywords: ["administration", "baghdad"],
        },
      ],
    },
  ];
}

function sectionFromBlock(title: string, body: string): RawHistorySection {
  const ur = cleanUrduText(body);
  return {
    title: title.slice(0, 200),
    urdu: ur,
    english: "",
    keywords: generateKeywords(`${title} ${ur}`, [], 12),
  };
}

/** Very light heuristic: split file by lines that look like new caliph titles. */
function parseLooseText(full: string): RawHistoryEntry[] {
  const cleaned = cleanUrduText(full);
  if (cleaned.length < 40) return [];

  const chunks = cleaned.split(/\n(?=[#＃]|\*{2,}|={2,}|━━|──|Caliph|Khalifa|خلیفہ)/i);
  const entries: RawHistoryEntry[] = [];
  let idx = 0;
  for (const block of chunks) {
    const b = block.trim();
    if (b.length < 30) continue;
    const firstLine = b.split("\n")[0]!.trim();
    const id = slugId(firstLine) + (idx > 0 ? `-${idx}` : "");
    const sections = splitIntoSections(b).map((s) => sectionFromBlock(s.title, s.body));
    entries.push({
      id,
      name: firstLine.slice(0, 120),
      era: "rashidun",
      summary_urdu: b.slice(0, 800),
      sections: sections.length ? sections : [sectionFromBlock("Full", b)],
      timeline: extractTimeline(b),
      keywords: generateKeywords(b, [firstLine]),
    });
    idx++;
  }
  return entries;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  let outPath = join(ROOT, "data", "raw", "history", "tarikh-al-khulafa.json");
  let inPath: string | null = null;
  let template = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--out" && args[i + 1]) {
      outPath = join(ROOT, args[++i]!);
    } else if (args[i] === "--in" && args[i + 1]) {
      inPath = join(ROOT, args[++i]!);
    } else if (args[i] === "--template") {
      template = true;
    }
  }

  await mkdir(dirname(outPath), { recursive: true });

  let data: RawHistoryEntry[];
  if (template) {
    data = templateData();
  } else if (inPath) {
    const raw = await readFile(inPath, "utf-8");
    const parsed = parseLooseText(raw);
    data = parsed.length ? parsed : templateData();
    if (!parsed.length) {
      console.warn("[parse-khulafa] Input did not yield multi-entry parse; wrote template mix.");
    }
  } else {
    data = templateData();
    console.log("[parse-khulafa] No --in; writing template. Use --in book.txt for custom text.");
  }

  await writeFile(outPath, JSON.stringify(data, null, 2), "utf-8");
  console.log(`[parse-khulafa] Wrote ${data.length} entries → ${outPath}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
