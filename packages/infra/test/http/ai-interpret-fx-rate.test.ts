import { interpretInstruction } from "@erp/core/application";
import { expect, it } from "vitest";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  FX_NOTE,
  FX_RECORDED_AT,
  addRates,
  fxRateBody,
  fxRateContexts,
  seedFxRates,
} from "../support/ai-interpret-fx-rate.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";
import { useCostingAi } from "../support/costing-posting-ai.ts";

// AI-28 `fxRate` (D1105) AC1, AC2: the request contract, the row read by key, the page's shown
// status checked against the day's highest version, and the whitelist, key by key.
const start = useCostingAi();
type Started = Awaited<ReturnType<typeof start>>;

async function seeded(mode?: "demo" | "copilot") {
  const started = await start(mode);
  await seedFxRates(started.target);
  return started;
}
async function sentFor({ target, adapter }: Started, scope: object) {
  await askInterpret(target, fxRateBody(scope));
  return adapter.calls.at(-1)?.context;
}
const gapRow = {
  type: "closing",
  currency: "JPY",
  effectiveDate: "2026-03-31",
  rateE8: 530_000_000n,
  factor: 100n,
  note: "",
  recordedAt: FX_RECORDED_AT,
} as const;
const status = async ({ target }: Started, scope: object) =>
  (await target.send("interpret", fxRateBody(scope))).status;

for (const mode of ["demo", "copilot"] as const)
  it(`${mode} AC1: a corrected spot row sends the whitelist only, never the note or time`, async () => {
    const started = await seeded(mode);
    const { target, adapter } = started;
    await expectNoWritesTo(target.filename, async () => {
      const result = await askInterpret(target, fxRateBody());
      expect(result).toMatchObject({ status: "answer" });
      if (mode === "demo" && result.status === "answer")
        expect(result.text).toContain("100 JPY 折合 5.00000000 CNY");
    });
    const call = adapter.calls.at(-1);
    expect(call?.instruction).toBe(interpretInstruction(true, "fxRate"));
    expect(call?.context).toStrictEqual(fxRateContexts.correctedSpot);
    if ("sent" in adapter) expect(adapter.sent()).toEqual(call);
    const sent = JSON.stringify(call?.context);
    for (const hidden of [FX_NOTE, FX_RECORDED_AT, "Synthetic"]) expect(sent).not.toContain(hidden);
  }, 60_000);

it("AC1: an uncorrected row and a closing row without a previous day", async () => {
  const started = await seeded();
  expect(await sentFor(started, { version: 2, correctedByShown: null })).toStrictEqual(
    fxRateContexts.currentSpot,
  );
  const closing = { type: "closing", currency: "USD", validFrom: "2026-03-31", version: 1 };
  expect(await sentFor(started, { ...closing, correctedByShown: null })).toStrictEqual(
    fxRateContexts.firstClosing,
  );
});

it("AC2: 400 for a malformed key or an extra field, no AI", async () => {
  const started = await seeded();
  for (const scope of [
    { type: "average" },
    { currency: "jpy" },
    { validFrom: "2026-3-10" },
    { version: 0 },
    { version: 1.5 },
    { correctedByShown: 1 },
    { correctedByShown: undefined },
    { note: "x" },
  ])
    expect(await status(started, scope), JSON.stringify(scope)).toBe(400);
  expect(started.adapter.calls).toEqual([]);
});

it("AC2: 404 for a missing version 1 or a missing middle version, no AI", async () => {
  const started = await seeded();
  const { target, adapter } = started;
  await addRates(target, [
    { type: "spot", currency: "JPY", validFrom: "2026-03-20", rate: "5.2", factor: 100 },
  ]);
  const day = (validFrom: string, version: number) => ({ validFrom, version });
  expect(await status(started, { ...day("2026-03-11", 1), correctedByShown: null })).toBe(404);
  expect(await status(started, { ...day("2026-03-10", 3), correctedByShown: null })).toBe(404);
  // Versions 1 and 3 stored directly: the read after version 1 finds 3, which is not version 2.
  await target.store.write(async (repo) => {
    for (const version of [1, 3]) await repo.insertFxRate("AI", { ...gapRow, version });
    await repo.insertFxRate("AI", { ...gapRow, effectiveDate: "2026-03-30", version: 2 });
  });
  const first = { type: "closing", ...day("2026-03-30", 1), correctedByShown: 2 };
  expect(await status(started, first)).toBe(404);
  const middle = { type: "closing", ...day("2026-03-31", 2), correctedByShown: 3 };
  expect(await status(started, middle)).toBe(404);
  expect(await status(started, { currency: "EUR" })).toBe(404);
  expect(adapter.calls).toEqual([]);
});

it("AC2: 409 when the shown status is not the day's highest version, no AI", async () => {
  const started = await seeded();
  const { target, adapter } = started;
  // The page shows v2 as current, but v3 was added later (it may be on a page not yet loaded).
  await addRates(target, [
    { type: "spot", currency: "JPY", validFrom: "2026-03-10", rate: "5.2", factor: 100 },
  ]);
  expect(await status(started, { version: 2, correctedByShown: null })).toBe(409);
  expect(await status(started, { version: 1, correctedByShown: 2 })).toBe(409);
  expect(await status(started, { version: 1, correctedByShown: 4 })).toBe(409);
  expect(adapter.calls).toEqual([]);
  expect(await status(started, { version: 1, correctedByShown: 3 })).toBe(200);
});
