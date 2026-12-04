// PERF-AGE (D871 AC5, D657): writes the adjacent-upgrade baseline. Run on base 5a4d349 (034) with
// packages/infra/test/support/{trade-ageing-mixed,trade-ageing-trader,trade-projection-oracle}.ts
// copied in unchanged; the oracle there is that base's production projection SQL.
//   node scripts/perf-age-baseline.ts packages/infra/test/fixtures/perf-age-base.json
//   npx biome format --write packages/infra/test/fixtures/perf-age-base.json
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { baselineOf, mixedLedger } from "../packages/infra/test/support/trade-ageing-mixed.ts";

const out = process.argv[2];
if (!out) throw new Error("usage: node scripts/perf-age-baseline.ts <output.json>");
const directory = mkdtempSync(join(tmpdir(), "erp-perf-age-base-"));
try {
  const filename = join(directory, "mixed.sqlite");
  await mixedLedger(filename);
  const base = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  writeFileSync(out, `${JSON.stringify({ base, ...baselineOf(filename) }, null, 2)}\n`);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
