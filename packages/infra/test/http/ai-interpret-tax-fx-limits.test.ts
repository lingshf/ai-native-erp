import { errorSchema } from "@erp/core/contracts";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture, holdable } from "../support/ai-http.ts";
import { copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  foreignInvoice,
  interpretTaxFxBody,
  postTaxJournal,
  revalueItems,
  seedFxHandFixture,
  seedFxSettings,
  seedTaxHandFixture,
  seedTaxSettings,
} from "../support/ai-interpret-tax-fx.ts";

// AI-12 (D893, D894) AC1 size limits and AC4 errors: over-limit scopes are invalid without an
// adapter call; months, unknown runs, missing settings, unknown kinds and a busy slot are rejected
// the way the deterministic endpoints reject them.
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

async function start() {
  const recorded = recordingPort(copilotPort("Synthetic interpretation.").port);
  fixture = await aiHttpFixture(recorded.port, "copilot");
  return { target: fixture, recorded };
}

const tooLarge = { status: "invalid", issues: [{ path: [], code: "scope_too_large" }] };
const taxScope = { kind: "taxStatement" };
const fxScope = (runId: string) => ({ kind: "fxRevaluation", runId });
const months = (from: number, count: number) =>
  Array.from({ length: count }, (_, index) => {
    const month = from + index;
    return `${2024 + Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
  });

it("tax: sends the first 12 of 14 earlier periods, and is invalid over 50 groups (AC1)", async () => {
  const { target, recorded } = await start();
  await seedTaxSettings(target);
  const earlier = months(10, 14);
  expect(earlier.at(-1)).toBe("2025-12");
  for (const month of [...earlier, "2026-01"])
    await postTaxJournal(target, "2026-01-05", `${month}-15`, [
      ["1400", 100],
      ["2100", -100],
    ]);
  await askInterpret(target, interpretTaxFxBody(taxScope));
  expect(recorded.calls.at(-1)?.context).toMatchObject({
    earlierPeriods: { first: earlier.slice(0, 12), total: 14 },
  });
  const template = await target.master.account("AI", "2200");
  const codes = Array.from({ length: 50 }, (_, index) => String(2201 + index));
  for (const code of codes) await target.master.saveAccount("AI", { ...template, code }, 0);
  await postTaxJournal(target, "2026-01-06", "2026-01-06", [
    ...codes.map((code) => [code, -100] as const),
    ["2100", 5_000],
  ]);
  const calls = recorded.calls.length;
  expect(await askInterpret(target, interpretTaxFxBody(taxScope))).toEqual(tooLarge);
  expect(recorded.calls).toHaveLength(calls);
}, 60_000);

it("revaluation: is invalid over 20 currencies (AC1)", async () => {
  const { target, recorded } = await start();
  const currencies = Array.from({ length: 21 }, (_, i) => `U${String.fromCharCode(65 + i)}D`);
  const post = await seedFxSettings(target, currencies);
  for (const currency of currencies)
    await post(foreignInvoice("AR", currency, "10.00", "2026-01-10"));
  const runId = await revalueItems(target, "2026-01-31");
  expect(await askInterpret(target, interpretTaxFxBody(fxScope(runId)))).toEqual(tooLarge);
  expect(recorded.calls).toHaveLength(0);
}, 60_000);

const failure = async (response: Response) => {
  const { code, messageKey } = errorSchema.parse(await response.json());
  return { status: response.status, code, messageKey };
};

it("rejects a wrong month, an unknown run or kind like the endpoints (AC4)", async () => {
  const { target, recorded } = await start();
  const runId = await seedFxHandFixture(target);
  const wrongMonth = interpretTaxFxBody(fxScope(runId), { month: "2026-02" });
  expect(await failure(await target.send("interpret", wrongMonth))).toMatchObject({
    status: 400,
    code: "INVALID_REQUEST", // DomainError INVALID_INPUT over HTTP (http/errors.ts)
  });
  const missing = await target.send("interpret", interpretTaxFxBody(fxScope("missing")));
  const lines = await fetch(`${target.base}/api/v1/companies/AI/fx-revaluations/missing/lines`);
  expect(await failure(missing)).toEqual(await failure(lines));
  expect(missing.status).toBe(404);
  const unknown = interpretTaxFxBody({ kind: "taxPayment" });
  expect((await target.send("interpret", unknown)).status).toBe(400);
  expect(recorded.calls).toHaveLength(0);
}, 60_000);

it("fails like the statement preview without tax settings (AC4)", async () => {
  const { target, recorded } = await start();
  const interpreted = await target.send("interpret", interpretTaxFxBody(taxScope));
  const preview = await fetch(`${target.base}/api/v1/tax-settlements/preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ company: "AI", taxPeriod: "2026-01", accountingDate: "2026-01-31" }),
  });
  const expected = await failure(preview);
  expect(expected.status).toBeGreaterThanOrEqual(400);
  expect(await failure(interpreted)).toEqual(expected);
  expect(recorded.calls).toHaveLength(0);
}, 60_000);

it("answers 409 busy while another interpretation holds the slot (AC4)", async () => {
  const slot = holdable(new DemoAiAdapter());
  const demo = await aiHttpFixture(slot.adapter, "demo");
  fixture = demo;
  const post = await seedTaxHandFixture(demo);
  const runId = await seedFxHandFixture(demo, post);
  const running = slot.holdNext();
  const held = demo.send("interpret", interpretTaxFxBody(taxScope));
  await running;
  const busy = await demo.send("interpret", interpretTaxFxBody(fxScope(runId)));
  expect(await failure(busy)).toMatchObject({ status: 409, messageKey: "api.error.ai.busy" });
  slot.release();
  expect((await held).status).toBe(200);
}, 60_000);
