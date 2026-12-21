import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import {
  CAPITAL_BUDGET_MAX_YEARS,
  type CapitalBudgetInputs,
  calculateCapitalBudget,
  capitalBudgetClaims,
  capitalBudgetInputSchema,
  interpretInstruction,
} from "@erp/core/application";
import {
  type CapitalBudgetField,
  capitalBudgetFieldIssues,
  isCapitalBudgetSignedField,
  npvExact,
} from "@erp/core/contracts/capital-budgeting";
import { ma6CapitalBudgeting as ma6 } from "@erp/core/textbook";
import { interpretScopes } from "../../src/application/ai-interpret-scopes/registry.ts";
import { openApiDocument } from "../../src/contracts/openapi/index.ts";

// FAMA-13 (MA-6, D904): payback, NPV, PI and IRR on exact rationals, rounded once for display.
const sample: CapitalBudgetInputs = { ...ma6.inputs, cashFlows: [...ma6.inputs.cashFlows] };
const result = (overrides: Partial<CapitalBudgetInputs> = {}) => {
  const value = calculateCapitalBudget({ ...sample, ...overrides });
  if (value.status !== "result") throw new Error(JSON.stringify(value.issues));
  return value;
};
const cents = (text: string) => BigInt(text.replace(".", ""));
const flows = (investment: string, cashFlows: string[]) =>
  result({ initialInvestment: investment, cashFlows });
/** The exact NPV's sign at a rate, and its value rounded half away from zero to the cent. */
function exactNpv(ratePercent: string) {
  const { numerator, denominator } = npvExact(sample, ratePercent);
  const sign = (numerator < 0n ? -1n : 1n) * (denominator < 0n ? -1n : 1n);
  const magnitude = (numerator < 0n ? -numerator : numerator) * 100n;
  const divisor = denominator < 0n ? -denominator : denominator;
  return { sign, cents: sign * ((2n * magnitude + divisor) / (2n * divisor)) };
}

describe("calculateCapitalBudget: MA-6 (display layer)", () => {
  it("reproduces every row and the five measures of the hand calculation", () => {
    const { expected } = ma6;
    expect(result()).toEqual({
      status: "result",
      years: expected.years,
      presentValueTotal: expected.presentValueTotal,
      npv: expected.npv,
      profitabilityIndex: expected.profitabilityIndex,
      payback: expected.payback,
      discountedPayback: expected.discountedPayback,
      irr: { status: "value", rate: expected.irr },
    });
  });

  it("totals the exact values: the shown rows add up to one cent less than the shown total", () => {
    const { years, presentValueTotal, npv } = result();
    // Display layer: the five rounded present values, added after rounding.
    const shownSum = years.reduce((total, row) => total + cents(row.presentValue), 0n);
    expect(shownSum).toBe(cents(ma6.expected.shownPresentValueSum));
    expect(presentValueTotal).toBe("119932.82");
    expect(shownSum).not.toBe(cents(presentValueTotal));
    // The last cumulative present value is the NPV, never the rounded rows minus the investment.
    expect(years.at(-1)?.cumulativePresentValue).toBe(npv);
    expect(npv).not.toBe(ma6.expected.roundedRowsNpv);
  });
});

describe("npvExact (exact layer)", () => {
  it("brackets the shown IRR of 17.23% and gives −6,262.86 at 20%", () => {
    expect(exactNpv("17.225").sign).toBe(1n);
    expect(exactNpv("17.235").sign).toBe(-1n);
    expect(exactNpv("20").cents).toBe(cents(ma6.expected.npvAt20));
  });
});

describe("calculateCapitalBudget: edges", () => {
  it("shows a payback that is never reached as null", () => {
    const never = flows("100000", ["10000", "10000"]);
    expect(never.payback).toBeNull();
    expect(never.discountedPayback).toBeNull();
  });

  it("at a rate of 0, the NPV is the cash flows' sum less the investment", () => {
    expect(result({ discountRate: "0" }).npv).toBe("60000.00");
    expect(
      result({ initialInvestment: "100", discountRate: "0", cashFlows: ["10", "20"] }).npv,
    ).toBe("-70.00");
  });

  it("keeps 30 years of 1,000,000,000,000 exact", () => {
    const thirty = Array.from({ length: CAPITAL_BUDGET_MAX_YEARS }, () => "1000000000000");
    const atZero = result({
      initialInvestment: "1000000000000",
      discountRate: "0",
      cashFlows: thirty,
    });
    expect(atZero.presentValueTotal).toBe("30000000000000.00");
    expect(atZero.npv).toBe("29000000000000.00");
    // Python Fraction: 6,853,558,177,574.4141…
    const atRate = result({
      initialInvestment: "1000000000000",
      discountRate: "12.3456",
      cashFlows: thirty,
    });
    expect(atRate.npv).toBe("6853558177574.41");
  });

  it("answers the IRR in one of three states, never a stand-in number", () => {
    // ① no root: nothing comes back
    expect(flows("100", ["0", "0"]).irr).toEqual({
      status: "notApplicable",
      reason: "noSignChange",
    });
    // ② two roots (10% and 20%) are not searched for
    expect(flows("100", ["230", "-132"]).irr).toEqual({
      status: "notApplicable",
      reason: "multipleSignChanges",
    });
    // ③ the flows just repay the investment
    expect(flows("100", ["50", "50"]).irr).toEqual({ status: "value", rate: "0.00" });
    // ④ a loss is a negative rate
    expect(flows("100", ["90"]).irr).toEqual({ status: "value", rate: "-10.00" });
    // ⑤ −99.5% lies below the searched range
    expect(flows("100", ["0.50"]).irr).toEqual({ status: "notApplicable", reason: "outOfRange" });
  });
});

describe("calculateCapitalBudget: input limits", () => {
  it("accepts each limit and refuses the next value", () => {
    const accepted: Partial<CapitalBudgetInputs>[] = [
      { initialInvestment: "1000000000000" },
      { initialInvestment: "0.01" },
      { discountRate: "100" },
      { discountRate: "0.0001" },
      { discountRate: "10.1234" },
      { cashFlows: ["1000000000000", "-1000000000000.00"] },
    ];
    for (const value of accepted) expect(result(value).status).toBe("result");
    expect(
      calculateCapitalBudget({
        initialInvestment: "1000000000000.01",
        discountRate: "100.0001",
        cashFlows: ["-1000000000000.01", "1.234", "1e3"],
      }),
    ).toEqual({
      status: "invalid",
      issues: [
        { field: "initialInvestment", code: "too_large" },
        { field: "discountRate", code: "too_large" },
        { field: "cashFlows", year: 1, code: "too_large" },
        { field: "cashFlows", year: 2, code: "invalid_decimal" },
        { field: "cashFlows", year: 3, code: "invalid_decimal" },
      ],
    });
  });

  it("refuses an investment of 0 or below and a rate of 101% or more decimals", () => {
    const issues = (inputs: Partial<CapitalBudgetInputs>) => {
      const value = calculateCapitalBudget({ ...sample, ...inputs });
      return value.status === "invalid" ? value.issues : [];
    };
    expect(issues({ initialInvestment: "0" })).toEqual([
      { field: "initialInvestment", code: "not_positive" },
    ]);
    expect(issues({ initialInvestment: "-1" })).toEqual([
      { field: "initialInvestment", code: "invalid_decimal" },
    ]);
    expect(issues({ discountRate: "101" })).toEqual([{ field: "discountRate", code: "too_large" }]);
    expect(issues({ discountRate: "10.00001" })).toEqual([
      { field: "discountRate", code: "invalid_decimal" },
    ]);
    expect(issues({ discountRate: "10.12345" })).toEqual([
      { field: "discountRate", code: "invalid_decimal" },
    ]);
  });

  it("takes 1 to 30 years and refuses 0 or 31 without cutting", () => {
    const years = (count: number) => Array.from({ length: count }, () => "1000");
    expect(result({ cashFlows: years(30) }).years).toHaveLength(30);
    for (const count of [0, 31])
      expect(calculateCapitalBudget({ ...sample, cashFlows: years(count) })).toEqual({
        status: "invalid",
        issues: [{ field: "cashFlows", code: "years_out_of_range" }],
      });
  });

  it("names as signed exactly the fields whose rule takes -1 (D1303)", () => {
    const fields = Object.keys(sample) as CapitalBudgetField[];
    const minusOne = (field: CapitalBudgetField) =>
      field === "cashFlows" ? { cashFlows: ["-1"] } : { [field]: "-1" };
    const takesMinusOne = (field: CapitalBudgetField) =>
      !capitalBudgetFieldIssues({ ...sample, ...minusOne(field) }).some((i) => i.field === field);
    expect(fields).toHaveLength(3);
    for (const field of fields)
      expect(isCapitalBudgetSignedField(field), field).toBe(takesMinusOne(field));
  });
});

describe("capitalBudgetInputSchema", () => {
  it("accepts exactly the three fields, strings only", () => {
    expect(capitalBudgetInputSchema.safeParse(sample).success).toBe(true);
    const { discountRate: _, ...two } = sample;
    for (const value of [
      two,
      { ...sample, npv: "1" },
      { ...sample, discountRate: 10 },
      { ...sample, cashFlows: [] },
      { ...sample, cashFlows: ["1.234"] },
    ])
      expect(capitalBudgetInputSchema.safeParse(value).success).toBe(false);
  });

  it("lets 60 years and a 4-place rate through, refusing 61 and 5 places (D912)", () => {
    const parse = (inputs: Partial<CapitalBudgetInputs>) =>
      capitalBudgetInputSchema.safeParse({ ...sample, ...inputs }).success;
    const years = (count: number) => Array.from({ length: count }, () => "1000");
    expect([parse({ cashFlows: years(60) }), parse({ cashFlows: years(61) })]).toEqual([
      true,
      false,
    ]);
    const rate = (discountRate: string) => parse({ discountRate });
    expect([rate("10.1234"), rate("10.12345")]).toEqual([true, false]);
  });

  it("publishes the same three strict fields in OpenAPI", () => {
    const { scope } = openApiDocument.components.schemas.AiInterpretRequest.properties;
    const member = scope.oneOf.find(
      (option: { properties: { kind: { const: string } } }) =>
        option.properties.kind.const === "capitalBudget",
    );
    expect(member.properties.inputs).toMatchObject({
      type: "object",
      required: ["initialInvestment", "discountRate", "cashFlows"],
      additionalProperties: false,
    });
  });
});

describe("performance (recorded, acceptance 7)", () => {
  it("times 100 IRR calculations of 30 years at a 4-decimal rate", () => {
    const thirty = Array.from({ length: 30 }, (_value, index) => `${12345 + index * 1000}.67`);
    const times: number[] = [];
    for (let run = 0; run < 100; run += 1) {
      const start = performance.now();
      const { irr } = result({
        initialInvestment: "250000",
        discountRate: "8.1234",
        cashFlows: thirty,
      });
      times.push(performance.now() - start);
      expect(irr.status).toBe("value");
    }
    times.sort((a, b) => a - b);
    console.info(`FAMA-13 IRR p95 over 100 runs: ${times[94]?.toFixed(2)} ms (budget 50 ms)`);
  });
});

describe("capitalBudgetClaims and its Copilot hook (AUDIT-12 MA6-1, D1161)", () => {
  const unitCase = { initialInvestment: "100", discountRate: "10", cashFlows: ["110"] };
  const outOfRange = { ...unitCase, cashFlows: ["1200"] };
  const multipleSignChanges = { ...unitCase, cashFlows: ["330", "-242"] };
  const noSignChange = { ...unitCase, cashFlows: ["0", "-10"] };
  const shown = (inputs: CapitalBudgetInputs) => {
    const value = calculateCapitalBudget(inputs);
    if (value.status !== "result") throw new Error(JSON.stringify(value.issues));
    return value;
  };
  const claimsOf = (inputs: CapitalBudgetInputs) => capitalBudgetClaims(inputs, shown(inputs));
  const hookFor = (inputs: CapitalBudgetInputs) =>
    interpretScopes.capitalBudget.claims?.({
      scope: "capitalBudget",
      teaching: false,
      language: "en",
      inputs,
      result: calculateCapitalBudget(inputs),
    }) ?? "";
  const atRate = "At `context.inputs.discountRate` percent the net present value is";
  const rounded = "The shown `npv` is rounded to the cent";

  it("reads the sign of the unrounded NPV, and when the shown 0.00 hides it", () => {
    expect(claimsOf(sample)).toEqual({ npvAtRate: "positive", shownNpvRounded: false });
    expect(claimsOf(unitCase)).toEqual({ npvAtRate: "zero", shownNpvRounded: false });
    expect(shown({ ...unitCase, discountRate: "10.004" }).npv).toBe("0.00");
    expect(claimsOf({ ...unitCase, discountRate: "10.004" })).toEqual({
      npvAtRate: "negative",
      shownNpvRounded: true,
    });
    expect(claimsOf({ ...unitCase, discountRate: "9.996" })).toEqual({
      npvAtRate: "positive",
      shownNpvRounded: true,
    });
  });

  it("compares the return with the rate when the IRR applies", () => {
    expect(hookFor(sample)).toBe(`${atRate} positive: say the project earns more than that rate.`);
    expect(hookFor(unitCase)).toBe(
      `${atRate} exactly zero: say the project earns exactly that rate, adding and losing no value; do not say it earns more or less.`,
    );
    expect(hookFor({ ...unitCase, discountRate: "10.004" })).toBe(
      `${atRate} negative: say the project earns less than that rate. ${rounded}; the sign above is from the unrounded value.`,
    );
    expect(hookFor({ ...unitCase, discountRate: "9.996" })).toContain(rounded);
  });

  it.each([
    ["outOfRange", outOfRange, "positive", "positive: say the project adds value"],
    [
      "multipleSignChanges",
      multipleSignChanges,
      "zero",
      "exactly zero: say the project neither adds nor loses value",
    ],
    ["noSignChange", noSignChange, "negative", "negative: say the project loses value"],
  ] as const)(
    "%s: says only whether value is added at the rate, comparing no rate of return",
    (reason, inputs, sign, said) => {
      const result = shown(inputs);
      expect(result.irr).toEqual({ status: "notApplicable", reason });
      expect(claimsOf(inputs).npvAtRate).toBe(sign);
      const hook = hookFor(inputs);
      expect(hook).toBe(`${atRate} ${said} at that rate, and compare it with no rate of return.`);
      expect(hook).not.toContain("earns");
      expect(hook).not.toContain("no single rate");
    },
  );

  it("adds nothing for an invalid result", () => {
    expect(hookFor({ ...unitCase, cashFlows: [] })).toBe("");
  });

  it("no longer asks the fixed instruction whether the project earns more than the rate", () => {
    expect(interpretInstruction(true, "capitalBudget")).not.toContain("earns more than");
  });
});
