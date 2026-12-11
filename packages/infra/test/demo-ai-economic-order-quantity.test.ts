import {
  type AiInterpretContext,
  aiInterpretLimits,
  type EconomicOrderQuantityInput,
} from "@erp/core/application";
import { ma20Contrasts as cases, ma20EconomicOrderQuantity as ma20 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  economicOrderQuantityContext,
  economicOrderQuantityResult,
  ma20Widest,
  NEVER,
} from "./support/demo-answer-cases-economic-order-quantity.ts";

// FAMA-49 (D1142 ⑤) AC 5: the demo answer quotes the context's own figures in both languages and
// says each sentence of the claim list only when `economicOrderQuantityClaims` allows it; every
// counterexample is checked on the whole answer, both languages, with and without the principles
// (S61 rule 23). The Copilot instruction's side is in http/ai-interpret-ma-s61-economic-order-quantity.test.ts.
const answer = (language: "zh" | "en", input: EconomicOrderQuantityInput, teaching = false) =>
  demoInterpretAnswer({
    ...economicOrderQuantityContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: EconomicOrderQuantityInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );
const neverIn = (input: EconomicOrderQuantityInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).not.toMatch(claim);
};
const alwaysIn = (input: EconomicOrderQuantityInput, claim: RegExp) => {
  for (const text of everyAnswer(input)) expect(text).toMatch(claim);
};

// The claim list, one pattern per row, matching both languages' wording.
const BALANCED = /订货成本恰好等于储存成本|ordering exactly equals holding/u;
const NEIGHBOURS = /比较相邻两个整数批量|neighbouring whole quantities are compared/u;
const TIE = /两个相邻批量总成本相等|cost exactly the same; the smaller/u;
const ORDERS_ONE = /按 1 件订货|less than one unit/u;
const SAFETY = /安全库存每年增加储存成本|Safety stock adds/u;
const ROUNDED_UP = /再订货点向上取整|not whole, so it is rounded up/u;
const COSTS_MORE = /每年合计 \S+ 元，多花|a year, \S+ more/u;
const SAME = /年成本相同（到分）|costs the same a year to the cent/u;

const claimsWithheld: [string, EconomicOrderQuantityInput, RegExp[]][] = [
  ["case 1 (sample)", ma20.inputs, [NEIGHBOURS, TIE, ORDERS_ONE, ROUNDED_UP, SAME, NEVER]],
  ["case 2", cases.neighbours.inputs, [BALANCED, TIE, NEVER]],
  ["case 3", cases.belowOne.inputs, [TIE, NEVER]],
  ["case 4", cases.noLeadNoSafety.inputs, [SAFETY]],
  ["case 5", cases.roundedUp.inputs, [BALANCED]],
  ["case 6", cases.tie.inputs, [BALANCED, SAFETY]],
  ["case 7", cases.customAtQ.inputs, [COSTS_MORE, SAME]],
  ["case 9", cases.splitCents.inputs, [BALANCED, COSTS_MORE]],
  ["case 10", cases.tieOther.inputs, [COSTS_MORE]],
  ["case 11", cases.orderMore.inputs, [NEVER]],
];

describe("demoEconomicOrderQuantity", () => {
  it("case 1 (sample): Q 600, costs, ROP 80 and 200 more for 400, in the task book's order", () => {
    const zh = answer("zh", ma20.inputs);
    expect(zh).toMatch(/^演示解读/u);
    expect(zh).toContain("经济订货量 600 件，每年约订 6.00 次。");
    expect(zh).toContain("合计 2520.00 元");
    expect(zh).toContain("再订货点 80 件");
    expect(zh).toContain("自定批量 400 件每年合计 2720.00 元，多花 200.00 元。");
    const order = ["经济订货量 600", "合计 2520.00", "再订货点 80", "多花 200.00"].map((part) =>
      zh.indexOf(part),
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(answer("en", ma20.inputs)).toContain("Order 600 units at a time");
    for (const claim of [BALANCED, SAFETY, COSTS_MORE]) alwaysIn(ma20.inputs, claim);
  });

  it.each(claimsWithheld)("%s withholds the claims its facts do not allow", (_, input, claims) => {
    for (const claim of claims) neverIn(input, claim);
  });

  it("says each claim where its fact holds", () => {
    alwaysIn(cases.neighbours.inputs, NEIGHBOURS);
    alwaysIn(cases.tie.inputs, TIE);
    alwaysIn(cases.belowOne.inputs, ORDERS_ONE);
    alwaysIn(cases.roundedUp.inputs, ROUNDED_UP);
    alwaysIn(cases.splitCents.inputs, SAME);
    alwaysIn(cases.tieOther.inputs, SAME);
    expect(answer("zh", cases.neighbours.inputs)).toContain("经济订货量 11 件");
  });

  it("case 8 with Qu 1: the longest figures, quoted exactly and within the answer limit", () => {
    const { custom } = economicOrderQuantityResult(ma20Widest);
    const en = answer("en", ma20Widest, true);
    expect(en).toContain("Order 14142135617 units");
    expect(en).toContain(`${custom?.total} a year, ${custom?.extra} more`);
    for (const text of everyAnswer(ma20Widest))
      expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("adds the principles only when teaching", () => {
    expect(answer("zh", ma20.inputs, true)).toContain("会计原理");
    expect(answer("zh", ma20.inputs, false)).not.toContain("会计原理");
  });
});
