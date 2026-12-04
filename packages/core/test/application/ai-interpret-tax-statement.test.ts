// AI-12 (D893): the read extracted from planStatement returns what the statement preview plans
// from, and the taxStatement context is built from it with the period end as accounting date.
import { describe, expect, it } from "vitest";
import {
  addManyTaxAccounts,
  company,
  inputTax,
  outputTax,
  settlementAccount,
  useTaxSettlementApp,
} from "../../../infra/test/support/tax-settlement-app.ts";
import {
  readTaxStatementContext,
  TAX_STATEMENT_MAX_ACCOUNTS,
} from "../../src/application/ai-interpret-scopes/tax-statement.ts";
import { readStatement } from "../../src/application/tax-settlement-actions.ts";

const app = useTaxSettlementApp();
const request = (month: string) => ({
  company,
  month,
  scope: { kind: "taxStatement" as const },
  teaching: false,
  language: "en" as const,
});

/** June input 300 left unsettled; July output 1,200 and input 800. */
async function postJuneAndJuly() {
  await app().configure();
  await app().purchase("2026-06-10", 300);
  await app().sale("2026-07-10", 1200);
  await app().purchase("2026-07-20", 800);
}

describe("readStatement", () => {
  it("reads the groups, totals, earlier periods and legacy the preview plans from", async () => {
    await postJuneAndJuly();
    const preview = await app().tax.previewStatement({
      company,
      taxPeriod: "2026-07",
      accountingDate: "2026-07-31",
    });
    const reading = await app().store.read((repo) =>
      readStatement(repo, company, settlementAccount, "2026-07"),
    );
    expect(reading.details).toHaveLength(2);
    expect({
      groups: reading.plan.groups.map(({ account, netMinor, details }) => ({
        account,
        netMinor,
        detailCount: details.length,
      })),
      inputMinor: reading.plan.inputMinor,
      outputMinor: reading.plan.outputMinor,
      amountMinor: reading.plan.amountMinor,
      earlierPeriods: reading.earlierPeriods,
      legacy: reading.legacy,
    }).toEqual({
      groups: preview.groups.map(({ account, netMinor, detailCount }) => ({
        account,
        netMinor,
        detailCount,
      })),
      inputMinor: preview.inputMinor,
      outputMinor: preview.outputMinor,
      amountMinor: preview.amountMinor,
      earlierPeriods: ["2026-06"],
      legacy: preview.legacy,
    });
    expect(preview.earlierPeriods).toEqual(["2026-06"]);
  });
});

describe("readTaxStatementContext", () => {
  it("offsets June's credit in July and reports a settled period with its statement", async () => {
    await postJuneAndJuly();
    await app().settle("2026-06", "2026-06-30");
    const july = await app().store.read((repo) =>
      readTaxStatementContext(repo, request("2026-07")),
    );
    expect(july).toMatchObject({
      status: "unsettled",
      outputTax: "12.00",
      inputTax: "8.00",
      amount: "4.00",
      creditOffset: "3.00",
      payableAfter: "1.00",
      groups: [
        { account: inputTax, net: "8.00", detailCount: 1 },
        { account: outputTax, net: "-12.00", detailCount: 1 },
      ],
      earlierPeriods: { first: [], total: 0 },
      position: { payable: "0.00", creditBatches: 1, creditTotal: "3.00" },
      previousStatement: { taxPeriod: "2026-06", amount: "-3.00" },
    });
    const june = await app().store.read((repo) =>
      readTaxStatementContext(repo, request("2026-06")),
    );
    expect(june).toMatchObject({ status: "settled", amount: "0.00", groups: [] });
    expect(june.previousStatement).toBeNull();
  });

  it("reads the account names in one batch, and none over the account limit", async () => {
    await postJuneAndJuly();
    const read = () =>
      app().store.read(async (repo) => {
        const calls = { account: 0, accountsByCodes: 0 };
        const counted = new Proxy(repo, {
          get(target, key, receiver) {
            if (key === "account" || key === "accountsByCodes") calls[key] += 1;
            return Reflect.get(target, key, receiver);
          },
        });
        const context = await readTaxStatementContext(counted, request("2026-07"));
        return { context, calls };
      });
    const july = await read();
    expect(july.context.groups.map(({ account, name }) => ({ account, name }))).toEqual([
      { account: inputTax, name: expect.stringMatching(/\S/) },
      { account: outputTax, name: expect.stringMatching(/\S/) },
    ]);
    expect(july.calls).toEqual({ account: 0, accountsByCodes: 1 });
    const codes = addManyTaxAccounts(app().filename).slice(0, TAX_STATEMENT_MAX_ACCOUNTS);
    await app().postJournal("TRADE", "2026-07-25", [
      ...codes.map((code) => [code, -100] as const),
      ["1300", 100 * codes.length],
    ]);
    const over = await read();
    expect(over.context.groups).toHaveLength(TAX_STATEMENT_MAX_ACCOUNTS + 2);
    expect(over.calls).toEqual({ account: 0, accountsByCodes: 0 });
  });
});
