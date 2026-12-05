// FAMA-14 (D922) AC1: FA-5 reads FA-2's January balance sheet. After FA-2's steps run on a new
// company through the public HTTP API, its report groups equal FA-5's hand-calculated constants
// and the ratios calculated from the response equal FA-5's expected ratios (D841).
import { expect, it } from "vitest";
import { financialRatios } from "@erp/core/contracts/financial-ratios";
import { financialRatiosContext } from "@erp/core/contracts/financial-ratios-context";
import { fa2Merchandising, fa5RatioAnalysis as sample } from "@erp/core/textbook";
import { minor, startTextbookApi } from "../../support/textbook-http.ts";
import { setupTradeCompany } from "../../support/textbook-trade.ts";
import { runTradeSteps } from "../../support/textbook-trade-steps.ts";

const { month } = fa2Merchandising.company;
type Group = {
  reportGroup: string;
  category: string;
  opening: number;
  activity: number;
  closing: number;
};

it("FA-5: FA-2's report groups and the ratios match the hand-calculated constants", async () => {
  const call = await startTextbookApi();
  await setupTradeCompany(call, "FA5", fa2Merchandising);
  await runTradeSteps(call, "FA5", fa2Merchandising);

  const report = await call(
    "GET",
    `/api/v1/reports/balance-sheet?company=FA5&month=${month}&stage=adjusted`,
  );
  const groups: Group[] = report.groups;
  const shown = (group: Group) =>
    group.category === "REVENUE" || group.category === "EXPENSE" ? group.activity : group.closing;
  const nonZero = groups.filter((group) => shown(group) !== 0);
  expect(
    Object.fromEntries(nonZero.map((group) => [group.reportGroup, shown(group)])),
  ).toMatchObject(
    Object.fromEntries(
      Object.entries(sample.groups).map(([group, amount]) => [group, minor(amount, 2)]),
    ),
  );
  expect(groups.every((group) => group.opening === 0)).toBe(true);

  const { revenue, profit } = report.income.month;
  const ratios = financialRatios({ groups, revenue, profit, scale: 2 });
  expect(financialRatiosContext(ratios)).toEqual({
    ...sample.expected.ratios,
    dupont: sample.expected.dupont,
  });
}, 60_000);
