// S81 ④ (D1324): what one new page (MA-38, #1191) adds to the first screen, item by item.
//
// Usage (from the repo root, after `npm ci`, with a clean packages/web):
//   node design/tasks/S81-first-screen-evidence/first-screen-delta.mjs <outDir>
//
// Input:  the checked-out commit (the base) and MA_38, the commit that added the page.
// Method: for each variant, reverse-apply MA_38's diff of the variant's files to the working tree,
//         build @erp/web the way bundle-measure does (`vite build --manifest`) into <outDir>/<label>,
//         then restore the files. A variant's first-screen bytes use scripts/measure's own rules
//         (firstScreenClosure + bytesOf: raw bytes and gzip-9 of the hash-masked text, D432), so
//         "base − variant" is the bytes those items put on the first screen.
// Output: stdout, three markdown sections: the per-variant table, where item f's text lands
//         (first-screen chunk or not) and f's import chain from src/main.tsx.
// The working tree is restored even when a build fails; it never commits anything.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { bytesOf, firstScreenClosure, loadBuild } from "../../../scripts/measure/bundle-graph.mjs";

const MA_38 = "034e64641527d580f28f6a831b19414ec320fb63";
const WEB_SRC = "packages/web/src";
const VITE_BIN = resolve("node_modules/vite/bin/vite.js");
const ENTRY_MODULE = `${WEB_SRC}/main.tsx`;
const F_MODULE = `${WEB_SRC}/ai-interpret/interpret-labels-calculators.ts`;
// A sentence only item f's new file contains; finding it tells which built chunk holds f's text.
const F_MARKER = "发送给 AI：发送两种证券的预期报酬率与标准差";

// The six places task book ④ lists (a–f) and the files MA_38 changed for each.
const ITEMS = {
  a: { what: "navIcons 一条 SVG 路径", files: [`${WEB_SRC}/app/icons.tsx`] },
  b: { what: "lazy-pages 一行 lazy(import)", files: [`${WEB_SRC}/app/lazy-pages.ts`] },
  c: { what: "navigation 一项 { to }", files: [`${WEB_SRC}/app/navigation.ts`] },
  d: { what: "routes 一行 [path, Page.X]", files: [`${WEB_SRC}/app/routes.ts`] },
  e: { what: "labels shell.<page> 中英各一条", files: [`${WEB_SRC}/ui/labels.ts`] },
  f: { what: "✦ 解读文案登记", files: [F_MODULE] },
};
const VARIANTS = [
  ["base", []],
  ...Object.keys(ITEMS).map((item) => [`no-${item}`, [item]]),
  ["no-bd", ["b", "d"]],
  ["no-all", Object.keys(ITEMS)],
];

const git = (args, input) => execFileSync("git", args, { encoding: "utf8", input });
const filesOf = (items) => items.flatMap((item) => ITEMS[item].files);

function assertCleanWeb() {
  const dirty = git(["status", "--porcelain", "--", "packages/web"]).trim();
  if (dirty) throw new Error(`packages/web must be clean before measuring:\n${dirty}`);
}

function revert(items) {
  if (items.length === 0) return;
  git(["apply", "-R"], git(["show", "--format=", MA_38, "--", ...filesOf(items)]));
}

// Same as bundle-measure's `npm run build --workspace @erp/web -- --manifest` (`vite build`), but
// calling Vite's bin directly so no shell is involved.
function build(outDir) {
  const args = [VITE_BIN, "build", "--manifest", "--outDir", outDir, "--emptyOutDir"];
  execFileSync(process.execPath, args, { cwd: "packages/web", stdio: "ignore" });
}

function buildVariant(outRoot, [label, items]) {
  const outDir = join(outRoot, label);
  try {
    revert(items);
    build(outDir);
  } finally {
    if (items.length > 0) git(["checkout", "--", ...filesOf(items)]);
  }
  const variant = loadBuild(outDir);
  return { label, items, variant, bytes: bytesOf(variant, firstScreenClosure(variant)) };
}

function printVariants(results) {
  const base = results[0].bytes;
  console.log("## 变体与首屏字节（base − 变体 = 撤掉的项在首屏的贡献）\n");
  console.log("| 变体 | 撤掉 | 首屏原始 B | 首屏 gzip-9 B | 贡献原始 B | 贡献 gzip-9 B |");
  console.log("| --- | --- | ---: | ---: | ---: | ---: |");
  for (const { label, items, bytes } of results) {
    const removed = items.map((item) => `${item} ${ITEMS[item].what}`).join("；") || "—";
    const row = [bytes.raw, bytes.gzip, base.raw - bytes.raw, base.gzip - bytes.gzip];
    console.log(`| ${label} | ${removed} | ${row.join(" | ")} |`);
  }
  const singles = results.filter(({ items }) => items.length === 1);
  const sum = (key) => singles.reduce((total, { bytes }) => total + base[key] - bytes[key], 0);
  console.log(`\n单项贡献之和：原始 ${sum("raw")} B，gzip-9 ${sum("gzip")} B。\n`);
}

function chunksContaining(variant, text) {
  const assets = join(variant.dir, "assets");
  const files = readdirSync(assets).filter((file) => file.endsWith(".js"));
  return files.filter((file) => readFileSync(join(assets, file), "utf8").includes(text));
}

function printMarker(base) {
  const firstScreen = new Set(
    [...firstScreenClosure(base)].map((key) => base.chunks.get(key).file),
  );
  console.log(`## f 项文案落在哪个 chunk（标记：“${F_MARKER}”）\n`);
  for (const file of chunksContaining(base, F_MARKER)) {
    const where = firstScreen.has(`assets/${file}`) ? "首屏" : "不在首屏";
    console.log(`- assets/${file}：${where}`);
  }
  console.log();
}

// Relative imports of a module, static ones (`import … from`, `export … from`, not `import type`)
// and dynamic ones (`import("…")`). Imports of other packages are outside packages/web/src.
const STATIC_IMPORT = /^\s*(?:import(?!\s+type\b)|export)\b[^;]*?\bfrom\s+"(\.{1,2}\/[^"]+)"/gm;
const DYNAMIC_IMPORT = /\bimport\(\s*"(\.{1,2}\/[^"]+)"\s*\)/g;

function importsOf(module) {
  const source = readFileSync(module, "utf8");
  const edges = (pattern, dynamic) =>
    [...source.matchAll(pattern)].map((match) => ({
      to: relative(".", resolve(dirname(module), match[1])).replaceAll("\\", "/"),
      dynamic,
    }));
  return [...edges(STATIC_IMPORT, false), ...edges(DYNAMIC_IMPORT, true)].filter((edge) =>
    existsSync(edge.to),
  );
}

// 0-1 BFS: the import chain from `from` to `to` with the fewest dynamic hops. No dynamic hop
// means `to` is in the entry's static closure (the first screen); otherwise the chain shows
// where it becomes lazy.
function importChain(from, to) {
  const best = new Map([[from, { dynamicHops: 0, previous: null, dynamic: false }]]);
  const queue = [from];
  while (queue.length > 0) {
    const module = queue.shift();
    for (const edge of importsOf(module)) {
      const dynamicHops = best.get(module).dynamicHops + (edge.dynamic ? 1 : 0);
      if (best.has(edge.to) && best.get(edge.to).dynamicHops <= dynamicHops) continue;
      best.set(edge.to, { dynamicHops, previous: module, dynamic: edge.dynamic });
      if (edge.dynamic) queue.push(edge.to);
      else queue.unshift(edge.to);
    }
  }
  const chain = [];
  for (let module = to; module; module = best.get(module).previous) {
    chain.unshift({ module, dynamic: best.get(module).dynamic });
  }
  return { dynamicHops: best.get(to).dynamicHops, chain };
}

function printChain() {
  const { dynamicHops, chain } = importChain(ENTRY_MODULE, F_MODULE);
  console.log(`## f 项导入链（${ENTRY_MODULE} → ${F_MODULE}，动态导入 ${dynamicHops} 跳）\n`);
  for (const { module, dynamic } of chain) {
    console.log(`- ${dynamic ? "import(…) 动态 → " : ""}${module.replace(`${WEB_SRC}/`, "")}`);
  }
}

const outRoot = process.argv[2];
if (!outRoot) throw new Error("usage: first-screen-delta.mjs <outDir>");
assertCleanWeb();
console.log(`测量提交 ${git(["rev-parse", "HEAD"]).trim()}；MA-38 ${MA_38}\n`);
const results = VARIANTS.map((variant) => buildVariant(resolve(outRoot), variant));
printVariants(results);
printMarker(results[0].variant);
printChain();
