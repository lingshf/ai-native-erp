import {
  type AiInterpretContext,
  aiInterpretLimits,
  type CreditPolicyClaims,
  type CreditPolicyInput,
  creditPolicyClaimValues,
  creditPolicyItems,
} from "@erp/core/application";
import { ma25Contrasts as cases, ma25CreditPolicy as ma25 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations } from "./support/credit-policy-claim-patterns.ts";
import { creditPolicyContext, NEVER } from "./support/demo-answer-cases-credit-policy.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-60 (D1232 ③) AC 5–6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, and says each decision's sentence only in that decision's cases, with
// and without the principles (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s70-credit-policy.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: CreditPolicyInput, teaching = true) =>
  demoInterpretAnswer({
    ...creditPolicyContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: CreditPolicyInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [["sample", ma25.inputs], ...Object.entries(cases).map(([n, c]) => [n, c.inputs])];
const claimCases = (named as [string, CreditPolicyInput][]).map(
  ([name, input]) => [name, input, creditPolicyContext(input).result.claims] as const,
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
 * Each slot at its widest rendered value (D1232 宽度, rule 35), not a case's: v 100.00, k 50.00,
 * and in both plans S 99,999,999,999.99 and D 360. Each plan's items take 17 characters, each
 * profit and Δ 19 (−259,999,999,999.98); the two quoted changes take 18 (−99,999,999,999.99) and
 * every other change 0.00, so `pair` is the pair quoted. The claim is set apart: the bound is of
 * the text, whichever decision the figures would give.
 */
const widestPlan = {
  sales: "99999999999.99",
  collectionDays: "360",
  badDebtRate: "100.00",
  discountRate: "10.00",
  discountShare: "100.00",
  collectionCost: "99999999999.99",
};
const widestInput = {
  variableCostRate: "100.00",
  capitalCostRate: "50.00",
  current: widestPlan,
  proposed: widestPlan,
} satisfies CreditPolicyInput;
const widestProfit = "-259999999999.98";
const planColumn = {
  ...Object.fromEntries(creditPolicyItems.map((item) => [item, "99999999999.99"])),
  result: widestProfit,
};
const rows = creditPolicyItems.filter((item) => item !== "result");
const rowPairs = rows.flatMap((first, at) => rows.slice(at + 1).map((second) => [first, second]));

function boundOf([language, teaching]: Mode, claims: CreditPolicyClaims, pair: string[]) {
  const changes = rows.map((item) => [item, pair.includes(item) ? "-99999999999.99" : "0.00"]);
  const delta = { ...Object.fromEntries(changes), result: widestProfit };
  const result = { current: planColumn, proposed: planColumn, delta, claims };
  const context = {
    scope: "creditPolicy",
    language,
    teaching,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context as AiInterpretContext).length;
}

/** The widest structural answer of a mode: every decision and every quoted pair. */
const structuralBound = (mode: Mode) =>
  Math.max(
    ...creditPolicyClaimValues.decision.flatMap((decision) =>
      rowPairs.map((pair) => boundOf(mode, { decision }, pair)),
    ),
  );

describe("demoCreditPolicy", () => {
  it("the sample: v and k, each plan, the two largest changes, the decision, principles", () => {
    const zh = answer("zh", ma25.inputs);
    expect(zh).toMatch(/^演示解读/u);
    const parts = [
      "变动成本率 60.00%，资本成本率 12.00%。",
      "现行方案：年赊销额 24,000,000.00，平均收现期 30 天，税前损益 8,776,000.00。",
      "拟改方案：年赊销额 30,000,000.00，平均收现期 35 天，税前损益 10,440,000.00。",
      "增减最大的两项：边际贡献 2,400,000.00，现金折扣成本 300,000.00。",
      "拟改方案的税前损益比现行方案多 1,664,000.00，应采用拟改的信用政策。",
      "会计原理：",
    ];
    for (const part of parts) expect(zh).toContain(part);
    const order = parts.map((part) => zh.indexOf(part));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma25.inputs)).toContain(
      "The proposed plan's pre-tax profit is 1,664,000.00 more than the current plan's; adopt the proposed credit policy.",
    );
  });

  it.each(claimCases)("%s says only its own decision's sentence", (_, input, claims) => {
    for (const text of everyAnswer(input)) {
      const { said, unsaid } = claimExpectations(claims);
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("negatives carry a true minus; w1's tied largest changes keep the table's order", () => {
    expect(answer("zh", cases.noMargin.inputs)).toContain("税前损益 \u2212920,000.00");
    expect(answer("zh", cases.widestAdopt.inputs)).toContain(
      "增减最大的两项：坏账损失 \u221299,999,999,999.99，收账费用 \u221299,999,999,999.99。",
    );
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma25.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma25.inputs, false)).not.toContain("会计原理");
    expect(answer("en", ma25.inputs, true)).toContain("Accounting principles: ");
    expect(answer("en", ma25.inputs, false)).not.toContain("Accounting principles: ");
  });

  it("D990 structural bound: every decision and quoted pair at the widest slots fits", () => {
    expect(rowPairs).toHaveLength(10);
    const bounds = Object.fromEntries(modes.map((mode) => [modeName(mode), structuralBound(mode)]));
    console.info("MA-25 structural bounds", bounds);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990 legal measurement: the sample and every valid contrast, w1 included", () => {
    expect(named.map(([name]) => name)).toContain("widestAdopt");
    const inputs = (named as [string, CreditPolicyInput][]).map(([, input]) => input);
    const measured = Object.fromEntries(
      modes.map(([language, teaching]) => [
        modeName([language, teaching]),
        Math.max(...inputs.map((input) => answer(language, input, teaching).length)),
      ]),
    );
    console.info("MA-25 legal measured maximums", measured);
    for (const length of Object.values(measured))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all three decisions", () => {
    const entry = searchEntries.find(({ scope }) => scope === "creditPolicy");
    if (!entry?.claim) throw new Error("creditPolicy is not registered with its claims");
    const claim = entry.claim as (inputs: unknown) => CreditPolicyClaims;
    const covered = new Set(startsOf(entry).map(({ inputs }) => claim(inputs).decision));
    expect([...covered].sort()).toEqual([...creditPolicyClaimValues.decision].sort());
  });
});
