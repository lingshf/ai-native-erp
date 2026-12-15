import {
  type AiInterpretContext,
  aiInterpretLimits,
  type OptimalCashBalanceClaims,
  type OptimalCashBalanceInput,
  optimalCashBalanceClaimValues,
} from "@erp/core/application";
import {
  ma26Contrasts as cases,
  ma26Column as column,
  ma26OptimalCashBalance as ma26,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  NEVER,
  optimalCashBalanceContext,
} from "./support/demo-answer-cases-optimal-cash-balance.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/optimal-cash-balance-claim-patterns.ts";

// FAMA-61 (D1233 ④) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, and says each position's sentence only in that position's cases, with
// and without the principles (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s70-optimal-cash-balance.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: OptimalCashBalanceInput, teaching = true) =>
  demoInterpretAnswer({
    ...optimalCashBalanceContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: OptimalCashBalanceInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [["sample", ma26.inputs], ...Object.entries(cases).map(([n, c]) => [n, c.inputs])];
const claimCases = (named as [string, OptimalCashBalanceInput][]).map(
  ([name, input]) => [name, input, optimalCashBalanceContext(input).result.claims] as const,
);

type Mode = readonly [Language, boolean];
const modes: readonly Mode[] = [
  ["zh", true],
  ["zh", false],
  ["en", true],
  ["en", false],
];
const modeName = ([language, teaching]: Mode) => `${language}${teaching ? "+principles" : ""}`;

/**
 * Each quoted slot at its widest rendered value (D1233 宽度, rule 35), not a case's: T and C0
 * 17 characters, F 13, K 6; C* 18, the optimal column's costs 16 and its conversions 12; the
 * current total 30 and its conversions 20; Δ 31 (a minus and 30). The position is set apart: the
 * bound is of the text, whichever position the figures would give.
 */
const AMOUNT = "99999999999.99";
const widestInput = {
  cashRequirement: AMOUNT,
  conversionCost: "99999999.99",
  opportunityRate: "100.00",
  currentBalance: AMOUNT,
} satisfies OptimalCashBalanceInput;
const COST = "9999999999.99";
const WIDE = "999999999999999999999.99";
const widestResult = {
  optimal: column("999999999999.99", COST, COST, COST, "9999999.99"),
  current: column(AMOUNT, WIDE, WIDE, WIDE, "9999999999999.99"),
  delta: `-${WIDE}`,
};

function boundOf([language, teaching]: Mode, claims: OptimalCashBalanceClaims) {
  const context = {
    scope: "optimalCashBalance",
    language,
    teaching,
    input: widestInput,
    result: { ...widestResult, claims },
  } as const;
  return demoInterpretAnswer(context as AiInterpretContext).length;
}

/** The widest structural answer of a mode: every position at the widest slots. */
const structuralBound = (mode: Mode) =>
  Math.max(
    ...optimalCashBalanceClaimValues.position.map((position) => boundOf(mode, { position })),
  );

describe("demoOptimalCashBalance", () => {
  it("the sample: T, F and K, C* and its costs, C0, the position and Δ, principles", () => {
    const zh = answer("zh", ma26.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "全年现金需求 360,000.00，每次转换成本 300.00，机会成本率 6.00%。",
      "C* = √(2TF/K) ≈ 60,000.00：机会成本 1,800.00，交易成本 1,800.00，总成本 3,600.00，转换次数 6.00。",
      "现行持有量 100,000.00：总成本 4,080.00，转换次数 3.60。",
      "现行现金持有量 100,000.00 高于最佳现金持有量 60,000.00。",
      "按现行持有量计算的总成本减去最佳持有量的总成本为 480.00。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma26.inputs)).toContain(
      "The current cash balance 100,000.00 is above the optimal cash balance 60,000.00.",
    );
  });

  it.each(claimCases)("%s says only its own position's sentence", (_, input, claims) => {
    for (const text of everyAnswer(input)) {
      const { said, unsaid } = claimExpectations(claims);
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("b1: Δ 0.00 does not change the position; w2's Δ beyond 2⁵³ cents is quoted exactly", () => {
    const b1 = answer("zh", cases.centBelow.inputs);
    expect(b1).toContain("低于最佳现金持有量 60,000.00");
    expect(b1).toContain("总成本为 0.00。");
    expect(answer("zh", cases.widestDelta.inputs)).toContain(
      "总成本为 999,999,999,899,855,278,640.46。",
    );
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma26.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma26.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma26.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", ma26.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every position at the widest slots fits", () => {
    const bounds = Object.fromEntries(modes.map((mode) => [modeName(mode), structuralBound(mode)]));
    console.info("MA-26 structural bounds", bounds);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990 legal measurement: the sample and every valid contrast, w2 and w5 included", () => {
    expect(named.map(([name]) => name)).toEqual(
      expect.arrayContaining(["widestDelta", "widestCosts"]),
    );
    const inputs = (named as [string, OptimalCashBalanceInput][]).map(([, input]) => input);
    const measured = Object.fromEntries(
      modes.map(([language, teaching]) => [
        modeName([language, teaching]),
        Math.max(...inputs.map((input) => answer(language, input, teaching).length)),
      ]),
    );
    console.info("MA-26 legal measured maximums", measured);
    for (const length of Object.values(measured))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all three positions", () => {
    const entry = searchEntries.find(({ scope }) => scope === "optimalCashBalance");
    if (!entry?.claim) throw new Error("optimalCashBalance is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => OptimalCashBalanceClaims;
    const covered = new Set(startsOf(entry).map(({ inputs }) => claim(inputs).position));
    expect([...covered].sort()).toEqual([...optimalCashBalanceClaimValues.position].sort());
  });
});
