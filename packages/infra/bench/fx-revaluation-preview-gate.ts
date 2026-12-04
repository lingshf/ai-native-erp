// FX-13b (D878): a standalone F4 items revaluation preview runner for the D873 relative gate. The
// full FX bench takes about 13 min a run, so an ABAB round of 12 runs exceeds 1 h. Base and head
// run this same file on the same fixture bytes: `prepare` builds FX-10a's and F4's fixture once
// under artifacts/ci/fx-gate; each `measure` copies it, starts production HTTP, times 4 warmups and
// 24 previews on D₁…D₂₈ exactly as fx-revaluation-bench.ts does, and prints the scenario as JSON.
import assert from "node:assert/strict";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { fxRevaluationPreviewSchema } from "@erp/core/contracts";
import { COMPANY, generateFxFixture } from "./fx-fixture.ts";
import {
  type RevaluationSeed,
  closingDays,
  expectedGainMinor,
  revaluationLoad,
  seedFxRevaluation,
} from "./fx-revaluation-fixture.ts";
import { measure } from "./tax.ts";
import { startProduction } from "./trade-http.ts";

const PREVIEW_PATH = `/api/v1/companies/${COMPANY}/fx-revaluations/preview`;
const BUDGET_MS = 2_000;
const directory = resolve("artifacts", "ci", "fx-gate");
const fixture = join(directory, "fixture.sqlite");
const seedFile = join(directory, "seed.json");

/** Builds the fixture once, untimed; the seed is kept for the previews' gain checks. */
async function prepare() {
  await rm(directory, { recursive: true, force: true });
  await mkdir(directory, { recursive: true });
  await generateFxFixture(fixture);
  await writeFile(seedFile, JSON.stringify(await seedFxRevaluation(fixture)));
}

/** One repetition on a fresh copy of the fixture; previews write nothing. */
async function measureOnce() {
  const seed = JSON.parse(await readFile(seedFile, "utf8")) as RevaluationSeed;
  const copy = await mkdtemp(join(directory, "run-"));
  const filename = join(copy, "fx.sqlite");
  await copyFile(fixture, filename);
  const server = await startProduction(filename);
  try {
    let day = 0;
    const preview = async () => {
      const dayIndex = day++;
      const command = { scope: "items", revaluationDate: closingDays[dayIndex] as string };
      const result = await server.http(PREVIEW_PATH, fxRevaluationPreviewSchema, command);
      assert.equal(result.value.objectCount, revaluationLoad.items);
      assert.equal(result.value.summary.gainMinor, expectedGainMinor(seed, dayIndex));
      return result;
    };
    const scenario = await measure(
      "F4-items-revaluation-preview-100k",
      PREVIEW_PATH,
      BUDGET_MS,
      preview,
      "none: preview writes nothing",
    );
    console.info(`FX-GATE ${JSON.stringify({ p95Ms: scenario.p95Ms, rawMs: scenario.rawMs })}`);
  } finally {
    await server.close();
    await rm(copy, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  if (mode === "prepare") await prepare();
  else if (mode === "measure") await measureOnce();
  else throw new Error("usage: fx-revaluation-preview-gate.ts prepare|measure");
}
