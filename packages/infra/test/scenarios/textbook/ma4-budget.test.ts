// FAMA-08 (D861): MA-4 through the public API. The FA-1 company's January against a budget of
// revenue 15,000 and administrative expense 8,000; expectations are the sample's hand-calculated
// constants (FAMA §4 MA-4), and closing the month changes nothing.
import { expect, it } from "vitest";
import { fa1ServiceCycle as sample } from "@erp/core/textbook";
import {
  type Call,
  closeMonth,
  createSampleCompany,
  postStep,
  startTextbookApi,
} from "../../support/textbook-http.ts";

const { month } = sample.company;
const unfavourable = (budget: string, actual: string, variance: string, rate: string) => ({
  budget,
  actual,
  variance,
  rate,
  verdict: "unfavourable",
});
const expected = {
  revenue: unfavourable("15000.00", "13000.00", "-2000.00", "-13.33"),
  expense: unfavourable("8000.00", "8700.00", "700.00", "8.75"),
  profit: unfavourable("7000.00", "4300.00", "-2700.00", "-38.57"),
};

const budgetActual = (call: Call) =>
  call("GET", `/api/v1/ma/budget-actual?company=FA1&month=${month}`);

it("MA-4: budget against actual matches the hand-calculated variances, before and after close", async () => {
  const call = await startTextbookApi();
  await createSampleCompany(call, "FA1", sample);
  for (const step of sample.steps) await postStep(call, "FA1", step);
  const saved = await call("PUT", "/api/v1/ma/budgets", {
    company: "FA1",
    month,
    revision: 0,
    rows: [
      { account: "4000", amount: "15000.00" },
      { account: "5300", amount: "8000" },
    ],
  });
  expect(saved.revision).toBe(1);

  const before = await budgetActual(call);
  expect(
    before.rows.map(({ code, budgetable }: { code: string; budgetable: boolean }) => [
      code,
      budgetable,
    ]),
  ).toEqual([
    ["4000", true],
    ["5300", true],
  ]);
  const [revenue, expense] = before.rows;
  expect(revenue).toMatchObject({ category: "REVENUE", ...expected.revenue });
  expect(expense).toMatchObject({ category: "EXPENSE", ...expected.expense });
  expect(before.totals).toEqual(expected);
  expect(before).toMatchObject({ currency: "CNY", scale: 2, revision: 1 });

  await closeMonth(call, "FA1", month);
  expect(await budgetActual(call)).toEqual(before);
});
