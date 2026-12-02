// FAMA-03 (D857): MA-1 through the public API. The month's actual inputs are read from really
// posted invoices, a cancellation, a return credit and a wage journal; the calculation then
// matches the sample's hand-calculated constants (FAMA §4). Both endpoints only read.
import { expect, it } from "vitest";
import { ma1Cvp as sample } from "@erp/core/textbook";
import {
  fixedId,
  inventorySteps,
  seedInventoryTemplate,
  stockLine,
  useInventoryLedger,
} from "../../support/inventory-ledger.ts";
import { returned, returnSteps } from "../../support/inventory-returns.ts";
import { snapshotCompanyDb } from "../../support/company-db-snapshot.ts";
import { type Call, postStep } from "../../support/textbook-http.ts";

// Fully deductible VAT, so the stock cost is the net purchase price.
const env = useInventoryLedger("ma1-cvp", (filename) => seedInventoryTemplate(filename, "100"));

/** January: 1,000 cups bought at 36; 820 sold at 60, 20 returned; a sale of 100 cancelled; a
 * sale of another product; wages of 12,000. Net: 800 cups, revenue 48,000, cost 28,800. */
async function postMonth() {
  const steps = inventorySteps(env);
  const returns = returnSteps(env);
  await returns.purchase(1, "2026-01-05", [stockLine("L1", "BOLT", "1000", "36.00")]);
  await returns.purchase(2, "2026-01-05", [stockLine("L1", "NUT", "50", "5.00")]);
  await returns.sale(3, "2026-01-10", [stockLine("L1", "BOLT", "820", "60.00")]);
  await returns.sale(4, "2026-01-12", [stockLine("L1", "BOLT", "100", "60.00")]);
  await steps.cancelOn(fixedId(4), 10, "2026-01-13");
  await returns.creditOn(3, 11, "2026-01-15", [returned("L1", "20")]);
  await returns.sale(5, "2026-01-16", [stockLine("L1", "NUT", "30", "9.00")]);
}

it("MA-1: actual inputs from the books reproduce the textbook answer, without writing", async () => {
  await postMonth();
  await inventorySteps(env).overHttp(async (postJson) => {
    const call: Call = async (_method, url, payload) => {
      const reply = await postJson(url, payload ?? {});
      expect([200, 201], url).toContain(reply.statusCode);
      return reply.body;
    };
    const wages = [
      { account: "5100", debit: sample.inputs.fixedCost, credit: "" },
      { account: "1000", debit: "", credit: sample.inputs.fixedCost },
    ];
    await postStep(call, "DEFAULT", {
      id: "W",
      date: "2026-01-31",
      description: "Wages",
      kind: "normal",
      lines: wages,
    } as Parameters<typeof postStep>[2]);

    const before = snapshotCompanyDb(env.ledger.filename);
    const request = { company: "DEFAULT", month: "2026-01", product: "BOLT" };
    const actuals = await call("POST", "/api/v1/ma/cvp/actuals", {
      ...request,
      expenseAccounts: ["5100"],
    });
    expect(actuals).toEqual({
      status: "result",
      currency: "CNY",
      volume: sample.inputs.actualVolume,
      revenue: "48000.00",
      cost: "28800.00",
      price: sample.inputs.price,
      unitVariableCost: sample.inputs.unitVariableCost,
      fixedCost: "12000.00",
    });
    const { price, unitVariableCost, fixedCost, volume } = actuals;
    const result = await call("POST", "/api/v1/ma/cvp", {
      price,
      unitVariableCost,
      fixedCost,
      targetProfit: sample.inputs.targetProfit,
      actualVolume: volume,
    });
    expect(result).toEqual({ status: "result", ...sample.expected });
    expect(snapshotCompanyDb(env.ledger.filename).hash).toBe(before.hash);

    const invalid = await call("POST", "/api/v1/ma/cvp/actuals", {
      ...request,
      expenseAccounts: ["4000", "5100", "5100"],
    });
    expect(invalid).toEqual({
      status: "invalid",
      issues: [
        { path: ["expenseAccounts", 0], code: "not_expense_account" },
        { path: ["expenseAccounts", 2], code: "not_expense_account" },
      ],
    });
    const unsold = await postJson("/api/v1/ma/cvp/actuals", {
      ...request,
      month: "2026-02",
      expenseAccounts: [],
    });
    expect(unsold.body).toEqual({
      status: "invalid",
      issues: [{ path: ["product"], code: "no_sales" }],
    });
    const missing = await postJson("/api/v1/ma/cvp/actuals", {
      ...request,
      product: "NONE",
      expenseAccounts: [],
    });
    expect(missing.statusCode).toBe(404);
  });
});
