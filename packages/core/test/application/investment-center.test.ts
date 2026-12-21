// FAMA-26 (D1007) AC 1–2: MA-13's hand-calculated figures and contrast cases, every key and its
// order; the exact identities behind them; and each field rule's N and N+1 (D900).
import { describe, expect, it } from "vitest";
import {
  calculateInvestmentCenter,
  exactInvestmentCenter,
  investmentCenterClaims,
  investmentCenterFieldIssue,
  investmentCenterFields,
  investmentCenterInputSchema,
  type InvestmentCenterField,
  isInvestmentCenterSignedField,
  type Ratio,
} from "@erp/core/contracts/investment-center";
import { ma13Contrasts, ma13InvestmentCenter as ma13 } from "@erp/core/textbook";
import {
  investmentCenterBreaksEven,
  investmentCenterRoundsToZero,
} from "../support/audit-08-inputs.ts";

const equal = (a: Ratio, b: Ratio) => a.n * b.d === b.n * a.d;
const product = (a: Ratio, b: Ratio): Ratio => ({ n: a.n * b.n, d: a.d * b.d });
const MAX = "1000000000000.00";

describe("MA-13 investment centre", () => {
  it("matches every hand-calculated figure and the decisions, keys in order", () => {
    const result = calculateInvestmentCenter(ma13.inputs);
    expect(result).toEqual(ma13.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(ma13.expected));
    expect(ma13.expected.decision).toEqual({
      byRoi: "reject",
      byResidualIncome: "accept",
      goalConflict: true,
    });
  });

  it.each(Object.entries(ma13Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    const result = calculateInvestmentCenter(contrast.inputs);
    expect(result).toEqual(contrast.expected);
    expect(JSON.stringify(result)).toBe(JSON.stringify(contrast.expected));
  });

  it("accepts by ROI when the ROI after equals the ROI now, and by RI when RI is 0", () => {
    expect(calculateInvestmentCenter(ma13Contrasts.roiEqual.inputs)).toMatchObject({
      decision: { byRoi: "accept", goalConflict: false },
    });
    expect(calculateInvestmentCenter(ma13Contrasts.residualIncomeZero.inputs)).toMatchObject({
      decision: { byRoi: "reject", byResidualIncome: "accept", goalConflict: true },
    });
  });

  it.each([
    ["sample", ma13.inputs],
    ...Object.entries(ma13Contrasts).map(([k, c]) => [k, c.inputs]),
  ])(
    "%s: ROI is exactly margin × turnover; the RI change is exactly the project's RI",
    (_, inputs) => {
      if (typeof inputs === "string") throw new Error("inputs");
      if ((inputs.projectInvestment === "") !== (inputs.projectIncome === "")) return;
      const { current, project, after } = exactInvestmentCenter(inputs);
      expect(equal(current.roi, product(current.margin, current.turnover))).toBe(true);
      if (project && after)
        expect(equal(after.residualIncomeChange, project.residualIncome)).toBe(true);
    },
  );
});

describe("MA-13 reverse conflict, precision and limits", () => {
  it("case 6: a manager judged by ROI accepts a project residual income rejects", () => {
    expect(ma13Contrasts.reverseConflict.expected.decision).toEqual({
      byRoi: "accept",
      byResidualIncome: "reject",
      goalConflict: true,
    });
  });

  // Exact money as cents over a power of ten, e.g. "49.9995" is 4,999.95 cents.
  const cents = (text: string): Ratio => {
    const [integer = "", fraction = ""] = text.split(".");
    return { n: BigInt(integer + fraction) * 100n, d: 10n ** BigInt(fraction.length) };
  };
  it.each([
    ["7", ma13Contrasts.precision, "49.9995", "50.0005"],
    ["7b", ma13Contrasts.shownCentApart, "49.995", "50.005"],
    ["7c", ma13Contrasts.negativeHalf, "49.995", "-149.995"],
  ] as const)("case %s: exact required return and RI behind each rounded one", (_, c, req, ri) => {
    const { current } = exactInvestmentCenter(c.inputs);
    expect(equal(current.requiredReturn, cents(req))).toBe(true);
    expect(equal(current.residualIncome, cents(ri))).toBe(true);
  });

  it("case 7b shows 50.00 + 50.01, a cent above the shown income; 7c rounds −149.995 away from zero", () => {
    const shown = ma13Contrasts.shownCentApart.expected.current;
    expect([shown.requiredReturn, shown.residualIncome]).toEqual(["50.00", "50.01"]);
    expect(ma13Contrasts.negativeHalf.expected.current.residualIncome).toBe("-150.00");
    const third = exactInvestmentCenter(ma13Contrasts.oneThird.inputs).current;
    expect(equal(third.roi, { n: 1n, d: 3n })).toBe(true);
  });

  it("calculates every field at its upper limit without overflow or lost precision", () => {
    const inputs = {
      sales: MAX,
      operatingIncome: MAX,
      averageAssets: MAX,
      requiredRate: "100.00",
      projectInvestment: MAX,
      projectIncome: `-${MAX}`,
    };
    expect(calculateInvestmentCenter(inputs)).toEqual({
      current: {
        margin: "100.00",
        turnover: "1.00",
        roi: "100.00",
        requiredReturn: MAX,
        residualIncome: "0.00",
      },
      project: { roi: "-100.00", requiredReturn: MAX, residualIncome: "-2000000000000.00" },
      after: {
        operatingIncome: "0.00",
        averageAssets: "2000000000000.00",
        roi: "0.00",
        requiredReturn: "2000000000000.00",
        residualIncome: "-2000000000000.00",
        roiChange: "-100.00",
        residualIncomeChange: "-2000000000000.00",
      },
      decision: { byRoi: "reject", byResidualIncome: "reject", goalConflict: false },
    });
  });

  it("refuses one project field without the other; both empty calculate", () => {
    const issue = { status: "invalid", issues: [{ code: "project_incomplete" }] };
    expect(calculateInvestmentCenter({ ...ma13.inputs, projectInvestment: "" })).toEqual(issue);
    expect(calculateInvestmentCenter({ ...ma13.inputs, projectIncome: "" })).toEqual(issue);
    const none = { ...ma13.inputs, projectInvestment: "", projectIncome: "" };
    expect(calculateInvestmentCenter(none)).toMatchObject({
      project: null,
      after: null,
      decision: null,
    });
  });
});

/** Each field's N (accepted) and N+1 (refused, with its code), at every bound of D1007. */
const bounds: readonly [InvestmentCenterField, string, string, string][] = [
  ["sales", "0.01", "0", "too_small"],
  ["sales", MAX, "1000000000000.01", "too_large"],
  ["operatingIncome", MAX, "1000000000000.01", "too_large"],
  ["operatingIncome", `-${MAX}`, "-1000000000000.01", "too_small"],
  ["averageAssets", "0.01", "0.00", "too_small"],
  ["averageAssets", MAX, "1000000000000.01", "too_large"],
  ["requiredRate", "0", "-0.01", "too_small"],
  ["requiredRate", "100", "100.01", "too_large"],
  ["requiredRate", "15.25", "15.255", "invalid_decimal"],
  ["projectInvestment", "0.01", "0", "too_small"],
  ["projectInvestment", MAX, "1000000000000.01", "too_large"],
  ["projectIncome", `-${MAX}`, "-1000000000000.01", "too_small"],
  ["sales", "1.25", "1.255", "invalid_decimal"],
];

describe("MA-13 field rules (D900)", () => {
  it.each(bounds)("%s: %s is accepted, %s is refused", (field, at, past, code) => {
    expect(investmentCenterFieldIssue(field, at)).toBeUndefined();
    expect(investmentCenterFieldIssue(field, past)).toBe(code);
    const inputs = (value: string) => ({ ...ma13.inputs, [field]: value });
    expect(investmentCenterInputSchema.safeParse(inputs(at)).success).toBe(true);
    const refused = investmentCenterInputSchema.safeParse(inputs(past));
    expect(refused.error?.issues).toMatchObject([{ path: [field], message: code }]);
  });

  it("lets only the project fields be empty", () => {
    expect(investmentCenterFieldIssue("projectInvestment", "")).toBeUndefined();
    expect(investmentCenterFieldIssue("projectIncome", "")).toBeUndefined();
    expect(investmentCenterFieldIssue("sales", "")).toBe("invalid_decimal");
  });

  it("names as signed exactly the fields whose rule takes -1 (D1303)", () => {
    for (const field of investmentCenterFields)
      expect(isInvestmentCenterSignedField(field), field).toBe(
        investmentCenterFieldIssue(field, "-1") === undefined,
      );
  });

  it("rejects a sent result and extra fields", () => {
    const sent = { ...ma13.inputs, result: ma13.expected };
    expect(investmentCenterInputSchema.safeParse(sent).success).toBe(false);
    expect(investmentCenterInputSchema.safeParse({ ...ma13.inputs, note: "x" }).success).toBe(
      false,
    );
  });
});

describe("MA-13 claims (AUDIT-08, D1158 ⑥)", () => {
  const breaksEven = (inputs: typeof ma13.inputs) =>
    investmentCenterClaims(inputs).projectBreaksEven;

  it("breaks even only when the project's exact residual income is 0", () => {
    expect(breaksEven(investmentCenterBreaksEven)).toBe(true);
    expect(breaksEven(ma13.inputs)).toBe(false);
  });

  it("does not break even without a project", () => {
    expect(breaksEven({ ...ma13.inputs, projectInvestment: "", projectIncome: "" })).toBe(false);
  });

  it("reads the exact residual income, not the 0.00 shown for +0.0015", () => {
    const result = calculateInvestmentCenter(investmentCenterRoundsToZero);
    if ("status" in result) throw new Error("the inputs are valid");
    expect(result.project?.residualIncome).toBe("0.00");
    expect(breaksEven(investmentCenterRoundsToZero)).toBe(false);
  });
});
