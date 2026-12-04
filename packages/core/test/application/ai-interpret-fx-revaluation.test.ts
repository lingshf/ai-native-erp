// AI-12 (D894): the fxRevaluation context's previous run is the scope's last original run before
// this one that is not cancelled.
import { afterEach, describe, expect, it } from "vitest";
import { FxService } from "../../src/application/index.ts";
import { readFxRevaluationContext } from "../../src/application/ai-interpret-scopes/fx-revaluation.ts";
import { aiHttpFixture } from "../../../infra/test/support/ai-http.ts";
import {
  cancelRevaluation,
  interpretTaxFxBody,
  revalueItems,
  seedFxHandFixture,
} from "../../../infra/test/support/ai-interpret-tax-fx.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

/** January's hand-fixture run, then February revalued at 7.30 (USD AR +100.00, AP −40.00). */
async function januaryAndFebruary(cancelJanuary: boolean) {
  fixture = await aiHttpFixture({ complete: async () => "unused" }, "copilot");
  const january = await seedFxHandFixture(fixture);
  if (cancelJanuary) await cancelRevaluation(fixture, january, "2026-02-01");
  const rate = { currency: "USD", type: "closing" as const, rate: "7.3", factor: 1 };
  await new FxService(fixture.store).addRate("AI", { ...rate, validFrom: "2026-02-28" });
  const february = await revalueItems(fixture, "2026-02-28");
  const body = interpretTaxFxBody({ kind: "fxRevaluation", runId: february }, { month: "2026-02" });
  return fixture.store.read((repo) => readFxRevaluationContext(repo, body as never));
}

describe("readFxRevaluationContext", () => {
  it("compares with the last original run of the scope", async () => {
    const context = await januaryAndFebruary(false);
    expect(context).toMatchObject({
      run: { revaluationDate: "2026-02-28", reversal: false, reverses: null, reversed: false },
      objectCount: 2,
      gain: "100.00",
      loss: "40.00",
      currencies: [{ currency: "USD", lineCount: 2, rateE8: 730_000_000 }],
    });
    expect(context.previousRun).toEqual({
      revaluationDate: "2026-01-31",
      gain: "100.00",
      loss: "40.00",
    });
  }, 60_000);

  it("skips a cancelled run", async () => {
    expect((await januaryAndFebruary(true)).previousRun).toBeNull();
  }, 60_000);
});
