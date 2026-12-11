import { describe, expect, it } from "vitest";
import {
  calculateCvp,
  type CvpInputs,
  cvpMostSensitive,
  decimalRatio,
  interpretInstruction,
} from "@erp/core/application";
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

// AUDIT-07 (D1157) MA1-1: the factors that move profit most, by the exact profit change.
describe("cvpMostSensitive", () => {
  it("names the single largest factor: the sample's price", () => {
    expect(cvpMostSensitive(ma1)).toEqual(["price"]);
  });

  it("names every factor of a tie, in sensitivity order", () => {
    const tie = {
      price: "10",
      unitVariableCost: "0",
      fixedCost: "100",
      targetProfit: "0",
      actualVolume: "50",
    };
    expect(cvpMostSensitive(tie)).toEqual(["price", "actualVolume"]);
  });

  it.each([
    ["break-even", { ...ma1, actualVolume: "500" }],
    ["a loss", { ...ma1, actualVolume: "400" }],
    ["zero volume", { ...ma1, actualVolume: "0" }],
    [
      "an invalid result",
      {
        price: "10",
        unitVariableCost: "10",
        fixedCost: "100",
        targetProfit: "0",
        actualVolume: "50",
      },
    ],
  ] as const)("is empty at %s", (_, input) => {
    expect(cvpMostSensitive(input)).toEqual([]);
  });

  it("ranks by the exact change, not the coefficient rounded to the same 1.25", () => {
    // Profit 399.99995: price moves it by 500, volume by 499.99995; both coefficients read 1.25.
    const near = {
      price: "10",
      unitVariableCost: "0.000001",
      fixedCost: "100",
      targetProfit: "0",
      actualVolume: "50",
    };
    const result = calculateCvp(near);
    if (result.status !== "result") throw new Error("expected a result");
    const coefficient = (factor: string) =>
      result.sensitivity.find((row) => row.factor === factor)?.coefficient;
    expect([coefficient("price"), coefficient("actualVolume")]).toEqual(["1.25", "1.25"]);
    expect(cvpMostSensitive(near)).toEqual(["price"]);
  });
});

describe("the cvp instruction (AUDIT-07 MA1-1, MA1-2)", () => {
  const instruction = interpretInstruction(true, "cvp");
  it("explains leverage and the ranking only when they exist, and nothing but issues when invalid", () => {
    for (const sentence of [
      "When `context.result.status` is result, explain the break-even point and the margin of safety; when `operatingLeverage` is not null, explain operating leverage; when it is null, say it does not exist because profit is not above 0, and do not explain it.",
      "When `context.mostSensitive` is not empty, say those factors move profit most (name every one listed, as a tie when there are several); when it is empty, say there is no sensitivity ranking because profit is not above 0.",
      "When `context.result.status` is invalid, explain only the issues (contribution_not_positive means price does not exceed unit variable cost, so there is no break-even point) and give no break-even point, margin of safety, operating leverage or sensitivity ranking; do not guess.",
    ])
      expect(instruction).toContain(sentence);
    expect(instruction).not.toContain("which factor in");
  });
});
