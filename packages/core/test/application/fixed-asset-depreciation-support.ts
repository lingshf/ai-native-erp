// FAMA-38 (D1086): shared helpers for the FA-20 core tests — every invariant of one `ok` result,
// judged from the shown strings alone.
import { expect } from "vitest";
import {
  calculateFixedAssetDepreciation,
  type DepreciationRow,
  depreciationMethods,
  type FixedAssetDepreciationFigures,
  type FixedAssetDepreciationInputs,
} from "@erp/core/contracts/fixed-asset-depreciation";

export const cents = (text: string) => BigInt(text.replace(".", ""));
export const ok = (inputs: FixedAssetDepreciationInputs): FixedAssetDepreciationFigures => {
  const result = calculateFixedAssetDepreciation(inputs);
  if (result.status !== "ok") throw new Error(JSON.stringify(result));
  return result;
};
/** Each year's depreciation, as shown. */
export const charges = (rows: readonly DepreciationRow[]) => rows.map((row) => row.depreciation);

/** One schedule: opens at C, closes at R, every year ≥ 0, rows chained, the years add up to D. */
function expectSchedule(inputs: FixedAssetDepreciationInputs, rows: readonly DepreciationRow[]) {
  const [cost, residual] = [cents(inputs.cost), cents(inputs.residualValue)];
  expect(rows.map((row) => row.year)).toEqual(
    Array.from({ length: Number(inputs.usefulLifeYears) }, (_, index) => index + 1),
  );
  let opening = cost;
  let accumulated = 0n;
  for (const row of rows) {
    const depreciation = cents(row.depreciation);
    expect(depreciation >= 0n).toBe(true);
    expect(cents(row.opening)).toBe(opening);
    accumulated += depreciation;
    expect(cents(row.accumulated)).toBe(accumulated);
    expect(cents(row.closing)).toBe(opening - depreciation);
    opening -= depreciation;
  }
  expect(accumulated).toBe(cost - residual);
  expect(opening).toBe(residual);
}

/** Every invariant of D1086 §calculation for one `ok` result, the selected method's fields too. */
export function expectInvariants(
  inputs: FixedAssetDepreciationInputs,
  result: FixedAssetDepreciationFigures,
) {
  for (const method of depreciationMethods) {
    expectSchedule(inputs, result.schedules[method]);
    expect(result.firstYear[method]).toBe(result.schedules[method][0]?.depreciation);
  }
  const selected = charges(result.schedules[result.method]);
  expect(result.depreciableAmount).toBe(result.schedules[result.method].at(-1)?.accumulated);
  expect(result.equalYears).toBe(selected.every((amount) => amount === selected[0]));
  const declining = result.method === "doubleDeclining";
  const years = Number(inputs.usefulLifeYears);
  expect(result.switchYear).toBe(declining ? Math.max(years - 1, 1) : null);
  if (!declining) expect(result.cappedYear).toBeNull();
  const first = result.firstYear[result.method];
  expect(result.entry).toEqual(
    cents(first) === 0n
      ? null
      : [
          { account: "administrativeExpenses", side: "debit", amount: first },
          { account: "accumulatedDepreciation", side: "credit", amount: first },
        ],
  );
}
