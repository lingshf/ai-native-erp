// FAMA-40 (D1091) AC 1 and 2: units of production, cases 1–7 to the cent and the code, and the
// property that any split of the total units into periods adds up to D exactly.
import { describe, expect, it } from "vitest";
import {
  calculateFixedAssetDepreciation,
  type FixedAssetDepreciationInputs,
  unitsOfProductionPeriod,
} from "@erp/core/contracts/fixed-asset-depreciation";
import { fixedAssetDepreciationInputSchema } from "@erp/core/contracts/fixed-asset-depreciation-schema";
import { cents, ok } from "./fixed-asset-depreciation-support.ts";

const units = (
  cost: string,
  residualValue: string,
  [totalUnits, priorUnits, periodUnits]: readonly [string, string, string],
): FixedAssetDepreciationInputs => ({
  cost,
  residualValue,
  usefulLifeYears: "5",
  method: "unitsOfProduction",
  totalUnits,
  priorUnits,
  periodUnits,
});
const textbook = (period: string) => units("300000.00", "15000.00", ["500000", "0", period]);
const rounding = (prior: string) => units("100000.00", "0.00", ["30000", prior, "10000"]);
const usedUp = (period: string) => units("10000.00", "1000.00", ["1000", "900", period]);

describe("FA-20 units of production: cases 1–7", () => {
  it.each([
    [
      "1 textbook",
      textbook("4000"),
      ["0.5700", "0.00", "2280.00", "2280.00", "297720.00", "282720.00"],
    ],
    [
      "2 rounding",
      rounding("10000"),
      ["3.3333", "33333.33", "33333.34", "66666.67", "33333.33", "33333.33"],
    ],
    ["3 used up", usedUp("100"), ["9.0000", "8100.00", "900.00", "9000.00", "1000.00", "0.00"]],
    [
      "4 nothing this period",
      textbook("0"),
      ["0.5700", "0.00", "0.00", "0.00", "300000.00", "285000.00"],
    ],
    [
      "7 same units, first period",
      rounding("0"),
      ["3.3333", "0.00", "33333.33", "33333.33", "66666.67", "66666.67"],
    ],
  ] as const)("case %s", (_, inputs, shown) => {
    const result = ok(inputs);
    expect(Object.values(result.unitsOfProduction ?? {})).toEqual(shown);
  });

  it("case 2 against 7: the same 10,000 units depreciate 33,333.34 and 33,333.33", () => {
    const period = (inputs: FixedAssetDepreciationInputs) =>
      ok(inputs).unitsOfProduction?.periodDepreciation;
    expect([period(rounding("10000")), period(rounding("0"))]).toEqual(["33333.34", "33333.33"]);
    // Not the shown rate times the period's units: 3.3333 × 10,000 = 33,333.00.
    expect(period(rounding("10000"))).not.toBe("33333.00");
  });

  it("the period's entry, none when it is 0 (case 4); no schedule claim of its own", () => {
    const one = ok(textbook("4000"));
    expect(one.entry).toEqual([
      { account: "administrativeExpenses", side: "debit", amount: "2280.00" },
      { account: "accumulatedDepreciation", side: "credit", amount: "2280.00" },
    ]);
    expect([one.switchYear, one.cappedYear, one.equalYears]).toEqual([null, null, false]);
    expect(ok(textbook("0")).entry).toBeNull();
  });
});

describe("FA-20 units of production: field issues (cases 5 and 6)", () => {
  it("case 5: one unit past what the total leaves is too_large on the period's units", () => {
    expect(calculateFixedAssetDepreciation(usedUp("101"))).toEqual({
      status: "fieldIssues",
      issues: [{ path: ["periodUnits"], code: "too_large" }],
    });
    expect(calculateFixedAssetDepreciation(usedUp("100")).status).toBe("ok");
  });

  it("the units' own bounds and the prior units' ceiling", () => {
    const issue = (inputs: FixedAssetDepreciationInputs) => {
      const result = calculateFixedAssetDepreciation(inputs);
      return result.status === "fieldIssues" ? result.issues : [];
    };
    const with3 = (total: string, prior: string, period: string) =>
      issue(units("100.00", "0.00", [total, prior, period]));
    expect(with3("0", "0", "0")).toEqual([{ path: ["totalUnits"], code: "too_small" }]);
    expect(with3("1000000000", "0", "0")).toEqual([{ path: ["totalUnits"], code: "too_large" }]);
    expect(with3("999999999", "0", "999999999")).toEqual([]);
    expect(with3("10", "11", "0")).toEqual([{ path: ["priorUnits"], code: "too_large" }]);
    expect(with3("10", "-1", "0")).toEqual([{ path: ["priorUnits"], code: "too_small" }]);
    expect(with3("10", "1.5", "0")).toEqual([{ path: ["priorUnits"], code: "invalid_integer" }]);
    const missing = { ...units("100.00", "0.00", ["10", "0", "0"]), periodUnits: undefined };
    expect(issue(missing)).toEqual([{ path: ["periodUnits"], code: "required" }]);
  });

  it("case 6: units sent with another method are not_applicable, also on the wire", () => {
    const sent = { ...textbook("4000"), method: "straightLine" };
    expect(calculateFixedAssetDepreciation(sent)).toEqual({
      status: "fieldIssues",
      issues: ["totalUnits", "priorUnits", "periodUnits"].map((field) => ({
        path: [field],
        code: "not_applicable",
      })),
    });
    const parsed = fixedAssetDepreciationInputSchema.safeParse(sent);
    expect(parsed.error?.issues.map(({ path, message }) => [path[0], message])).toEqual([
      ["totalUnits", "not_applicable"],
      ["priorUnits", "not_applicable"],
      ["periodUnits", "not_applicable"],
    ]);
    const yearly = {
      cost: sent.cost,
      residualValue: sent.residualValue,
      usefulLifeYears: "5",
      method: sent.method,
    };
    expect(fixedAssetDepreciationInputSchema.safeParse(yearly).success).toBe(true);
    expect(fixedAssetDepreciationInputSchema.safeParse(textbook("4000")).success).toBe(true);
  });
});

describe("FA-20 units of production: property", () => {
  it("2,000 seeded splits of the total units into periods add up to D exactly", () => {
    let seed = 20_271_091;
    // Park–Miller: every product stays below 2^53.
    const next = (limit: number) => {
      seed = (seed * 48_271) % 2_147_483_647;
      return seed % limit;
    };
    for (let i = 0; i < 2_000; i += 1) {
      const depreciable = BigInt(1 + next(i % 4 === 0 ? 2_000_000_000 : 10_000_000));
      const total = 1 + next(i % 3 === 0 ? 999_999_999 : 1_000);
      let prior = 0;
      let sum = 0n;
      for (let left = total; left > 0; ) {
        const period = i % 5 === 0 ? left : Math.min(left, next(1 + Math.ceil(total / 3)));
        const basis = { total: BigInt(total), prior: BigInt(prior), period: BigInt(period) };
        const exact = unitsOfProductionPeriod(depreciable, basis);
        expect(exact.periodDepreciation >= 0n).toBe(true);
        expect(exact.priorAccumulated).toBe(sum);
        sum += exact.periodDepreciation;
        prior += period;
        left -= period;
      }
      expect(sum).toBe(depreciable);
    }
  });

  it("the shown figures chain: carrying amount = cost − accumulated, remaining = D − accumulated", () => {
    const result = ok(rounding("10000"));
    const shown = result.unitsOfProduction;
    expect(cents(shown?.carryingAmount ?? "")).toBe(10_000_000n - cents(shown?.accumulated ?? ""));
    expect(cents(shown?.remainingDepreciable ?? "")).toBe(
      cents(result.depreciableAmount) - cents(shown?.accumulated ?? ""),
    );
  });
});
