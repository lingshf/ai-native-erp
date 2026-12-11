// FAMA-23 (D980) AC 1–2: MA-11's hand-calculated figures (shown layer), the three contrast cases,
// the identity drop − keep = change, and the bounds of the calculation.
import { describe, expect, it } from "vitest";
import {
  calculateKeepOrDrop,
  type KeepOrDropInputs,
  keepOrDropClaims,
  keepOrDropExact,
} from "@erp/core/contracts/keep-or-drop";
import { ma11Contrasts, ma11KeepOrDrop as ma11 } from "@erp/core/textbook";
import { keepOrDropBreakEven, keepOrDropNoAllocation } from "../support/audit-08-inputs.ts";

const cents = (text: string) => BigInt(text.replace(".", ""));
const cases = [["sample", ma11], ...Object.entries(ma11Contrasts)] as const;

describe("MA-11 keep or drop", () => {
  it("matches every hand-calculated figure, keys in order (shown layer)", () => {
    const result = calculateKeepOrDrop(ma11.inputs);
    expect(result).toEqual(ma11.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma11.expected));
  });

  it.each(Object.entries(ma11Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(calculateKeepOrDrop(contrast.inputs)).toEqual(contrast.expected);
  });

  it.each(cases)("%s: company profit if dropped less if kept equals the change", (_, sample) => {
    const { companyProfit, change } = sample.expected;
    expect(cents(companyProfit.drop) - cents(companyProfit.keep)).toBe(cents(change));
    const exact = keepOrDropExact(sample.inputs);
    expect(exact.dropProfit - exact.keepProfit).toBe(exact.change);
  });
});

describe("MA-11 calculation bounds", () => {
  const top = "1000000000000.00";

  it("calculates a negative contribution margin when revenue is below variable cost", () => {
    const inputs = { ...ma11.inputs, revenue: "200000.00" };
    expect(calculateKeepOrDrop(inputs)).toMatchObject({
      status: "value",
      product: {
        contributionMargin: "-73437.50",
        segmentMargin: "-169437.50",
        operatingProfit: "-244437.50",
      },
      change: "169437.50",
      decision: "drop",
      companyProfit: { keep: "-58437.50", drop: "111000.00" },
    });
  });

  it("keeps the decision and the change when the allocated cost goes from 0 to its bound", () => {
    for (const allocatedFixedCost of ["0", "1000000000000.00"]) {
      const result = calculateKeepOrDrop({ ...ma11.inputs, allocatedFixedCost });
      expect(result).toMatchObject({ change: "-50562.50", decision: "keep" });
    }
  });

  it("calculates every field at its upper bound exactly", () => {
    const inputs = {
      revenue: top,
      variableCost: top,
      avoidableFixedCost: top,
      allocatedFixedCost: top,
      alternativeIncome: top,
      otherProductsProfit: top,
    };
    expect(calculateKeepOrDrop(inputs)).toEqual({
      status: "value",
      product: {
        revenue: top,
        variableCost: top,
        contributionMargin: "0.00",
        avoidableFixedCost: top,
        segmentMargin: `-${top}`,
        allocatedFixedCost: top,
        operatingProfit: "-2000000000000.00",
      },
      alternativeIncome: top,
      change: "2000000000000.00",
      decision: "drop",
      companyProfit: { keep: `-${top}`, drop: top },
    });
  });

  it("calculates every field at its lower bound exactly", () => {
    const inputs = {
      revenue: "0",
      variableCost: "0",
      avoidableFixedCost: "0",
      allocatedFixedCost: "0",
      alternativeIncome: "0",
      otherProductsProfit: `-${top}`,
    };
    expect(calculateKeepOrDrop(inputs)).toEqual({
      status: "value",
      product: {
        revenue: "0.00",
        variableCost: "0.00",
        contributionMargin: "0.00",
        avoidableFixedCost: "0.00",
        segmentMargin: "0.00",
        allocatedFixedCost: "0.00",
        operatingProfit: "0.00",
      },
      alternativeIncome: "0.00",
      change: "0.00",
      decision: "indifferent",
      companyProfit: { keep: `-${top}`, drop: `-${top}` },
    });
  });

  it("neither overflows nor loses precision in the largest-profit mix of bounds", () => {
    const inputs = {
      revenue: top,
      variableCost: "0",
      avoidableFixedCost: "0",
      allocatedFixedCost: top,
      alternativeIncome: top,
      otherProductsProfit: top,
    };
    expect(calculateKeepOrDrop(inputs)).toEqual({
      status: "value",
      product: {
        revenue: top,
        variableCost: "0.00",
        contributionMargin: top,
        avoidableFixedCost: "0.00",
        segmentMargin: top,
        allocatedFixedCost: top,
        operatingProfit: "0.00",
      },
      alternativeIncome: top,
      change: "0.00",
      decision: "indifferent",
      companyProfit: { keep: top, drop: top },
    });
  });

  it("keeps 0.01 in the largest-loss mix of bounds", () => {
    const inputs = {
      revenue: "0",
      variableCost: top,
      avoidableFixedCost: top,
      allocatedFixedCost: top,
      alternativeIncome: "0.01",
      otherProductsProfit: "-1000000000000.00",
    };
    expect(calculateKeepOrDrop(inputs)).toMatchObject({
      product: {
        contributionMargin: "-1000000000000.00",
        segmentMargin: "-2000000000000.00",
        operatingProfit: "-3000000000000.00",
      },
      change: "2000000000000.01",
      decision: "drop",
      companyProfit: { keep: "-4000000000000.00", drop: "-1999999999999.99" },
    });
  });
});

describe("MA-11 claims (AUDIT-08, D1158 ④)", () => {
  const claimsOf = (inputs: KeepOrDropInputs) => {
    const result = calculateKeepOrDrop(inputs);
    if (result.status !== "value") throw new Error("the inputs are valid");
    return keepOrDropClaims(result);
  };

  it("has an operating loss only below 0 (-24437.50), not at 50562.50 or 0.00", () => {
    expect(claimsOf(ma11.inputs).operatingLoss).toBe(true);
    expect(claimsOf(keepOrDropNoAllocation).operatingLoss).toBe(false);
    expect(claimsOf(keepOrDropBreakEven).operatingLoss).toBe(false);
  });

  it("has an allocated cost only above 0", () => {
    expect(claimsOf(ma11.inputs).hasAllocatedCost).toBe(true);
    expect(claimsOf(keepOrDropNoAllocation).hasAllocatedCost).toBe(false);
  });
});
