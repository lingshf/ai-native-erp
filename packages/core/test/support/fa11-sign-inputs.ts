// FA11-SIGN (D1172): one legal FA-11 input per reachable direction group of the task book's table,
// shared by the claims tests (core) and the ✦ demo, search and length tests (infra).
import {
  calculateDeferredTax,
  type DeferredTaxEffect,
  type DeferredTaxInputs,
} from "@erp/core/contracts/deferred-tax";
import { fa11Contrasts, fa11DeferredTax as fa11 } from "@erp/core/textbook";
import { deferredTaxMovements } from "../../src/application/deferred-tax-movements.ts";

export interface Fa11SignGroup {
  /** The task book's row number, effect and the two directions. */
  readonly name: string;
  readonly effect: DeferredTaxEffect;
  /** The signed movements the calculation must show: liability, then asset. */
  readonly liability: string;
  readonly asset: string;
  readonly inputs: DeferredTaxInputs;
}

type Totals = readonly [opening: number, closing: number];

/**
 * At 25%, a receivable carried at 0 whose tax base is four times the asset total, and a fixed asset
 * carried at four times the liability total with no tax base.
 */
export function withTotals(liability: Totals, asset: Totals): DeferredTaxInputs {
  const base = (total: number) => (total * 4).toFixed(2);
  return {
    taxRate: "25.00",
    accountingProfit: "1000000.00",
    nonDeductibleExpenses: "0.00",
    exemptIncome: "0.00",
    items: [
      {
        item: "receivable",
        openingCarrying: "0.00",
        openingTaxBase: base(asset[0]),
        closingCarrying: "0.00",
        closingTaxBase: base(asset[1]),
      },
      {
        item: "fixedAsset",
        openingCarrying: base(liability[0]),
        openingTaxBase: "0.00",
        closingCarrying: base(liability[1]),
        closingTaxBase: "0.00",
      },
    ],
  };
}

const group = (
  row: number,
  effect: DeferredTaxEffect,
  [liability, asset]: readonly [string, string],
  inputs: DeferredTaxInputs,
): Fa11SignGroup => ({ name: `FA11-SIGN ${row} ${effect}`, effect, liability, asset, inputs });

export const fa11SignGroups: readonly Fa11SignGroup[] = [
  group(1, "expense", ["16500.00", "15000.00"], withTotals([0, 16500], [0, 15000])),
  group(2, "expense", ["5000.00", "-2500.00"], fa11Contrasts.signFlip.inputs),
  group(3, "expense", ["5000.00", "0.00"], withTotals([0, 5000], [0, 0])),
  group(4, "expense", ["0.00", "-2500.00"], withTotals([0, 0], [2500, 0])),
  group(5, "expense", ["-1000.00", "-2500.00"], withTotals([1000, 0], [2500, 0])),
  group(6, "benefit", ["25000.00", "27500.00"], fa11.inputs),
  group(7, "benefit", ["-5000.00", "2500.00"], withTotals([5000, 0], [0, 2500])),
  group(8, "benefit", ["0.00", "0.02"], fa11Contrasts.rounding.inputs),
  group(9, "benefit", ["-5000.00", "0.00"], withTotals([5000, 0], [0, 0])),
  group(10, "benefit", ["-2500.00", "-1000.00"], withTotals([2500, 0], [1000, 0])),
  group(11, "zero", ["0.00", "0.00"], fa11Contrasts.noDifferences.inputs),
  group(12, "zero", ["5000.00", "5000.00"], withTotals([0, 5000], [0, 5000])),
  group(13, "zero", ["-5000.00", "-5000.00"], withTotals([5000, 0], [5000, 0])),
];

/** What no FA-11 answer or claim may say, as the task book defines each list. */
export const fa11SignForbidden = {
  /** A comparison of the two signed movements. */
  comparison: ["大于递延所得税", "小于递延所得税", "more than the", "less than the"],
  /** A direction or movement followed by a sign. */
  signed: ["增加 -", "减少 -", "变动 -", "rose by -", "fell by -", "moved by -"],
  /** An offset, said only of a zero net deferred tax with both totals moving. */
  offset: ["相抵", "抵消", "offset"],
  /** That nothing moved, where only a total is unchanged (D1025). */
  noMovement: ["没有变动", "did not move"],
} as const;

/** A group by its task book row number (1–13). */
export const fa11SignGroup = (row: number) => fa11SignGroups[row - 1] as Fa11SignGroup;

/**
 * The direction group of a calculation: its effect and the liability's and asset's directions, as
 * "benefit fell rose"; undefined for a tax loss or invalid inputs.
 */
export function fa11SignGroupOf(inputs: DeferredTaxInputs): string | undefined {
  const result = calculateDeferredTax(inputs);
  if (result.status !== "ok") return undefined;
  const { liability, asset } = deferredTaxMovements(result);
  return `${result.deferredEffect} ${liability.direction} ${asset.direction}`;
}
