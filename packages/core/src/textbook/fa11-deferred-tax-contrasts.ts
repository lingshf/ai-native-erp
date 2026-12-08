// FA-11 (FAMA-28, D1025): the task book's six contrasts, beside fa11-deferred-tax.ts so that file
// stays short. Every expected value is a hand-calculated constant (D841).
import type {
  DeferredTaxContrast,
  DeferredTaxLossExpectation,
  DeferredTaxSampleRow,
} from "./deferred-tax-types.ts";
import { balanceRow, credit, debit, fa11DeferredTax, movement } from "./fa11-deferred-tax.ts";

const base = fa11DeferredTax;
const noDeferred = movement("0.00", "0.00", "0.00");
const noBalances = ["0.00", "0.00", "0.00", "0.00"] as const;
const noDifference = ["0.00", "0.00"] as const;
/** One row whose carrying amounts and tax bases are the given ones. */
const row = (
  item: DeferredTaxSampleRow["item"],
  [openingCarrying, openingTaxBase, closingCarrying, closingTaxBase]: readonly [
    string,
    string,
    string,
    string,
  ],
): DeferredTaxSampleRow => ({
  item,
  openingCarrying,
  openingTaxBase,
  closingCarrying,
  closingTaxBase,
});
/** The sample's four items with each tax base set to its carrying amount. */
const sameBases = base.inputs.items.map((item) => ({
  ...item,
  openingTaxBase: item.openingCarrying,
  closingTaxBase: item.closingCarrying,
}));

/** The task book's six contrasts, each with the inputs it changes (shown layer). */
export const fa11Contrasts: {
  readonly noDifferences: DeferredTaxContrast;
  readonly signFlip: DeferredTaxContrast;
  readonly taxLoss: DeferredTaxContrast<DeferredTaxLossExpectation>;
  readonly rate15: DeferredTaxContrast;
  readonly rounding: DeferredTaxContrast;
  readonly accountingLoss: DeferredTaxContrast;
} = {
  // 1. No temporary difference: the expense is the current tax, 1,010,000 × 25%.
  noDifferences: {
    inputs: { ...base.inputs, items: sameBases },
    expected: {
      ...base.expected,
      items: sameBases.map(({ item }) => balanceRow(item, noDifference, noBalances)),
      taxableIncome: "1010000.00",
      currentTax: "252500.00",
      deferredTaxAsset: noDeferred,
      deferredTaxLiability: noDeferred,
      deferredTax: "0.00",
      deferredEffect: "zero",
      journal: [debit("incomeTaxExpense", "252500.00"), credit("incomeTaxPayable", "252500.00")],
    },
  },
  // 2. A fixed asset's difference turns from deductible (−10,000) to taxable (+20,000).
  signFlip: {
    inputs: {
      taxRate: "25.00",
      accountingProfit: "100000.00",
      nonDeductibleExpenses: "0.00",
      exemptIncome: "0.00",
      items: [row("fixedAsset", ["100000.00", "110000.00", "120000.00", "100000.00"])],
    },
    expected: {
      status: "ok",
      items: [
        balanceRow("fixedAsset", ["-10000.00", "20000.00"], ["2500.00", "0.00", "0.00", "5000.00"]),
      ],
      taxableIncome: "70000.00", // 100,000 − (20,000 − (−10,000))
      currentTax: "17500.00",
      deferredTaxAsset: movement("2500.00", "0.00", "-2500.00"),
      deferredTaxLiability: movement("0.00", "5000.00", "5000.00"),
      deferredTax: "7500.00", // 5,000 − (−2,500)
      deferredEffect: "expense",
      incomeTaxExpense: "25000.00",
      netProfit: "75000.00",
      effectiveRate: "25.00",
      reconciliation: { theoreticalExpense: "25000.00", roundingDifference: "0.00" },
      journal: [
        debit("incomeTaxExpense", "25000.00"),
        credit("deferredTaxAsset", "2500.00"),
        credit("incomeTaxPayable", "17500.00"),
        credit("deferredTaxLiability", "5000.00"),
      ],
    },
  },
  // 3. 10,000 − 50,000 = −40,000: a tax loss, no tax and no journal.
  taxLoss: {
    inputs: {
      taxRate: "25.00",
      accountingProfit: "10000.00",
      nonDeductibleExpenses: "0.00",
      exemptIncome: "0.00",
      items: [row("fixedAsset", ["0.00", "0.00", "50000.00", "0.00"])],
    },
    expected: {
      status: "taxLoss",
      items: [
        {
          item: "fixedAsset",
          kind: "asset",
          openingDifference: "0.00",
          closingDifference: "50000.00",
        },
      ],
      taxableIncome: "-40000.00",
    },
  },
  // 4. The sample at 15%: the expense is 1,010,000 × 15%.
  rate15: {
    inputs: { ...base.inputs, taxRate: "15.00" },
    expected: {
      ...base.expected,
      items: [
        balanceRow(
          "receivable",
          ["-20000.00", "-50000.00"],
          ["3000.00", "0.00", "7500.00", "0.00"],
        ),
        balanceRow(
          "fixedAsset",
          ["40000.00", "100000.00"],
          ["0.00", "6000.00", "0.00", "15000.00"],
        ),
        balanceRow("provision", ["0.00", "-80000.00"], ["0.00", "0.00", "12000.00", "0.00"]),
        balanceRow(
          "tradingFinancialAsset",
          ["0.00", "40000.00"],
          ["0.00", "0.00", "0.00", "6000.00"],
        ),
      ],
      currentTax: "153000.00",
      deferredTaxAsset: movement("3000.00", "19500.00", "16500.00"),
      deferredTaxLiability: movement("6000.00", "21000.00", "15000.00"),
      deferredTax: "-1500.00",
      incomeTaxExpense: "151500.00",
      netProfit: "848500.00",
      effectiveRate: "15.15",
      reconciliation: { theoreticalExpense: "151500.00", roundingDifference: "0.00" },
      journal: [
        debit("incomeTaxExpense", "151500.00"),
        debit("deferredTaxAsset", "16500.00"),
        credit("incomeTaxPayable", "153000.00"),
        credit("deferredTaxLiability", "15000.00"),
      ],
    },
  },
  // 5. DTA 0.015 → 0.02 and current 25.0175 → 25.02 round apart from 25.0025.
  rounding: {
    inputs: {
      taxRate: "25.00",
      accountingProfit: "100.01",
      nonDeductibleExpenses: "0.00",
      exemptIncome: "0.00",
      items: [row("receivable", ["0.00", "0.00", "0.00", "0.06"])],
    },
    expected: {
      status: "ok",
      items: [balanceRow("receivable", ["0.00", "-0.06"], ["0.00", "0.00", "0.02", "0.00"])],
      taxableIncome: "100.07",
      currentTax: "25.02",
      deferredTaxAsset: movement("0.00", "0.02", "0.02"),
      deferredTaxLiability: noDeferred,
      deferredTax: "-0.02",
      deferredEffect: "benefit",
      incomeTaxExpense: "25.00",
      netProfit: "75.01",
      effectiveRate: "25.00", // 25.00 / 100.01 = 24.9975…%
      reconciliation: { theoreticalExpense: "25.0025", roundingDifference: "-0.0025" },
      journal: [
        debit("incomeTaxExpense", "25.00"),
        debit("deferredTaxAsset", "0.02"),
        credit("incomeTaxPayable", "25.02"),
      ],
    },
  },
  // 6. An accounting loss of 10,000 with 30,000 not deductible: taxable 20,000, no rate.
  accountingLoss: {
    inputs: {
      taxRate: "25.00",
      accountingProfit: "-10000.00",
      nonDeductibleExpenses: "30000.00",
      exemptIncome: "0.00",
      items: [row("receivable", ["100000.00", "100000.00", "100000.00", "100000.00"])],
    },
    expected: {
      status: "ok",
      items: [balanceRow("receivable", noDifference, noBalances)],
      taxableIncome: "20000.00",
      currentTax: "5000.00",
      deferredTaxAsset: noDeferred,
      deferredTaxLiability: noDeferred,
      deferredTax: "0.00",
      deferredEffect: "zero",
      incomeTaxExpense: "5000.00",
      netProfit: "-15000.00",
      effectiveRate: null,
      reconciliation: { theoreticalExpense: "5000.00", roundingDifference: "0.00" },
      journal: [debit("incomeTaxExpense", "5000.00"), credit("incomeTaxPayable", "5000.00")],
    },
  },
};
