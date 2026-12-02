import { describe, expect, it } from "vitest";
import { calculateCvp, decimalRatio, type CvpInputs } from "@erp/core/application";
import { ma1Cvp } from "@erp/core/textbook";

// FAMA-03 (MA-1, FAMA §4): exact cost-volume-profit figures.
const ma1: CvpInputs = ma1Cvp.inputs;

describe("calculateCvp", () => {
  it("reproduces the MA-1 textbook answer", () => {
    expect(calculateCvp(ma1)).toEqual({ status: "result", ...ma1Cvp.expected });
  });
  it("rejects a contribution margin that is not positive", () => {
    expect(calculateCvp({ ...ma1, unitVariableCost: "60" })).toEqual({
      status: "invalid",
      issues: [{ path: ["unitVariableCost"], code: "contribution_not_positive" }],
    });
  });

  it("names every malformed decimal", () => {
    const result = calculateCvp({ ...ma1, price: "-1", fixedCost: "1.1234567" });
    expect(result).toEqual({
      status: "invalid",
      issues: [
        { path: ["price"], code: "invalid_decimal" },
        { path: ["fixedCost"], code: "invalid_decimal" },
      ],
    });
  });

  it("has no leverage or coefficients at break-even", () => {
    const result = calculateCvp({ ...ma1, actualVolume: "500" });
    expect(result).toMatchObject({
      actualProfit: "0.00",
      marginOfSafety: { volume: "0.00", sales: "0.00", ratio: "0.00" },
      operatingLeverage: null,
    });
    if (result.status !== "result") throw new Error("expected a result");
    expect(result.sensitivity.map((row) => row.coefficient)).toEqual([null, null, null, null]);
  });

  it("reports a loss and a negative margin of safety below break-even", () => {
    expect(calculateCvp({ ...ma1, actualVolume: "400" })).toMatchObject({
      actualProfit: "-2400.00",
      marginOfSafety: { volume: "-100.00", sales: "-6000.00", ratio: "-25.00" },
      operatingLeverage: null,
    });
  });

  it("has no margin-of-safety ratio at zero volume", () => {
    expect(calculateCvp({ ...ma1, actualVolume: "0" })).toMatchObject({
      actualSales: "0.00",
      actualProfit: "-12000.00",
      marginOfSafety: { ratio: null },
    });
  });

  it("keeps six-decimal inputs exact", () => {
    expect(
      calculateCvp({ ...ma1, price: "0.000003", unitVariableCost: "0.000001", fixedCost: "1" }),
    ).toMatchObject({ unitContribution: "0.00", breakEvenVolume: "500000.00" });
  });
});

describe("decimalRatio", () => {
  it("rounds half away from zero", () => {
    expect(decimalRatio(1n, 200n)).toBe("0.01");
    expect(decimalRatio(-1n, 200n)).toBe("-0.01");
    expect(decimalRatio(1n, 201n)).toBe("0.00");
    expect(decimalRatio(-1n, 201n)).toBe("0.00");
    expect(decimalRatio(5n, -2n)).toBe("-2.50");
  });
});
