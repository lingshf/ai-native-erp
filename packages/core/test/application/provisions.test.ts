// FAMA-48 (D1141) AC 1–2: FA-24's hand-calculated figures and contrasts 2–12, every key and its
// order; the field rules (cases 13 and 13′) and the strict wire shape of each mode.
import { describe, expect, it } from "vitest";
import {
  calculateProvision,
  MAX_OUTCOMES,
  type ProvisionInput,
} from "@erp/core/contracts/provisions";
import { provisionInputSchema } from "@erp/core/contracts/provisions-schema";
import {
  fa24Contrasts,
  fa24FieldErrors,
  fa24Inputs,
  fa24Outcomes,
  fa24Provisions as fa24,
} from "@erp/core/textbook";

const issuesOf = (input: ProvisionInput) => {
  const result = calculateProvision(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const codesOf = (input: ProvisionInput) => issuesOf(input).map(({ code }) => code);
const shownAs = (input: ProvisionInput) => JSON.stringify(calculateProvision(input));
const range = { ...fa24FieldErrors.order, low: "300000.00", high: "500000.00" };

describe("FA-24 provisions", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(shownAs(fa24.inputs)).toBe(JSON.stringify(fa24.expected));
  });

  it.each(Object.entries(fa24Contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(shownAs(contrast.inputs)).toBe(JSON.stringify(contrast.expected));
  });

  it("a single outcome is its own most likely one; ties only at the top", () => {
    const one = { ...fa24Inputs, mode: "single" as const, outcomes: [fa24Outcomes[1]] };
    expect(codesOf({ ...one, outcomes: [{ amount: "300000.00", probability: "100" }] })).toEqual(
      [],
    );
    const lowTie = [
      { amount: "500.00", probability: "60" },
      { amount: "100.00", probability: "20" },
      { amount: "200.00", probability: "20" },
    ];
    expect(calculateProvision({ ...one, outcomes: lowTie })).toMatchObject({
      status: "calculated",
      bestEstimate: "500.00",
    });
  });
});

describe("FA-24 field rules", () => {
  it("case 13: the sum, 31 years and a likelihood over 100", () => {
    expect(issuesOf(fa24FieldErrors.sumYearsLikelihood)).toEqual([
      { path: ["outcomes"], code: "sum" },
      { path: ["likelihood"], code: "out_of_range" },
      { path: ["years"], code: "out_of_range" },
    ]);
  });

  it("case 13′: a lower bound above the upper one is `order` on the upper bound", () => {
    expect(issuesOf(fa24FieldErrors.order)).toEqual([{ path: ["high"], code: "order" }]);
    expect(codesOf({ ...range, low: "500000.00", high: "500000.00" })).toEqual([]);
  });

  it("amounts are 0 to 999,999,999.99 with two places; empty is required", () => {
    expect(codesOf(fa24FieldErrors.tooLargeReimbursement)).toEqual(["too_large"]);
    expect(codesOf({ ...fa24Inputs, reimbursement: "" })).toEqual(["required"]);
    expect(codesOf({ ...fa24Inputs, reimbursement: "1.001" })).toEqual(["invalid"]);
    expect(codesOf({ ...fa24Inputs, reimbursement: "-0.01" })).toEqual(["out_of_range"]);
    expect(codesOf({ ...range, low: " " })).toEqual(["required"]);
  });

  it("percentages are 0 to 100 with two places at most; years whole, 0 to 30", () => {
    expect(codesOf(fa24FieldErrors.invalidRate)).toEqual(["invalid"]);
    expect(codesOf({ ...fa24Inputs, rate: "100", likelihood: "0" })).toEqual([]);
    expect(codesOf({ ...fa24Inputs, reimbursementCertainty: "-1" })).toEqual(["invalid"]);
    expect(codesOf({ ...fa24Inputs, years: "30" })).toEqual([]);
    expect(codesOf({ ...fa24Inputs, years: "1.5" })).toEqual(["invalid"]);
    expect(codesOf({ ...fa24Inputs, years: "" })).toEqual(["required"]);
  });

  it("the sum is only checked when every probability is valid", () => {
    const outcomes = [fa24Outcomes[0], { ...fa24Outcomes[1], probability: "x" }];
    expect(issuesOf({ ...fa24Inputs, outcomes })).toEqual([
      { path: ["outcomes", 1, "probability"], code: "invalid" },
    ]);
  });
});

describe("FA-24 wire schema", () => {
  const fails = (input: unknown) => !provisionInputSchema.safeParse(input).success;

  it("takes each mode's own keys and nothing else", () => {
    expect(provisionInputSchema.parse(fa24.inputs)).toEqual(fa24.inputs);
    expect(provisionInputSchema.parse(range)).toEqual(range);
    expect(fails({ ...fa24.inputs, result: fa24.expected })).toBe(true);
    expect(fails({ ...fa24.inputs, low: "1.00" })).toBe(true);
    expect(fails({ ...range, outcomes: fa24Outcomes })).toBe(true);
    expect(fails({ ...fa24.inputs, outcomes: [{ ...fa24Outcomes[0], name: "不出问题" }] })).toBe(
      true,
    );
    const { years: _years, ...missing } = fa24.inputs;
    expect(fails(missing)).toBe(true);
  });

  it("caps the rows at 1 to 5 and each text at 20 characters", () => {
    const rows = (count: number) => Array(count).fill({ amount: "0.00", probability: "20" });
    expect(fails({ ...fa24.inputs, outcomes: rows(MAX_OUTCOMES) })).toBe(false);
    expect(fails({ ...fa24.inputs, outcomes: rows(MAX_OUTCOMES + 1) })).toBe(true);
    expect(fails({ ...fa24.inputs, outcomes: [] })).toBe(true);
    expect(fails({ ...fa24.inputs, rate: "1".repeat(21) })).toBe(true);
    expect(fails({ ...fa24.inputs, years: 1 })).toBe(true);
  });

  it("carries the field codes; a tie passes the schema", () => {
    const parsed = provisionInputSchema.safeParse(fa24FieldErrors.order);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["high"], "order"],
    ]);
    expect(fails(fa24Contrasts.tie.inputs)).toBe(false);
  });
});
