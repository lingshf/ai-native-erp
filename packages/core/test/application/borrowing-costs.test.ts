// FAMA-50 (D1149) AC 1–3: FA-25's hand-calculated figures and contrasts 2–12″ in every key and its
// order; cases 9′ and 13–13‴'s field errors and the other codes; the strict wire schema; and each
// claim value against its counterexample, decided from unrounded facts. Properties over random
// input are in borrowing-costs-properties.test.ts.
import {
  AiInterpretService,
  type BorrowingCostsInput,
  borrowingCostsInputSchema,
  calculateBorrowingCosts,
  readInterpretContext,
} from "@erp/core/application";
import {
  fa25BorrowingCosts as fa25,
  fa25Contrasts as contrasts,
  fa25FieldErrors as fieldErrors,
  fa25Inputs,
} from "@erp/core/textbook";
import { borrowingCostsScope } from "../../src/application/ai-interpret-scopes/borrowing-costs.ts";
import { describe, expect, it, vi } from "vitest";

// Counts every calculation: the claims are decided once inside each `calculateBorrowingCosts`.
const claimsCalls = vi.hoisted(() => ({ count: 0 }));
vi.mock("../../src/contracts/borrowing-costs-claims.ts", async (original) => {
  const actual = await original<typeof import("../../src/contracts/borrowing-costs-claims.ts")>();
  return {
    ...actual,
    borrowingCostsClaims: (...args: Parameters<typeof actual.borrowingCostsClaims>) => {
      claimsCalls.count += 1;
      return actual.borrowingCostsClaims(...args);
    },
  };
});

const issuesOf = (input: BorrowingCostsInput) => {
  const result = calculateBorrowingCosts(input);
  return result.status === "fieldIssues" ? result.issues : [];
};
const codesOf = (changes: Partial<BorrowingCostsInput>) =>
  issuesOf({ ...fa25Inputs, ...changes }).map(({ path, code }) => `${path.join(".")} ${code}`);
const claimsOf = (name: keyof typeof contrasts) => {
  const result = calculateBorrowingCosts(contrasts[name].inputs);
  if (result.status !== "calculated") throw new Error(`no figures for ${name}`);
  return result.claims;
};

describe("FA-25 borrowing costs", () => {
  it("matches every hand-calculated figure, keys in order", () => {
    expect(JSON.stringify(calculateBorrowingCosts(fa25.inputs))).toBe(
      JSON.stringify(fa25.expected),
    );
  });

  it.each(Object.entries(contrasts))("matches the %s contrast in every key", (_, contrast) => {
    expect(JSON.stringify(calculateBorrowingCosts(contrast.inputs))).toBe(
      JSON.stringify(contrast.expected),
    );
  });

  it("2e, 2e′ and 2e″ show the same figures and differ only in the general claim", () => {
    const { claims: atCap, ...shown } = contrasts.atCap.expected;
    for (const name of ["aCentMore", "aCentLess"] as const) {
      const { claims, ...figures } = contrasts[name].expected;
      expect(figures).toEqual(shown);
      expect({ ...claims, general: atCap.general }).toEqual(atCap);
    }
  });
});

describe("FA-25 field rules", () => {
  it("9′: a monthly idle yield × 12 above the rate", () => {
    expect(issuesOf(fieldErrors.idleRate)).toEqual([
      { path: ["specific", "idleYield"], code: "idle_rate" },
    ]);
    expect(codesOf({ specific: { principal: "0.00", rate: "6", idleYield: "0.51" } })).toEqual([]);
  });

  it("13: the end before the start is `order` alone, with no `outside`", () => {
    expect(issuesOf(fieldErrors.order)).toEqual([{ path: ["end"], code: "order" }]);
  });

  it("13′: an interruption needs both months, and in order", () => {
    expect(issuesOf(fieldErrors.interruptionEnd)).toEqual([
      { path: ["interruption", "to"], code: "required" },
    ]);
    expect(codesOf({ interruption: { from: "8", to: "5", abnormal: false } })).toEqual([
      "interruption.to order",
    ]);
  });

  it("13″: the interruption's end and an expenditure outside the period", () => {
    expect(issuesOf(fieldErrors.outside)).toEqual([
      { path: ["interruption", "to"], code: "outside" },
      { path: ["expenditures", 2, "month"], code: "outside" },
    ]);
  });

  it("13‴: a month of 13 and a yield over 100%", () => {
    expect(issuesOf(fieldErrors.outOfRange)).toEqual([
      { path: ["specific", "idleYield"], code: "out_of_range" },
      { path: ["expenditures", 2, "month"], code: "out_of_range" },
    ]);
  });

  it("amounts, percentages and months by their own rules", () => {
    const general = (principal: string, rate = "5") => ({ general: [{ principal, rate }] });
    expect(codesOf(general("0.00"))).toEqual(["general.0.principal out_of_range"]);
    expect(codesOf(general("1000000000.00"))).toEqual(["general.0.principal too_large"]);
    expect(codesOf(general("1.234"))).toEqual(["general.0.principal invalid"]);
    expect(codesOf(general("1.00", "5.001"))).toEqual(["general.0.rate invalid"]);
    expect(codesOf(general("1.00", ""))).toEqual(["general.0.rate required"]);
    expect(codesOf({ start: "1.5" })).toEqual(["start invalid"]);
    expect(codesOf({ start: "0" })).toEqual(["start out_of_range"]);
  });

  it("the wire schema takes exactly the inputs and carries the codes", () => {
    const fails = (input: unknown) => !borrowingCostsInputSchema.safeParse(input).success;
    expect(fails({ ...fa25Inputs, result: fa25.expected })).toBe(true);
    expect(fails({ ...fa25Inputs, status: "calculated" })).toBe(true);
    expect(fails({ ...fa25Inputs, start: "1".repeat(21) })).toBe(true);
    expect(fails({ ...fa25Inputs, general: Array(4).fill(fa25Inputs.general[0]) })).toBe(true);
    expect(fails({ ...fa25Inputs, expenditures: [] })).toBe(true);
    const { interruption: _, ...missing } = fa25Inputs;
    expect(fails(missing)).toBe(true);
    const none = { ...fa25Inputs, interruption: null, general: [] };
    expect(borrowingCostsInputSchema.parse(none)).toEqual(none);
    const parsed = borrowingCostsInputSchema.safeParse(fieldErrors.outside);
    expect(parsed.error?.issues.map(({ path, message }) => [path, message])).toEqual([
      [["interruption", "to"], "outside"],
      [["expenditures", 2, "month"], "outside"],
    ]);
  });
});

describe("FA-25 claims (S62 rules 23, 27 and 31)", () => {
  // Each value with the cases the task book gives as its own; no other case says it.
  it.each([
    ["suspension", "noneEntered", "midYear"],
    ["suspension", "normal", "normal"],
    ["suspension", "notLongEnough", "threeMonths"],
    ["period", "none", "allSuspended"],
    ["specific", "absent", "noSpecific"],
    ["idle", "notApplicable", "noSpecific"],
    ["idle", "noCapitalisedMonths", "allSuspended"],
    ["idle", "noYield", "smallest"],
    ["idle", "noIdleFunds", "december"],
    ["idle", "positive", "smallestIdle"],
    ["specificAllocation", "notApplicable", "noSpecific"],
    ["specificAllocation", "noInterest", "specificAtZero"],
    ["specificAllocation", "noCapitalisedMonths", "allSuspended"],
    ["specificAllocation", "all", "threeMonths"],
    ["general", "noCapitalisedMonths", "allSuspended"],
    ["general", "noExcess", "noExcess"],
    ["general", "noGeneralBorrowing", "noGeneral"],
    ["general", "noInterest", "generalAtZero"],
    ["general", "atCap", "atCap"],
    ["general", "belowCap", "aCentMore"],
    ["general", "capped", "aCentLess"],
  ] as const)("%s is %s in %s", (claim, value, name) => {
    expect(claimsOf(name)[claim]).toBe(value);
  });

  it("the sample is suspended, earns on idle funds, expenses part and is below the cap", () => {
    expect(calculateBorrowingCosts(fa25.inputs)).toMatchObject({ claims: fa25.expected.claims });
  });

  it("12′: income on idle funds that rounds to 0.00 is still positive", () => {
    expect(contrasts.smallestIdle.expected.idleIncome).toBe("0.00");
    expect(claimsOf("smallestIdle").idle).toBe("positive");
  });
});

describe("FA-25 interpret calculates once (D1149)", () => {
  const request = {
    company: "AI",
    month: "2026-01",
    scope: { kind: "borrowingCosts", input: fa25.inputs },
    teaching: false,
    language: "zh",
  } as const;

  it("accepts only validates, with no calculation, and still rejects field issues", () => {
    claimsCalls.count = 0;
    expect(borrowingCostsScope.accepts(request as never)).toBe(true);
    const invalid = { ...request, scope: { ...request.scope, input: fieldErrors.idleRate } };
    expect(borrowingCostsScope.accepts(invalid as never)).toBe(false);
    expect(claimsCalls.count).toBe(0);
  });

  it("a valid request is calculated exactly once on its way to the model", async () => {
    const port = { complete: async () => "answer" };
    const reads = { context: () => readInterpretContext(undefined as never, request as never) };
    claimsCalls.count = 0;
    const answer = await new AiInterpretService(reads, port as never).interpret(request as never);
    expect(answer).toEqual({ status: "answer", text: "answer" });
    expect(claimsCalls.count).toBe(1);
  });
});
