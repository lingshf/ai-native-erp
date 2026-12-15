import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ShareBasedPaymentClaims,
  type ShareBasedPaymentInput,
} from "@erp/core/application";
import { fa29Contrasts as cases, fa29ShareBasedPayment as fa29 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  combination,
  NEVER,
  reachable,
  shareBasedPaymentContext,
} from "./support/demo-answer-cases-share-based-payment.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/share-based-payment-claim-patterns.ts";

// FAMA-58 (D1217 ③, D1219) AC 5–6: the demo answer quotes the context's own figures in the task
// book's order, in both languages; a reversal year's credit is said once, in the one reversal
// sentence; each claim value's sentence appears only in that value's cases, with and without the
// principles (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-fa-s68-share-based-payment.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: ShareBasedPaymentInput, teaching = true) =>
  demoInterpretAnswer({
    ...shareBasedPaymentContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: ShareBasedPaymentInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [["sample", fa29.inputs], ...Object.entries(cases).map(([n, c]) => [n, c.inputs])];
const claimCases = (named as [string, ShareBasedPaymentInput][]).map(
  ([name, input]) => [name, input, shareBasedPaymentContext(input).result.claims] as const,
);

/**
 * Every amount as wide as the renderer can quote it (rule 35): 22 characters grouped, the widest
 * positive (w1's premium 199,999,970,000,000.00; share capital may reach 199,999,980,000,000.00)
 * and the widest negative (w2's year 5, −79,999,992,000,000.00, here −99,999,990,000,000.00).
 * Counts at their widest: 10,000 persons, 1,000,000,000 options and shares, 9,999 exercising
 * when partial. The claims are set apart from these figures: the bound is of the text.
 */
const positive = "199999980000000.00";
const negative = "-99999990000000.00";
const widestInput = {
  ...cases.widestNegative.inputs,
  fairValue: "99999.99",
  optionsPerPerson: "100000",
  grantees: "10000",
};
const widestExercise = (exercise: ShareBasedPaymentClaims["exercise"]) =>
  exercise === "none"
    ? null
    : {
        shares: "1000000000",
        cash: positive,
        transfer: positive,
        shareCapital: positive,
        premium: positive,
        remaining: exercise === "partial" ? positive : "0.00",
      };
const persons = { none: "0", partial: "9999", full: "10000" } as const;

/** n = 5 with years 2 to `reversals` + 1 credited: the first year can never be (D1217). */
function boundOf(language: Language, teaching: boolean, reversals: number, exercise: string) {
  const claims = {
    reversal: reversals > 0 ? "some" : "none",
    exercise: exercise as ShareBasedPaymentClaims["exercise"],
  } as const;
  const years = [1, 2, 3, 4, 5].map((year) => ({
    year,
    vesting: 10000,
    cumulative: positive,
    expense: year >= 2 && year <= reversals + 1 ? negative : positive,
  }));
  const result = {
    years,
    vested: 10000,
    totalExpense: positive,
    exercise: widestExercise(claims.exercise),
    claims,
  };
  const input = { ...widestInput, exercisedPersons: persons[claims.exercise] };
  const context = { scope: "shareBasedPayment", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching: 0–4 reversal years × each exercise branch. */
function shareBasedPaymentStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teaching of [true, false])
      bounds[`${language}${teaching ? "+principles" : ""}`] = Math.max(
        ...[0, 1, 2, 3, 4].flatMap((reversals) =>
          ["none", "partial", "full"].map((exercise) =>
            boundOf(language, teaching, reversals, exercise),
          ),
        ),
      );
  return bounds;
}

describe("demoShareBasedPayment", () => {
  it("the sample: grant, each year, reversal, identity, entry and exercise, principles", () => {
    const zh = answer("zh", fa29.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "授予日每份公允价值 12.00，共授予 30,000 份。",
      "第 1 年可行权 125 人，累计 100,000.00，费用 100,000.00。",
      "第 3 年可行权 126 人，累计 302,400.00，费用 97,600.00。",
      "等待期内各年确认的费用都不为负，累计成本 302,400.00。",
      "各年费用合计等于实际可行权人数的总成本。",
      "行权 25,200 股：收到价款 100,800.00，股本 25,200.00，股本溢价 378,000.00。",
      "可行权的 126 人全部行权，资本公积—其他资本公积 302,400.00 全部转出。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", fa29.inputs)).toContain(
      "Year 3: 126 vest, cum. 302,400.00, exp. 97,600.00.",
    );
  });

  it.each(claimCases)("%s says only its own claims' sentences", (_, input, claims) => {
    for (const text of everyAnswer(input)) {
      const { said, unsaid } = claimExpectations(claims);
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("a: the reversal year's credit is said once, in the reversal sentence", () => {
    const zh = answer("zh", cases.leaversRise.inputs);
    expect(zh).toContain("第 2 年可行权 60 人，累计 96,000.00。");
    expect(zh).not.toContain("-4,000.00");
    expect(zh).toContain("当年冲减管理费用 4,000.00。");
  });

  it("i: one sentence names years 2 and 3 with each credit (D1219)", () => {
    const zh = answer("zh", cases.allLeft.inputs);
    expect(zh).toContain(
      "第 2、3 年预计可行权人数下降，累计成本低于上年，当年分别冲减管理费用 4,000.00、96,000.00。",
    );
    expect(zh.match(/冲减管理费用/gu)).toHaveLength(1);
    expect(answer("en", cases.allLeft.inputs)).toContain(
      "Years 2 and 3: lower vesting estimates cut the cumulative cost; 4,000.00 and 96,000.00 credited to administrative expenses respectively.",
    );
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", fa29.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa29.inputs, false)).not.toContain("会计原理");
    expect(answer("en", fa29.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", fa29.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: 0–4 reversal years × every exercise branch at the widest fits", () => {
    for (const input of [cases.widestPositive, cases.widestNegative, cases.fourReversals])
      for (const text of everyAnswer(input.inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = shareBasedPaymentStructuralBounds();
    console.info("FA-29 structural bounds", bounds);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all six claim combinations, w3 among them", () => {
    const entry = searchEntries.find(({ scope }) => scope === "shareBasedPayment");
    if (!entry?.claim) throw new Error("shareBasedPayment is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => ShareBasedPaymentClaims;
    const starts = startsOf(entry).map(({ inputs }) => inputs);
    const covered = new Set(starts.map((inputs) => combination(claim(inputs))));
    expect([...covered].sort()).toEqual(reachable.map(combination).sort());
    expect(starts).toContainEqual(cases.fourReversals.inputs);
  });
});
