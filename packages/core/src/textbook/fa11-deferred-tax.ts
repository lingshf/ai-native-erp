// FA-11 (FAMA-28, D1025): a year's income tax expense under the balance-sheet liability method.
// Four items whose carrying amounts differ from their tax bases give deferred tax assets and
// liabilities; a fine and treasury-bond interest are permanent differences. Own data in the style
// of textbook examples; every expected value is a hand-calculated constant, never computed by the
// system under test (D841).
import type {
  DeferredTaxJournalExpectation,
  DeferredTaxMovementExpectation,
  DeferredTaxRowExpectation,
  DeferredTaxSampleAccount,
  DeferredTaxSampleItem,
  DeferredTaxScenario,
} from "./deferred-tax-types.ts";

/** An item's two differences, then its opening and closing deferred tax asset and liability. */
export const balanceRow = (
  item: DeferredTaxSampleItem,
  [openingDifference, closingDifference]: readonly [string, string],
  [openingAsset, openingLiability, closingAsset, closingLiability]: readonly [
    string,
    string,
    string,
    string,
  ],
): DeferredTaxRowExpectation => ({
  item,
  kind: item === "provision" ? "liability" : "asset",
  openingDifference,
  closingDifference,
  openingAsset,
  openingLiability,
  closingAsset,
  closingLiability,
});
export const movement = (
  opening: string,
  closing: string,
  change: string,
): DeferredTaxMovementExpectation => ({ opening, closing, movement: change });
export const debit = (
  account: DeferredTaxSampleAccount,
  amount: string,
): DeferredTaxJournalExpectation => ({ account, debit: amount, credit: "0.00" });
export const credit = (
  account: DeferredTaxSampleAccount,
  amount: string,
): DeferredTaxJournalExpectation => ({ account, debit: "0.00", credit: amount });

export const fa11DeferredTax: DeferredTaxScenario = {
  id: "FA-11",
  title:
    "一家制造公司的所得税费用与递延所得税 / A manufacturer's income tax expense and deferred tax",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["11 Long-Term Assets"] },
    { book: "chuji-shiwu", chapters: ["第七章 收入、费用和利润"] },
    { book: "cpa-kuaiji", chapters: ["所得税"] },
  ],
  inputs: {
    taxRate: "25.00",
    accountingProfit: "1000000.00",
    nonDeductibleExpenses: "20000.00",
    exemptIncome: "10000.00",
    items: [
      {
        item: "receivable",
        openingCarrying: "380000.00",
        openingTaxBase: "400000.00",
        closingCarrying: "450000.00",
        closingTaxBase: "500000.00",
      },
      {
        item: "fixedAsset",
        openingCarrying: "800000.00",
        openingTaxBase: "760000.00",
        closingCarrying: "700000.00",
        closingTaxBase: "600000.00",
      },
      {
        item: "provision",
        openingCarrying: "0.00",
        openingTaxBase: "0.00",
        closingCarrying: "80000.00",
        closingTaxBase: "0.00",
      },
      {
        item: "tradingFinancialAsset",
        openingCarrying: "200000.00",
        openingTaxBase: "200000.00",
        closingCarrying: "240000.00",
        closingTaxBase: "200000.00",
      },
    ],
  },
  expected: {
    status: "ok",
    items: [
      // asset T = carrying − tax base; T < 0 is deductible: DTA = −T × 25%
      balanceRow("receivable", ["-20000.00", "-50000.00"], ["5000.00", "0.00", "12500.00", "0.00"]),
      // T > 0 is taxable: DTL = T × 25%
      balanceRow("fixedAsset", ["40000.00", "100000.00"], ["0.00", "10000.00", "0.00", "25000.00"]),
      // liability T = tax base − carrying = 0 − 80,000
      balanceRow("provision", ["0.00", "-80000.00"], ["0.00", "0.00", "20000.00", "0.00"]),
      balanceRow(
        "tradingFinancialAsset",
        ["0.00", "40000.00"],
        ["0.00", "0.00", "0.00", "10000.00"],
      ),
    ],
    // 1,000,000 + 20,000 − 10,000 − (−30,000 + 60,000 − 80,000 + 40,000)
    taxableIncome: "1020000.00",
    currentTax: "255000.00", // 1,020,000 × 25%
    deferredTaxAsset: movement("5000.00", "32500.00", "27500.00"),
    deferredTaxLiability: movement("10000.00", "35000.00", "25000.00"),
    deferredTax: "-2500.00", // 25,000 − 27,500
    deferredEffect: "benefit",
    incomeTaxExpense: "252500.00", // 255,000 − 2,500
    netProfit: "747500.00",
    effectiveRate: "25.25", // 252,500 / 1,000,000
    // (1,000,000 + 20,000 − 10,000) × 25%
    reconciliation: { theoreticalExpense: "252500.00", roundingDifference: "0.00" },
    journal: [
      debit("incomeTaxExpense", "252500.00"),
      debit("deferredTaxAsset", "27500.00"),
      credit("incomeTaxPayable", "255000.00"),
      credit("deferredTaxLiability", "25000.00"),
    ],
  },
};
