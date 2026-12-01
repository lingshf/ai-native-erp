// REFAC-46a acceptance 5 evidence: which source modules end up in the first-screen chunks.
// Evidence only; byte sizes still come from bundle-measure.mjs. Usage: first-screen-probe.mjs <out-dir>
import { relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { firstScreenClosure, loadBuild, sorted } from "./bundle-graph.mjs";

const CONTRACTS = "packages/core/src/contracts/";
const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const webRoot = resolve(repositoryRoot, "packages/web");
const repositoryPath = (id) => relative(repositoryRoot, id.split("?")[0]).split(sep).join("/");

function moduleProbe(modulesByFile) {
  return {
    name: "first-screen-module-probe",
    generateBundle(_, bundle) {
      for (const output of Object.values(bundle)) {
        if (output.type !== "chunk") continue;
        const rendered = Object.entries(output.modules).filter(([, m]) => m.renderedLength > 0);
        modulesByFile.set(
          output.fileName,
          rendered.map(([id]) => repositoryPath(id)),
        );
      }
    },
  };
}

async function probe(outDir) {
  const modulesByFile = new Map();
  await build({
    root: webRoot,
    configFile: resolve(webRoot, "vite.config.ts"),
    logLevel: "warn",
    plugins: [moduleProbe(modulesByFile)],
    build: { outDir, emptyOutDir: true, manifest: true },
  });
  const graph = loadBuild(outDir);
  const files = sorted([...firstScreenClosure(graph)].map((key) => graph.chunks.get(key).file));
  const modules = new Set(files.flatMap((file) => modulesByFile.get(file) ?? []));
  return {
    firstScreenChunks: files,
    contractModules: sorted([...modules].filter((id) => id.startsWith(CONTRACTS))),
  };
}

const [outDir] = process.argv.slice(2);
if (!outDir) {
  console.error("usage: node scripts/measure/first-screen-probe.mjs <out-dir>");
  process.exit(2);
}
console.log(JSON.stringify(await probe(resolve(outDir)), null, 2));
