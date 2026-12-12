import { interpretInstruction } from "@erp/core/application";
import type { TradeConfig } from "@erp/core/domain";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  manyDimensions,
  manyTaxCodes,
  seedTradeRows,
  tradeConfigBody,
  tradeRows,
  tradeScope,
} from "../support/ai-interpret-trade-config.ts";

// AI-31 `tradeConfig` (D1167 ① ② ③) AC1–AC3: the whitelist of each kind, key by key; lists cut
// to 20 with the rest counted; the statuses that never reach the AI; and the claims the outbound
// Copilot instruction carries, the part-paid-then-settled qualifier among them.
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});
async function start() {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  await seedTradeRows(fixture);
  return { target: fixture, adapter };
}
type Started = Awaited<ReturnType<typeof start>>;

async function ask({ target, adapter }: Started, row: TradeConfig) {
  await askInterpret(target, tradeConfigBody(tradeScope(row)));
  const call = adapter.calls.at(-1);
  return { context: call?.context as Record<string, unknown>, instruction: call?.instruction };
}
const context = async (started: Started, row: TradeConfig) => (await ask(started, row)).context;

/** The keys every kind shares, then the row's own. */
const sent = (row: TradeConfig, own: object) => ({
  scope: "tradeConfig",
  teaching: true,
  language: "zh",
  configKind: row.kind,
  code: row.code,
  name: row.data.name,
  active: row.active,
  from: row.data.from,
  to: row.data.to,
  ...own,
});
const twentyDimensions = Object.fromEntries(Object.entries(manyDimensions).slice(0, 20));

it("AC1: sends a party's and a product's whitelist, lists cut to 20 and the rest counted", async () => {
  const started = await start();
  const { party, product } = tradeRows;
  const lists = {
    allowedTaxCodes: manyTaxCodes.slice(0, 20),
    omittedTaxCodes: 5,
    defaultDimensions: twentyDimensions,
    omittedDimensions: 5,
  };
  expect(await context(started, party)).toStrictEqual(
    sent(party, { role: "both", apProfile: "PAY", arProfile: "REC", terms: "N30", ...lists }),
  );
  expect(await context(started, product)).toStrictEqual(
    sent(product, {
      type: "expense",
      expenseAccount: "4000",
      revenueAccount: null,
      inventoryAccount: null,
      cogsAccount: null,
      shrinkageAccount: null,
      overageAccount: null,
      ...lists,
    }),
  );
}, 60_000);

it("AC1: sends a profile's, terms' and tax code's whitelist; rates sorted, cut to 20", async () => {
  const started = await start();
  const { apProfile, terms, taxCode } = tradeRows;
  const { name: _p, from: _pf, to: _pt, ...profileData } = apProfile.data;
  expect(await context(started, apProfile)).toStrictEqual(sent(apProfile, profileData));
  const { name: _t, from: _tf, to: _tt, ...termsData } = terms.data;
  expect(await context(started, terms)).toStrictEqual(sent(terms, termsData));
  const rates = [...taxCode.data.rates]
    .sort((a, b) => a.from.localeCompare(b.from))
    .slice(0, 20)
    .map(({ from, to, ratePercent }) => ({ from, to, ratePercent }));
  expect(await context(started, taxCode)).toStrictEqual(
    sent(taxCode, {
      mode: "ordinary",
      deductiblePercent: "60",
      inputAccount: "1000",
      outputAccount: "2000",
      rates,
      omittedRates: 5,
    }),
  );
}, 60_000);

it("AC1: the serialized context has no revision, company name or referenced name", async () => {
  const started = await start();
  const referencedNames = [
    tradeRows.terms.data.name,
    tradeRows.apProfile.data.name,
    tradeRows.arProfile.data.name,
    tradeRows.taxCode.data.name,
  ];
  for (const row of [tradeRows.party, tradeRows.vendor, tradeRows.product]) {
    const text = JSON.stringify(await context(started, row));
    for (const hidden of ["revision", "Synthetic", "Payables", ...referencedNames])
      expect(text).not.toContain(hidden);
  }
  for (const row of Object.values(tradeRows))
    expect(JSON.stringify(await context(started, row))).not.toMatch(/revision|Synthetic/u);
}, 60_000);

it("AC2: 404 for an unknown company or row, 409 for another revision, 400 for a bad scope, no AI", async () => {
  const { target, adapter } = await start();
  const status = async (request: object) => (await target.send("interpret", request)).status;
  const { terms } = tradeRows;
  expect(await status(tradeConfigBody(tradeScope(terms), "NONE"))).toBe(404);
  expect(await status(tradeConfigBody({ ...tradeScope(terms), code: "NONE" }))).toBe(404);
  expect(await status(tradeConfigBody({ ...tradeScope(terms), configKind: "taxCode" }))).toBe(404);
  expect(await status(tradeConfigBody(tradeScope(terms, 2)))).toBe(409);
  for (const scope of [
    { ...tradeScope(terms), configKind: "dimension" },
    { ...tradeScope(terms), code: "n30" },
    { ...tradeScope(terms), revision: 0 },
    { ...tradeScope(terms), extra: 1 },
  ])
    expect(await status(tradeConfigBody(scope))).toBe(400);
  expect(adapter.calls).toEqual([]);
}, 60_000);

const partPaidThenSettled =
  "an invoice part-paid first and settled later gets no discount on the balance";

it("AC3: the outbound instruction carries the row's claims, and only those", async () => {
  const started = await start();
  const fixed = interpretInstruction(true, "tradeConfig");
  /** The claims after the fixed part: the fixed part names every topic, claims none. */
  const instruction = async (row: TradeConfig) => {
    const outbound = (await ask(started, row)).instruction ?? "";
    expect(outbound.startsWith(`${fixed} Claims allowed for this row: `)).toBe(true);
    return outbound.slice(fixed.length);
  };

  const terms = await instruction(tradeRows.terms);
  expect(terms).toContain("Only an invoice never settled before and cleared in full");
  expect(terms).toContain(partPaidThenSettled);
  expect(terms).toContain("credit notes and other documents never do");
  expect(terms).not.toContain("the part settled may also take the discount");

  const partial = await instruction(tradeRows.partialTerms);
  expect(partial).toContain("the part settled may also take the discount");
  expect(partial).not.toContain(partPaidThenSettled);

  const plain = await instruction(tradeRows.plainTerms);
  expect(plain).toContain("These terms give no cash discount.");
  expect(plain).not.toMatch(/within `discountDays`|may take/u);

  const vendor = await instruction(tradeRows.vendor);
  expect(vendor).toContain("AP posting profile");
  expect(vendor).not.toMatch(/AR posting profile|override/u);
  expect(vendor).toContain("The row is inactive.");
  expect(await instruction(tradeRows.party)).toMatch(/AR posting profile.*override/su);

  const tax = await instruction(tradeRows.taxCode);
  expect(tax).toContain("On purchases only `deductiblePercent`% of the tax is deductible");
  expect(tax).not.toMatch(/every rate is 0|inactive/u);
  const exempt = await instruction(tradeRows.exempt);
  expect(exempt).toContain("every rate is 0");
  expect(exempt).toContain("fully deductible");
}, 60_000);
