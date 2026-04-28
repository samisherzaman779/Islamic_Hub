/**
 * One-off: print Thaqalayn API bookIds matching patterns (run: node scripts/ingest/jafri/discover-api-books.mjs)
 */
const url = "https://www.thaqalayn-api.net/api/v2/allbooks";
const res = await fetch(url);
const data = await res.json();
const needles = [/tahdhib/i, /istibs/i, /ahkam/i, /tusi.*volume/i];
const hit = data.filter((b) =>
  needles.some((re) => re.test(b.bookId) || re.test(b.BookName ?? "") || re.test(b.englishName ?? ""))
);
console.log("Matches:", hit.length);
for (const b of hit) {
  console.log(b.bookId, "| vol", b.volume, "|", b.BookName?.slice(0, 50));
}
const allTusi = data.filter((b) => /Volume-\d+-Tusi$/i.test(b.bookId));
console.log("\nAll *-Volume-*-Tusi:", allTusi.length);
for (const b of allTusi) {
  console.log(b.bookId, "vol", b.volume);
}
