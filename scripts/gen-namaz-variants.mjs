/**
 * One-time: reads data/ibadat/namaz.json and writes namaz-hanafi.json + namaz-jafari.json
 * Run: node scripts/gen-namaz-variants.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dir = path.join(__dirname, "..", "data", "ibadat");
const raw = fs.readFileSync(path.join(dir, "namaz.json"), "utf8");
const hanafi = JSON.parse(raw);

fs.writeFileSync(
  path.join(dir, "namaz-hanafi.json"),
  JSON.stringify(hanafi, null, 2),
  "utf8"
);

const jafari = JSON.parse(JSON.stringify(hanafi));
jafari.fiqh = "jafari";
jafari.source =
  "Educational summary — Jaʿfari (Imāmī) practice; confirm details with your marjaʿ / qualified scholar.";
jafari.prayers = jafari.prayers.map((p) => {
  const x = { ...p, madhab: "jafari" };
  if (!x.rakatStructure) return x;
  const rs = { ...x.rakatStructure };
  rs.guideExplanationEn =
    "This page shows only the Fard rakats as one continuous prayer. Recommended (mustahab) rakats before/after are separate prayers — timings and counts follow common Jaʿfari guidance; confirm with your scholar.";
  rs.guideExplanationUr =
    "یہ صفحہ صرف فرض رکعتیں ایک مسلسل نماز کے طور پر دکھاتا ہے۔ اس سے پہلے/بعد کی مستحب نمازیں الگ ہیں — اوقات و تعداد عام جعفری رہنمائی پر؛ اہلِ علم سے تصدیق کریں۔";
  switch (p.id) {
    case "fajr":
      rs.totalRakatsAtThisPrayerTime = 4;
      rs.segments = [
        {
          order: 1,
          type: "nafl",
          count: 2,
          labelEn: "2 recommended rakats before Fard (separate)",
          labelUr: "فرض سے پہلے ۲ مستحب رکعتیں (الگ)",
        },
        {
          order: 2,
          type: "fard",
          count: 2,
          labelEn: "2 Fard — together",
          labelUr: "۲ فرض — ایک ساتھ",
        },
      ];
      break;
    case "zuhr":
      rs.totalRakatsAtThisPrayerTime = 20;
      rs.segments = [
        {
          order: 1,
          type: "nafl",
          count: 8,
          labelEn: "8 recommended rakats before Zuhr (often 4×2)",
          labelUr: "ظہر سے پہلے ۸ مستحب رکعتیں (عموماً ۴×۲)",
        },
        {
          order: 2,
          type: "fard",
          count: 4,
          labelEn: "4 Fard — together",
          labelUr: "۴ فرض — ایک ساتھ",
        },
        {
          order: 3,
          type: "nafl",
          count: 8,
          labelEn: "8 recommended rakats after Zuhr (often 4×2)",
          labelUr: "ظہر کے بعد ۸ مستحب رکعتیں (عموماً ۴×۲)",
        },
      ];
      break;
    case "asr":
      rs.totalRakatsAtThisPrayerTime = 12;
      rs.segments = [
        {
          order: 1,
          type: "nafl",
          count: 8,
          labelEn: "8 recommended rakats before Fard (often 4×2)",
          labelUr: "فرض سے پہلے ۸ مستحب رکعتیں (عموماً ۴×۲)",
        },
        {
          order: 2,
          type: "fard",
          count: 4,
          labelEn: "4 Fard — together",
          labelUr: "۴ فرض — ایک ساتھ",
        },
      ];
      break;
    case "maghrib":
      rs.totalRakatsAtThisPrayerTime = 6;
      rs.segments = [
        {
          order: 1,
          type: "fard",
          count: 3,
          labelEn: "3 Fard — together (at Maghrib time)",
          labelUr: "۳ فرض — ایک ساتھ (مغرب کے وقت)",
        },
        {
          order: 2,
          type: "nafl",
          count: 2,
          labelEn: "2 recommended rakats after Fard",
          labelUr: "فرض کے بعد ۲ مستحب رکعتیں",
        },
        {
          order: 3,
          type: "nafl",
          count: 1,
          labelEn: "1 optional rakat (common practice)",
          labelUr: "۱ اختیاری رکعت (عمومی طریقہ)",
        },
      ];
      break;
    case "isha":
      rs.totalRakatsAtThisPrayerTime = 14;
      rs.segments = [
        {
          order: 1,
          type: "nafl",
          count: 4,
          labelEn: "4 recommended rakats before Fard",
          labelUr: "فرض سے پہلے ۴ مستحب رکعتیں",
        },
        {
          order: 2,
          type: "fard",
          count: 4,
          labelEn: "4 Fard — together",
          labelUr: "۴ فرض — ایک ساتھ",
        },
        {
          order: 3,
          type: "nafl",
          count: 2,
          labelEn: "2 recommended rakats after Fard",
          labelUr: "فرض کے بعد ۲ مستحب رکعتیں",
        },
        {
          order: 4,
          type: "witr",
          count: 1,
          labelEn: "1 Witr (often with night prayer — separate)",
          labelUr: "۱ وتر (عموماً رات کی نماز کے ساتھ — الگ)",
        },
        {
          order: 5,
          type: "nafl",
          count: 3,
          labelEn: "3 further recommended (e.g. night nafilah summary)",
          labelUr: "۳ مزید مستحب (مثلاً رات کی نفل کا خلاصہ)",
        },
      ];
      break;
    default:
      break;
  }
  x.rakatStructure = rs;
  return x;
});

/** Jaʿfarī-specific: Fajr 2nd fard rakat — Qunūt before rukūʿ (learner steps). */
function patchJafariFajrQunut(jafari) {
  jafari.shared.qunut_fajr = {
    arabic:
      "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    urdu:
      "اے ہمارے رب! ہمیں دنیا میں بھلائی دے، آخرت میں بھلائی دے، اور ہمیں دوزخ کے عذاب سے بچا۔",
    english:
      "Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.",
    transliteration:
      "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar",
  };

  const fajr = jafari.prayers.find((p) => p.id === "fajr");
  if (!fajr?.rakats?.[1]) return;

  const rs = fajr.rakatStructure;
  if (rs) {
    rs.guideExplanationEn =
      "This page shows only the Fard rakats as one continuous prayer. Recommended (mustahab) rakats before/after are separate prayers. In Fajr, the 2nd fard rakat includes Qunūt (duʿā while standing, hands raised) before rukūʿ — wording and details follow your marjaʿ. Rukūʿ/sajdah tasbīḥ counts also vary; confirm with a qualified scholar.";
    rs.guideExplanationUr =
      "یہ صفحہ صرف فرض رکعتیں ایک مسلسل نماز کے طور پر دکھاتا ہے؛ اس سے پہلے/بعد کی مستحب نمازیں الگ ہیں۔ فجر کی دوسری فرض رکعت میں رکوع سے پہلے قنوت (کھڑے ہو کر دعا، ہاتھ اٹھا کر) ہوتی ہے — الفاظ و تفصیل مرجع کے مطابق۔ رکوع/سجدے میں تسبیح کی تعداد بھی مختلف ہو سکتی ہے؛ اہلِ علم سے تصدیق کریں۔";
    const fardSeg = rs.segments?.find((s) => s.order === 2);
    if (fardSeg) {
      fardSeg.labelEn = "2 Fard — 2nd rakat includes Qunūt before rukūʿ (Jaʿfarī)";
      fardSeg.labelUr = "۲ فرض — دوسری رکعت میں رکوع سے پہلے قنوت (جعفری)";
    }
  }

  const r2 = fajr.rakats[1];
  const qiyam = r2.phases.find((ph) => ph.phase === "qiyam");
  if (qiyam?.items && !qiyam.items.includes("qunut_fajr")) {
    const i = qiyam.items.indexOf("ameen");
    if (i >= 0) qiyam.items.splice(i + 1, 0, "qunut_fajr");
    else qiyam.items.push("qunut_fajr");
  }
}

patchJafariFajrQunut(jafari);

fs.writeFileSync(
  path.join(dir, "namaz-jafari.json"),
  JSON.stringify(jafari, null, 2),
  "utf8"
);

console.log("Wrote namaz-hanafi.json and namaz-jafari.json");
