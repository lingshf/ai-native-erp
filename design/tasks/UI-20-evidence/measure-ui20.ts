// UI-20 (D1257) evidence: the GET /api/v1/demo/textbook samples as served at the base commit, their
// references, and the response size. Run: node design/tasks/UI-20-evidence/measure-ui20.ts
import { textbookCatalogue, textbooks } from "../../../packages/core/src/textbook/index.ts";

const bookTitle = (id: string) => textbooks.find((book) => book.id === id)?.title ?? id;
const samples = textbookCatalogue.map((s) => ({
  id: s.id,
  title: s.title,
  month: s.month,
  kind: s.kind,
  route: s.route,
  ...(s.view && { view: s.view }),
  steps: s.steps.length,
  references: s.references.map(({ book, chapters }) => ({ book: bookTitle(book), chapters })),
}));
const bytes = (v: unknown) => Buffer.byteLength(JSON.stringify(v), "utf8");
const fa = samples.filter((s) => s.id.startsWith("FA-")).length;
const ma = samples.filter((s) => s.id.startsWith("MA-")).length;
console.log(`samples ${samples.length} (FA ${fa}, MA ${ma})`);
for (const s of samples)
  console.log(
    `${s.id}\t${bytes(s)}\t${s.references.map((r) => `${r.book}: ${r.chapters.join("; ")}`).join(" | ")}`,
  );
const sampleBytes = samples.map(bytes);
const total = bytes(samples);
console.log(`samples array bytes ${total}; mean ${(total / samples.length).toFixed(1)}; max ${Math.max(...sampleBytes)}`);
const books = new Map<string, number>();
for (const s of samples) for (const r of s.references) books.set(r.book, (books.get(r.book) ?? 0) + 1);
console.log("books:", [...books].map(([b, n]) => `${b}=${n}`).join(", "));
console.log("refs per sample:", [...new Set(samples.map((s) => s.references.length))].join(","));
// Hosts: 200 (textbookHostLimit), each "TB" + 3 digits, hosting the largest hosted list.
const hosted = new Map<string, string[]>();
for (const s of textbookCatalogue) if (s.host) hosted.set(s.host, [...(hosted.get(s.host) ?? []), s.id]);
for (const [h, ids] of hosted) console.log(`host ${h}: ${ids.length} ${ids.join(",")}`);
const widest = [...hosted.values()].sort((a, b) => b.length - a.length)[0] ?? [];
const hosts = Array.from({ length: 200 }, (_, i) => ({ company: `TB${String(i + 100)}`, samples: widest, legacy: false }));
console.log(`hosts worst-case bytes ${bytes(hosts)}`);
console.log(`response worst-case bytes ${bytes({ samples, hosts })}`);

// The proposed grouping (UI-20 §3), on the served titles: section = id prefix (FA, then MA); chapter =
// the first chapter of the first reference whose book title starts with the section's preferred
// title, else the other one, else the first reference; none -> "其他". Groups in first-appearance order.
const preferred = { FA: ["《会计》", "《财务成本管理》"], MA: ["《财务成本管理》", "《会计》"] } as const;
const chapterNumber = /^第\s*[0-9〇一二三四五六七八九十百]+\s*章\s*/u;
const trailingNote = /（[^（）]*）$/u;
const chapterKey = (c: string) => c.replace(chapterNumber, "").replace(trailingNote, "").trim();
let groupCount = 0;
for (const section of ["FA", "MA"] as const) {
  const groups = new Map<string, string[]>();
  for (const s of samples.filter((x) => x.id.startsWith(`${section}-`))) {
    const ref =
      preferred[section].map((t) => s.references.find((r) => r.book.startsWith(t))).find(Boolean) ??
      s.references[0];
    const key = ref?.chapters[0] ? chapterKey(ref.chapters[0]) : "其他";
    groups.set(key, [...(groups.get(key) ?? []), s.id]);
  }
  groupCount += groups.size;
  console.log(`section ${section}: ${groups.size} groups`);
  for (const [k, v] of groups) console.log(`  ${k}: ${v.join(", ")}`);
}
console.log(`groups total ${groupCount}; table rows = 1 header + 2 sections + ${groupCount} groups + ${samples.length} samples = ${1 + 2 + groupCount + samples.length}`);
// Worst case at the proposed cap 100: 100 samples of the largest served size, 200 hosts x 20 ids of 5 chars.
const largest = samples[sampleBytes.indexOf(Math.max(...sampleBytes))];
const cap = 100;
const capSamples = Array.from({ length: cap }, () => largest);
const capHosts = Array.from({ length: 200 }, (_, i) => ({
  company: `TB${String(i + 100)}`,
  samples: Array.from({ length: 20 }, (_, j) => `FA-${String(j + 10)}`),
  legacy: false,
}));
console.log(`cap ${cap}: samples ${bytes(capSamples)} + hosts ${bytes(capHosts)} -> response ${bytes({ samples: capSamples, hosts: capHosts })}`);
