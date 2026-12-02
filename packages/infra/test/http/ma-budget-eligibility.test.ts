// FAMA-08 (D861) over loopback HTTP: a saved budget stops counting once its account is no longer
// budgetable (deactivated or turned contra), and the verdict follows the category, not the side.
import { expect, it } from "vitest";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import { account, budgetActual, month, startFa1 } from "../support/ma-budgets-http.ts";
import type { Call } from "../support/textbook-http.ts";
import { postStep } from "../support/textbook-http.ts";

type Line = { code: string };
const line = (report: { rows: Line[] }, code: string) =>
  report.rows.find((row) => row.code === code);
const salesReturns = account("4010", {
  name: "销售退回 / Sales returns",
  category: "REVENUE",
  reportGroup: "sales",
  normalSide: "DEBIT",
  contraOf: "4000",
});
const post = (call: Call, id: string, debit: string, credit: string, amount: string) =>
  postStep(call, "FA1", {
    id,
    kind: "normal",
    date: `${month}-31`,
    description: id,
    lines: [
      { account: debit, debit: amount, credit: "" },
      { account: credit, debit: "", credit: amount },
    ],
  });

it("reads a deactivated account's saved budget as 0 with a null rate, keeping its actual", async () => {
  const { call, save } = await startFa1(true);
  await save(0, [
    { account: "4000", amount: "15000.00" },
    { account: "5300", amount: "8000.00" },
  ]);
  const utilities = sample.accounts.find((row) => row.code === "5300");
  await call(
    "PUT",
    "/api/v1/accounts",
    account("5300", { ...utilities, revision: 1, active: false }),
  );

  const report = await budgetActual(call);
  expect(line(report, "5300")).toMatchObject({
    budgetable: false,
    budget: "0.00",
    actual: "8700.00",
    variance: "8700.00",
    rate: null,
    verdict: "unfavourable",
  });
  expect(report.totals.expense).toMatchObject({ budget: "0.00", actual: "8700.00", rate: null });
  expect(report.totals.revenue).toMatchObject({ budget: "15000.00", actual: "13000.00" });
  expect(report.totals.profit).toMatchObject({ budget: "15000.00", actual: "4300.00" });
}, 60_000);

it("reads a budget saved before the account became contra as 0", async () => {
  const { call, save } = await startFa1(true);
  const plain = { ...salesReturns, normalSide: "CREDIT", contraOf: null };
  await call("POST", "/api/v1/accounts", plain);
  await save(0, [{ account: "4010", amount: "300.00" }]);
  await call("PUT", "/api/v1/accounts", { ...salesReturns, revision: 1 });
  await post(call, "FAMA-08-return", "4010", "1000", "200.00");

  const report = await budgetActual(call);
  expect(line(report, "4010")).toMatchObject({ budgetable: false, budget: "0.00", rate: null });
  expect(report.totals.revenue).toMatchObject({ budget: "0.00", actual: "12800.00" });
}, 60_000);

it("judges a contra-revenue row by its category: actual above budget is favourable", async () => {
  const { call } = await startFa1(true);
  await call("POST", "/api/v1/accounts", salesReturns);
  await post(call, "FAMA-08-return", "4010", "1000", "200.00");

  const report = await budgetActual(call);
  expect(line(report, "4010")).toMatchObject({
    category: "REVENUE",
    budgetable: false,
    budget: "0.00",
    actual: "200.00",
    variance: "200.00",
    rate: null,
    verdict: "favourable",
  });
  expect(report.totals.revenue).toMatchObject({ budget: "0.00", actual: "12800.00" });
}, 60_000);
