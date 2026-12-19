// FAMA-28 (D1025) AC 1–2: FA-11's hand-calculated figures and the six contrasts, every key and its
// order; the exact identity current + deferred = theoretical expense, and in the shown layer
// debits = credits and expense = current + deferred, for every case and the limit combinations.
import { describe, expect, it } from "vitest";
import {
  calculateDeferredTax,
  type DeferredTaxInputs,
  deferredTaxAmountFields,
  deferredTaxExact,
  deferredTaxFieldIssue,
  deferredTaxWholeFields,
  isDeferredTaxSignedField,
} from "@erp/core/contracts/deferred-tax";
import type { AiInterpretContext } from "@erp/core/application";
import {
  deferredTaxClaimsInstruction,
  deferredTaxScope,
} from "../../src/application/ai-interpret-scopes/deferred-tax.ts";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";

const MAX = "999999999.99";
/** Two-place decimal text as whole cents. */
const cents = (text: string) => BigInt(text.replace(".", ""));
const total = (values: readonly string[]) => values.reduce((sum, v) => sum + cents(v), 0n);
const row = (item: string, closingCarrying: string, closingTaxBase: string) => ({
  item,
  openingCarrying: "0.00",
  openingTaxBase: "0.00",
  closingCarrying,
  closingTaxBase,
});
/** Five rows and a 50% rate, every amount at its limit: four deductible assets, one provision. */
const atLimit: DeferredTaxInputs = {
  taxRate: "50.00",
  accountingProfit: MAX,
  nonDeductibleExpenses: MAX,
  exemptIncome: "0.00",
  items: [
    row("receivable", "0.00", MAX),
    row("inventory", "0.00", MAX),
    row("fixedAsset", "0.00", MAX),
    row("tradingFinancialAsset", "0.00", MAX),
    row("provision", "0.00", MAX),
  ],
};
/** The least profit, the largest exempt income and every difference taxable. */
const atLeast: DeferredTaxInputs = {
  ...atLimit,
  taxRate: "0.01",
  accountingProfit: `-${MAX}`,
  nonDeductibleExpenses: "0.00",
  exemptIncome: MAX,
  items: atLimit.items.map((item) => ({ ...item, closingCarrying: MAX, closingTaxBase: "0.00" })),
};
const cases: readonly [string, DeferredTaxInputs][] = [
  ["sample", fa11.inputs],
  ...Object.entries(fa11Contrasts).map(([k, c]): [string, DeferredTaxInputs] => [k, c.inputs]),
  ["every field at its limit", atLimit],
  ["the least profit and largest exemption", atLeast],
];

describe("FA-11 deferred tax", () => {
  it("matches every hand-calculated figure and the journal, keys in order", () => {
    const result = calculateDeferredTax(fa11.inputs);
    expect(result).toEqual(fa11.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(fa11.expected));
  });

  it.each(Object.entries(fa11Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const result = calculateDeferredTax(contrast.inputs);
    expect(result).toEqual(contrast.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });

  it("a tax loss has its status, the differences and the taxable income, nothing else", () => {
    const result = calculateDeferredTax(fa11Contrasts.taxLoss.inputs);
    expect(Object.keys(result)).toEqual(["status", "items", "taxableIncome"]);
    if (result.status !== "taxLoss") throw new Error("case 3 is a tax loss");
    expect(Object.keys(result.items[0] ?? {})).toEqual([
      "item",
      "kind",
      "openingDifference",
      "closingDifference",
    ]);
  });
});

describe("FA-11 precision and invariants", () => {
  it("case 5, exact layer: DTA 0.015, current 25.0175, theoretical 25.0025 (millionths)", () => {
    const exact = deferredTaxExact(fa11Contrasts.rounding.inputs);
    expect(exact.rows[0]?.closingAsset).toBe(15_000n);
    expect(exact.taxableIncome).toBe(10_007n);
    expect(exact.currentTax).toBe(25_017_500n);
    expect(exact.theoreticalExpense).toBe(25_002_500n);
  });

  it("case 5, shown layer: each balance and the current tax round apart", () => {
    const result = calculateDeferredTax(fa11Contrasts.rounding.inputs);
    expect(result).toMatchObject({
      items: [{ closingAsset: "0.02" }],
      currentTax: "25.02",
      deferredTax: "-0.02",
      incomeTaxExpense: "25.00",
      reconciliation: { theoreticalExpense: "25.0025", roundingDifference: "-0.0025" },
    });
    if (result.status !== "ok") throw new Error("case 5 has figures");
    expect(total(result.journal.map((line) => line.debit))).toBe(2502n);
    expect(total(result.journal.map((line) => line.credit))).toBe(2502n);
  });

  it.each(cases)("%s: unrounded current + unrounded deferred = theoretical", (_, inputs) => {
    const exact = deferredTaxExact(inputs);
    expect(exact.currentTax + exact.deferredTax).toBe(exact.theoreticalExpense);
  });

  it.each(cases)("%s: debits = credits and expense = current + deferred", (_, inputs) => {
    const result = calculateDeferredTax(inputs);
    if (result.status !== "ok") return;
    expect(total(result.journal.map((line) => line.debit))).toBe(
      total(result.journal.map((line) => line.credit)),
    );
    expect(cents(result.incomeTaxExpense)).toBe(
      cents(result.currentTax) + cents(result.deferredTax),
    );
  });

  it("calculates every field at its limit without overflow or lost precision", () => {
    expect(calculateDeferredTax(atLimit)).toMatchObject({
      status: "ok",
      // 5 × 999,999,999.99, then × 50% = 2,499,999,999.975
      taxableIncome: "4999999999.95",
      currentTax: "2499999999.98",
      deferredTaxAsset: { opening: "0.00", closing: "2000000000.00", movement: "2000000000.00" },
      deferredTaxLiability: { opening: "0.00", closing: "500000000.00", movement: "500000000.00" },
      deferredTax: "-1500000000.00",
      incomeTaxExpense: "999999999.98",
      netProfit: "0.01",
      effectiveRate: "100.00",
      reconciliation: { theoreticalExpense: "999999999.99", roundingDifference: "-0.01" },
      journal: [
        { account: "incomeTaxExpense", debit: "999999999.98", credit: "0.00" },
        { account: "deferredTaxAsset", debit: "2000000000.00", credit: "0.00" },
        { account: "incomeTaxPayable", debit: "0.00", credit: "2499999999.98" },
        { account: "deferredTaxLiability", debit: "0.00", credit: "500000000.00" },
      ],
    });
  });
});

// AUDIT-05 (D1152, FA11-1): a difference between expense and tax payable is explained only when
// there is one.
describe("FA-11 claims instruction (AUDIT-05)", () => {
  const instructionOf = (inputs: DeferredTaxInputs) => {
    const result = calculateDeferredTax(inputs);
    if (result.status !== "ok") throw new Error(JSON.stringify(result));
    return deferredTaxClaimsInstruction(result);
  };
  const dtlReversalOnly: DeferredTaxInputs = {
    ...fa11.inputs,
    items: [
      {
        ...row("fixedAsset", "100000.00", "100000.00"),
        openingCarrying: "120000.00",
        openingTaxBase: "100000.00",
      },
    ],
  };
  const offsetZero: DeferredTaxInputs = {
    ...fa11.inputs,
    items: [row("receivable", "0.00", "20000.00"), row("fixedAsset", "20000.00", "0.00")],
  };

  it("relates an expense above or below the tax payable to the two totals' movements", () => {
    expect(instructionOf(fa11Contrasts.signFlip.inputs)).toContain("is above the `currentTax`.");
    expect(instructionOf(dtlReversalOnly)).toContain("is below the `currentTax`.");
    // D1156: the FA-11 sample itself is a benefit.
    expect(instructionOf(fa11.inputs)).toContain("is below the `currentTax`.");
  });

  it("asks for no difference when the net deferred tax is zero", () => {
    for (const inputs of [fa11Contrasts.noDifferences.inputs, offsetZero]) {
      const text = instructionOf(inputs);
      expect(text).toContain("equals the `currentTax`, and do not explain a difference");
      expect(text).not.toMatch(/is (above|below) the/u);
    }
  });

  it("adds nothing for an invalid result", () => {
    const context = {
      scope: "deferredTax",
      teaching: false,
      language: "zh",
      inputs: fa11.inputs,
      result: { status: "invalid", errors: [] },
    } as unknown as AiInterpretContext;
    expect(deferredTaxScope.claims(context)).toBe("");
  });
});

describe("S75 ⑤ signed fields (D1289)", () => {
  it("t2: a numeric field is signed exactly when its own rule accepts -1; the item never is", () => {
    for (const field of [...deferredTaxWholeFields, ...deferredTaxAmountFields])
      expect(isDeferredTaxSignedField(field), field).toBe(
        deferredTaxFieldIssue(field, "-1") === undefined,
      );
    expect(isDeferredTaxSignedField("item")).toBe(false);
  });
});
