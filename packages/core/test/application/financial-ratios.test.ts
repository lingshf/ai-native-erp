import { describe, expect, it } from "vitest";
import {
  financialRatios,
  type RatioGroup,
  type RatioInputs,
} from "@erp/core/contracts/financial-ratios";
import {
  financialRatiosContext,
  financialRatiosContextSchema,
} from "@erp/core/contracts/financial-ratios-context";
import { fa5DupontFixture, fa5RatioAnalysis as fa5 } from "@erp/core/textbook";

// FAMA-14 (FA-5, D922): 11 ratios and the DuPont block on exact rationals, rounded once for display.
// Every expected figure is a hand-calculated constant (D841); amounts are company units, scale 2.
const categories: Readonly<Record<string, string>> = {
  cash: "ASSET",
  receivables: "ASSET",
  inventory: "ASSET",
  otherAssets: "ASSET",
  fixedAssets: "ASSET",
  taxLiabilities: "LIABILITY",
  sales: "REVENUE",
  costOfSales: "EXPENSE",
};
const minor = (text: string) => Number(text.replace(".", ""));
type Balances = Readonly<Record<string, string | readonly [opening: string, closing: string]>>;
const groups = (balances: Balances): RatioGroup[] =>
  Object.entries(balances).map(([reportGroup, amount]) => {
    const [opening, closing] = typeof amount === "string" ? ["0.00", amount] : amount;
    const category = categories[reportGroup] ?? "ASSET";
    return {
      reportGroup,
      category,
      opening: minor(opening),
      activity: minor(closing) - minor(opening),
      closing: minor(closing),
    };
  });
const ratios = (balances: Balances = fa5.groups, revenue = "2520.00", profit = "1120.00") =>
  financialRatios({
    groups: groups(balances),
    revenue: minor(revenue),
    profit: minor(profit),
    scale: 2,
  });
const shown = (balances?: Balances, revenue?: string, profit?: string) =>
  financialRatiosContext(ratios(balances, revenue, profit));
const notApplicable = { status: "notApplicable", reason: "nonPositiveDenominator" };
const value = (numerator: string, denominator: string, display: string) => ({
  status: "value",
  numerator,
  denominator,
  display,
});

describe("FA-5 hand-calculated figures", () => {
  it("every row's display layer and the DuPont block equal the textbook constants", () => {
    const context = shown();
    expect(context).toEqual({ ...fa5.expected.ratios, dupont: fa5.expected.dupont });
    expect(Object.keys(context)).toEqual([...Object.keys(fa5.expected.ratios), "dupont"]);
  });

  it("exact layer: the DuPont product equals return on equity's exact value, 1,120 ÷ 5,560", () => {
    const result = ratios();
    if (result.dupont.status !== "value" || result.returnOnEquity.status !== "value")
      throw new Error("FA-5 has every ratio");
    const { exact } = result.dupont;
    expect(exact.numerator * 556000n).toBe(112000n * exact.denominator);
    const roe = result.returnOnEquity.exact;
    expect(exact.numerator * roe.denominator).toBe(roe.numerator * exact.denominator);
  });

  it("two-layer fixture: the function's DuPont product is 17.99%, not the display layer's 17.98%", () => {
    const { dupont } = shown(fa5.groups, "2520.00", fa5DupontFixture.profit);
    // Display layer of the function's result, from the exact product rounded once.
    expect(dupont).toMatchObject({ status: "value", product: fa5DupontFixture.product });
    expect(dupont).not.toMatchObject({ product: fa5DupontFixture.displayLayerProduct });
  });
});

describe("not applicable only when a ratio's own denominator is not above 0", () => {
  it("no liabilities: current and quick ratios are not applicable, the debt ratio is 0.00%", () => {
    const { taxLiabilities: _, ...assets } = fa5.groups;
    const context = shown(assets);
    expect(context.currentRatio).toEqual(notApplicable);
    expect(context.quickRatio).toEqual(notApplicable);
    expect(context.debtRatio).toEqual(value("0.00", "11447.60", "0.00%"));
  });

  it("revenue 0 with assets: both margins are not applicable, asset turnover 0.00, ROA still shown", () => {
    const context = shown({ ...fa5.groups, sales: "0.00", costOfSales: "0.00" }, "0.00", "0.00");
    expect(context.grossMargin).toEqual(notApplicable);
    expect(context.netMargin).toEqual(notApplicable);
    expect(context.assetTurnover).toEqual(value("0.00", "5723.80", "0.00"));
    expect(context.receivablesTurnover).toEqual(value("0.00", "423.80", "0.00"));
    expect(context.returnOnAssets).toEqual(value("0.00", "5723.80", "0.00%"));
    expect(context.dupont).toEqual({
      status: "notApplicable",
      reason: "factorNotApplicable",
      factors: ["netMargin"],
    });
  });

  it("other revenue without sales: gross margin is not applicable, net margin is calculated", () => {
    const context = shown(
      { ...fa5.groups, sales: "0.00", costOfSales: "0.00" },
      "500.00",
      "500.00",
    );
    expect(context.grossMargin).toEqual(notApplicable);
    expect(context.netMargin).toEqual(value("500.00", "500.00", "100.00%"));
  });

  it("average inventory and receivables of 0: both turnovers are not applicable", () => {
    const context = shown({ ...fa5.groups, inventory: "0.00", receivables: "0.00" });
    expect(context.inventoryTurnover).toEqual(notApplicable);
    expect(context.receivablesTurnover).toEqual(notApplicable);
  });

  it("average equity of 0: ROE and the equity multiplier are not applicable, and so is DuPont", () => {
    const context = shown({ cash: "327.60", taxLiabilities: "327.60", sales: "2520.00" });
    expect(context.returnOnEquity).toEqual(notApplicable);
    expect(context.equityMultiplier).toEqual(notApplicable);
    expect(context.dupont).toEqual({
      status: "notApplicable",
      reason: "factorNotApplicable",
      factors: ["equityMultiplier"],
    });
  });

  it("negative average equity is not applicable too", () => {
    const context = shown({ cash: "100.00", taxLiabilities: "327.60" });
    expect(context.returnOnEquity).toEqual(notApplicable);
    expect(context.equityMultiplier).toEqual(notApplicable);
  });
});

describe("averages, signs and precision", () => {
  it("a non-zero opening balance enters the averages: (opening + closing) ÷ 2", () => {
    const context = shown({ ...fa5.groups, cash: ["1000.00", "9740.00"] });
    // Average assets (1,000 + 11,447.60) ÷ 2; average equity (1,000 + 11,120) ÷ 2.
    expect(context.returnOnAssets).toEqual(value("1120.00", "6223.80", "18.00%"));
    expect(context.returnOnEquity).toEqual(value("1120.00", "6060.00", "18.48%"));
  });

  it("a loss gives negative margins and returns", () => {
    const context = shown(fa5.groups, "2520.00", "-280.00");
    expect(context.netMargin).toEqual(value("-280.00", "2520.00", "-11.11%"));
    expect(context.returnOnAssets).toEqual(value("-280.00", "5723.80", "-4.89%"));
  });

  it("amounts near 1e12 stay exact: 2,005,000,000,000 ÷ 1,000,000,000,000 rounds half away to 2.01", () => {
    const context = shown({ cash: "2005000000000.00", taxLiabilities: "1000000000000.00" });
    expect(context.currentRatio).toEqual(value("2005000000000.00", "1000000000000.00", "2.01"));
  });

  it("follows the company's scale", () => {
    const inputs: RatioInputs = {
      groups: [{ reportGroup: "cash", category: "ASSET", opening: 0, activity: 0, closing: 1500 }],
      revenue: 3000,
      profit: 300,
      scale: 0,
    };
    expect(financialRatiosContext(financialRatios(inputs)).netMargin).toEqual(
      value("300", "3000", "10.00%"),
    );
  });
});

describe("financialRatiosContextSchema", () => {
  const context = shown();
  it("rejects an extra key, a missing key and an extra field inside a ratio", () => {
    expect(financialRatiosContextSchema.safeParse(context).success).toBe(true);
    expect(financialRatiosContextSchema.safeParse({ ...context, extra: 1 }).success).toBe(false);
    const { quickRatio: _, ...missing } = context;
    expect(financialRatiosContextSchema.safeParse(missing).success).toBe(false);
    const extraField = { ...context, currentRatio: { ...context.currentRatio, exact: 1 } };
    expect(financialRatiosContextSchema.safeParse(extraField).success).toBe(false);
  });
});
