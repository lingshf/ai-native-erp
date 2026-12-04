// FX-11 acceptance 3: the items and cash runs at D match the snapshot generated on base 499a0ff —
// preview, receipt, fingerprint and every row a run writes, all business fields kept. The ledger
// (support/fx-revaluation-golden.ts) is built in date order: posted items and July actions, a July
// run, its cancel and a rerun, August settlements and an apply, then D. Nothing is dated after D.
// Placeholders: none. Every id comes from the injected tools or a fixed command id.
// Regenerate only on the base: set FX_GOLDEN_WRITE=1, run this file, then `npx biome format --write`.
import { readFileSync, writeFileSync } from "node:fs";
import {
  FxRevaluationService,
  type FxRevaluationScope,
  JournalService,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import {
  fixedTools,
  goldenLedger,
  runRows,
  SEEDED_ITEMS,
  seedGoldenTemplate,
} from "./support/fx-revaluation-golden.ts";
import { fxRevaluationSteps } from "./support/fx-revaluation-steps.ts";
import { company } from "./support/fx-trade-fixture.ts";
import { useInventoryLedger } from "./support/inventory-ledger.ts";
import { withReadonly } from "./support/trade-ledger.ts";

const GOLDEN = new URL("./fixtures/fx-revaluation-golden.json", import.meta.url);
const D = "2026-08-31";
const env = useInventoryLedger("erp-fx11-equivalence", seedGoldenTemplate);
const steps = fxRevaluationSteps(env);
const ledger = goldenLedger(env, steps);

describe("FX-11 revaluation equivalence (acceptance 3)", () => {
  it("previews and confirms the items and cash runs at D exactly as the base did", async () => {
    const tools = fixedTools();
    const service = new FxRevaluationService(
      env.store,
      new JournalService(env.store, tools),
      tools,
    );
    async function revalue(scope: FxRevaluationScope, revaluationDate: string) {
      const request = { company, scope, revaluationDate };
      const preview = await service.preview(request);
      const receipt = await service.confirm({ ...request, fingerprint: preview.fingerprint });
      return { preview, receipt };
    }
    await steps.saveSettings(1, "2026-07-01");
    await steps.useCash("REC", "1010");
    await steps.addRate({
      type: "spot",
      currency: "JPY",
      validFrom: "2026-07-15",
      rate: "0.6",
      factor: 100,
    });
    const items = await ledger.postItems();
    await ledger.seedItems();
    await ledger.julyActions(items);
    await steps.closing("2026-07-31", "0.92");
    await steps.closing("2026-07-31", "0.62", "JPY");
    const prior = await revalue("items", "2026-07-31");
    const cancel = { company, runId: prior.receipt.runId as string, accountingDate: "2026-07-31" };
    const { fingerprint } = await service.previewCancel(cancel);
    await service.confirmCancel({ ...cancel, fingerprint });
    await revalue("items", "2026-07-31");
    await ledger.augustActivity(items);
    await steps.closing(D, "0.95");
    // JPY stays at 0.62: July items revalued then are zero-delta objects at D.
    await steps.closing(D, "0.62", "JPY");
    async function snapshot(scope: FxRevaluationScope) {
      const { preview, receipt } = await revalue(scope, D);
      const runId = receipt.runId as string;
      return {
        preview,
        receipt,
        rows: await withReadonly(env.ledger.filename, (raw) => runRows(raw, runId)),
      };
    }
    const actual = JSON.parse(
      JSON.stringify({ items: await snapshot("items"), cash: await snapshot("cash") }),
    );
    expect(actual.items.preview.objectCount).toBeGreaterThan(SEEDED_ITEMS);
    expect(actual.items.receipt.journalIds).toHaveLength(2);
    if (process.env.FX_GOLDEN_WRITE === "1") writeFileSync(GOLDEN, `${JSON.stringify(actual)}\n`);
    // FX-13b (D828): the base had no preview pages; its golden stays as generated, and each
    // preview's cursor is checked against its own objects instead.
    const cursors = { items: actual.items.preview.objects.at(-1).objectId, cash: null };
    for (const scope of ["items", "cash"] as const) {
      expect(actual[scope].preview.nextCursor, scope).toBe(cursors[scope]);
      delete actual[scope].preview.nextCursor;
    }
    expect(actual).toEqual(JSON.parse(readFileSync(GOLDEN, "utf8")));
  });
});
