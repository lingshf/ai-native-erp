import { interpretInstruction } from "@erp/core/application";
import {
  fxRevaluationLinePageSchema,
  fxRevaluationRunPageSchema,
  taxStatementPreviewSchema,
} from "@erp/core/contracts";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { copilotPort, recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  cancelRevaluation,
  interpretTaxFxBody,
  parties,
  seedFxHandFixture,
  seedTaxHandFixture,
} from "../support/ai-interpret-tax-fx.ts";
import { expectNoWritesTo, trackSqliteConnections } from "../support/company-db-snapshot.ts";

// AI-12 (AI epic §2.1 AI-12 rows, D893, D894) ACs 1, 2, 3, 5 and 6 on the task book's hand
// fixtures; the constants below are hand-computed, never read from the code under test.
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
let tracking: { stop(): void } | undefined;
afterEach(async () => {
  await fixture?.close();
  tracking?.stop();
  fixture = tracking = undefined;
});

async function start(provider: "demo" | "copilot") {
  tracking = trackSqliteConnections();
  const copilot = copilotPort("Synthetic interpretation.");
  const recorded = recordingPort(provider === "demo" ? new DemoAiAdapter() : copilot.port);
  fixture = await aiHttpFixture(recorded.port, provider);
  return { target: fixture, recorded, copilot };
}

const header = { teaching: false, language: "zh", month: "2026-01", currency: "CNY" };
const taxContext = {
  scope: "taxStatement",
  ...header,
  status: "unsettled",
  outputTax: "1300.00",
  inputTax: "520.00",
  amount: "780.00",
  creditOffset: "650.00",
  payableAfter: "130.00",
  groups: [
    { account: "1400", name: "Control 1400", net: "520.00", detailCount: 1 },
    { account: "2200", name: "Control 2200", net: "-1300.00", detailCount: 1 },
  ],
  earlierPeriods: { first: [], total: 0 },
  legacy: { count: 0, net: "0.00" },
  position: { payable: "0.00", creditBatches: 1, creditTotal: "650.00" },
  previousStatement: { taxPeriod: "2025-12", amount: "-650.00" },
};
const usd = { currency: "USD", lineCount: 2, rateE8: 720_000_000, factor: 1 };
const rate = { ...usd, validFrom: "2026-01-31", version: 1 };
const fxContext = (reversal: boolean) => ({
  scope: "fxRevaluation",
  ...header,
  run: {
    scope: "items",
    revaluationDate: "2026-01-31",
    accountingDate: reversal ? "2026-02-01" : "2026-01-31",
    reversal,
    reverses: reversal ? "2026-01-31" : null,
    reversed: !reversal,
  },
  objectCount: 2,
  gain: reversal ? "-100.00" : "100.00",
  loss: reversal ? "-40.00" : "40.00",
  currencies: [
    { ...rate, gain: reversal ? "-100.00" : "100.00", loss: reversal ? "-40.00" : "40.00" },
  ],
  previousRun: null,
});
const taxScope = { kind: "taxStatement" };
const fxScope = (runId: string) => ({ kind: "fxRevaluation", runId });

/** The original run and its cancel (dated 2026-02-01) over the revaluation hand fixture. */
async function revaluedAndCancelled(
  target: Fixture,
  seeded?: Parameters<typeof seedFxHandFixture>[1],
) {
  const original = await seedFxHandFixture(target, seeded);
  return { original, cancel: await cancelRevaluation(target, original, "2026-02-01") };
}

const sentFor = (kind: "taxStatement" | "fxRevaluation", context: object) => ({
  mode: "interpret",
  prompt: "",
  instruction: interpretInstruction(false, kind),
  context,
});

function expectNoParties(payload: unknown) {
  const serialized = JSON.stringify(payload);
  for (const party of parties) expect(serialized).not.toContain(`"${party}"`);
  for (const key of ["fingerprint", "lines", "dimensions", "eventId", "objectId", "runId"])
    expect(serialized).not.toContain(`"${key}"`);
}

it("tax: sends exactly the §2.1 keys with the hand constants, without writing (AC1, AC2, AC6)", async () => {
  const { target, recorded, copilot } = await start("copilot");
  await seedTaxHandFixture(target);
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, interpretTaxFxBody(taxScope));
    expect(answer).toMatchObject({ status: "answer" });
  });
  const sent = sentFor("taxStatement", taxContext);
  expect(recorded.calls.at(-1)).toEqual(sent);
  expect(copilot.payload()).toEqual(sent);
  expectNoParties(copilot.payload());
}, 60_000);

it("revaluation: original and cancel runs, gain and loss apart and negated (AC1, AC2, AC6)", async () => {
  const { target, recorded, copilot } = await start("copilot");
  const { original, cancel } = await revaluedAndCancelled(target);
  for (const [runId, reversal] of [
    [original, false],
    [cancel, true],
  ] as const) {
    await expectNoWritesTo(target.filename, async () => {
      expect(await askInterpret(target, interpretTaxFxBody(fxScope(runId)))).toMatchObject({
        status: "answer",
      });
    });
    const sent = sentFor("fxRevaluation", fxContext(reversal));
    expect(recorded.calls.at(-1)).toEqual(sent);
    expect(copilot.payload()).toEqual(sent);
    expectNoParties(copilot.payload());
  }
}, 60_000);

const getJson = async (target: Fixture, path: string) => {
  const response = await fetch(`${target.base}${path}`);
  expect(response.status, path).toBe(200);
  return response.json();
};
const minor = (value: string) => Math.round(Number(value) * 100);

it("tax: equals the statement preview on the period's last day (AC3)", async () => {
  const { target, recorded } = await start("copilot");
  await seedTaxHandFixture(target);
  await askInterpret(target, interpretTaxFxBody(taxScope));
  const context = recorded.calls.at(-1)?.context as typeof taxContext;
  const response = await fetch(`${target.base}/api/v1/tax-settlements/preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ company: "AI", taxPeriod: "2026-01", accountingDate: "2026-01-31" }),
  });
  expect(response.status).toBe(200);
  const preview = taxStatementPreviewSchema.parse(await response.json());
  expect({
    outputMinor: minor(context.outputTax),
    inputMinor: minor(context.inputTax),
    amountMinor: minor(context.amount),
    creditOffsetMinor: minor(context.creditOffset),
    payableAfterMinor: minor(context.payableAfter),
    groups: context.groups.map(({ account, net }) => ({ account, netMinor: minor(net) })),
  }).toEqual({
    outputMinor: preview.outputMinor,
    inputMinor: preview.inputMinor,
    amountMinor: preview.amountMinor,
    creditOffsetMinor: preview.creditOffsetMinor,
    payableAfterMinor: preview.payableAfterMinor,
    groups: preview.groups.map(({ account, netMinor }) => ({ account, netMinor })),
  });
}, 60_000);

it("revaluation: equals the run list, and the line count the original run's lines (AC3)", async () => {
  const { target, recorded } = await start("copilot");
  const { original, cancel } = await revaluedAndCancelled(target);
  const base = "/api/v1/companies/AI/fx-revaluations";
  const runs = fxRevaluationRunPageSchema.parse(await getJson(target, `${base}?limit=100`)).items;
  const linesOf = async (runId: string) =>
    fxRevaluationLinePageSchema.parse(await getJson(target, `${base}/${runId}/lines?limit=500`))
      .items.length;
  expect(await linesOf(cancel)).toBe(0);
  for (const runId of [original, cancel]) {
    await askInterpret(target, interpretTaxFxBody(fxScope(runId)));
    const context = recorded.calls.at(-1)?.context as ReturnType<typeof fxContext>;
    const listed = runs.find((run) => run.runId === runId);
    expect({
      objectCount: context.objectCount,
      gainMinor: minor(context.gain),
      lossMinor: minor(context.loss),
    }).toEqual({
      objectCount: listed?.objectCount,
      gainMinor: listed?.gainMinor,
      lossMinor: listed?.lossMinor,
    });
    const lineCount = context.currencies.reduce((sum, row) => sum + row.lineCount, 0);
    expect(lineCount).toBe(await linesOf(original));
  }
}, 60_000);

const demoCases = {
  zh: { reversal: "冲销", principles: "会计原理" },
  en: { reversal: "reversal", principles: "Accounting principles" },
} as const;

for (const language of ["zh", "en"] as const)
  it(`demo (${language}) cites the context's amounts, teaching only when on (AC5)`, async () => {
    const { target } = await start("demo");
    const post = await seedTaxHandFixture(target);
    const { reversal, principles } = demoCases[language];
    const ask = async (scope: object, teaching: boolean) => {
      const answer = await askInterpret(target, interpretTaxFxBody(scope, { language, teaching }));
      if (answer.status !== "answer") throw new Error(`${JSON.stringify(scope)} not answered`);
      return answer.text;
    };
    const tax = await ask(taxScope, true);
    for (const amount of ["780.00", "650.00", "130.00", principles]) expect(tax).toContain(amount);
    expect(await ask(taxScope, false)).not.toContain(principles);
    const { original, cancel } = await revaluedAndCancelled(target, post);
    const fx = await ask(fxScope(original), false);
    for (const amount of ["100.00", "40.00", "7.20"]) expect(fx).toContain(amount);
    expect(fx).not.toContain(principles);
    expect(fx).not.toContain(reversal);
    expect(await ask(fxScope(cancel), false)).toContain(reversal);
  }, 60_000);
