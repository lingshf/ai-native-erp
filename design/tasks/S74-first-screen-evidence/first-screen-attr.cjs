// S74 ① (D1276): attribute the first-screen entry chunk to source modules.
// Usage (from the repo root, after `npm install`):
//   cd packages/web; npx vite build --sourcemap --outDir <dir> --emptyOutDir; cd ../..
//   node design/tasks/S74-first-screen-evidence/first-screen-attr.cjs <dir>
// Raw bytes come from the source map; "removal saves" is gzip-9 of the mapped text with and without
// the group (an estimate: the budget figure is bundle-measure's masked gzip-9 of the whole closure).
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const { SourceMapConsumer } = require(require.resolve("source-map-js", { paths: [process.cwd()] }));

const assets = path.join(process.argv[2], "assets");
const html = fs.readFileSync(path.join(process.argv[2], "index.html"), "utf8");
const entry = html.match(/src="\/assets\/(index-[^"]+\.js)"/)[1];
console.log("entry", entry, "modulepreload", (html.match(/modulepreload/g) || []).length);
const code = fs.readFileSync(path.join(assets, entry), "utf8");
const map = new SourceMapConsumer(JSON.parse(fs.readFileSync(path.join(assets, `${entry}.map`), "utf8")));
const lines = code.split("\n");
const segments = [];
map.eachMapping((m) => segments.push(m), null, SourceMapConsumer.GENERATED_ORDER);

const short = (source) =>
  source.replace(/.*node_modules\//, "nm/").replace(/.*packages\//, "");
const group = (file) => {
  if (file.startsWith("nm/")) return file.split("/").slice(0, file.split("/")[1].startsWith("@") ? 3 : 2).join("/");
  return /^web\/src\/ui\/.*labels\.ts$/.test(file) ? "web/src/ui/*labels.ts" : file;
};
const texts = {};
segments.forEach((m, i) => {
  const line = lines[m.generatedLine - 1];
  if (!line) return;
  const next = segments[i + 1];
  const end = next && next.generatedLine === m.generatedLine ? next.generatedColumn : line.length;
  const key = group(short(m.source || "(unmapped)"));
  (texts[key] ||= []).push(line.slice(m.generatedColumn, end));
});
const gz = (s) => zlib.gzipSync(s, { level: 9 }).length;
const joined = Object.fromEntries(Object.entries(texts).map(([k, v]) => [k, v.join("")]));
const all = Object.values(joined).join("");
const full = gz(all);
console.log("entry raw", code.length, "entry gzip-9", gz(code), "mapped gzip-9", full);
console.log("| group | raw B | share | removal saves (gzip-9 B, est.) |");
console.log("| --- | ---: | ---: | ---: |");
for (const [k, s] of Object.entries(joined).sort((a, b) => b[1].length - a[1].length).slice(0, 25)) {
  const rest = Object.entries(joined).filter(([kk]) => kk !== k).map(([, v]) => v).join("");
  console.log(`| ${k} | ${s.length} | ${((100 * s.length) / code.length).toFixed(1)}% | ${full - gz(rest)} |`);
}
