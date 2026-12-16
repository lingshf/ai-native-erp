import {
  type AiInterpretContext,
  aiInterpretLimits,
  type DividendPolicyInput,
} from "@erp/core/application";
import { ma28Contrasts as cases, ma28DividendPolicy as ma28 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { branchOf, everyBranch } from "../../core/test/support/dividend-policy.ts";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { dividendPolicyContext, NEVER } from "./support/demo-answer-cases-dividend-policy.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";
import { claimExpectations } from "./support/dividend-policy-claim-patterns.ts";

// FAMA-68 (D1265) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in that value's cases, with
// and without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-ma-s72-dividend-policy.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: DividendPolicyInput, teaching = true) =>
  demoInterpretAnswer({
    ...dividendPolicyContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: DividendPolicyInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma28.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, DividendPolicyInput][];

/** Each part appears in `text`, in this order. */
function expectInOrder(text: string, parts: readonly string[]) {
  for (const part of parts) expect(text).toContain(part);
  const order = parts.map((part) => text.indexOf(part));
  expect(order).toEqual([...order].sort((a, b) => a - b));
}

/** The task book's teaching table (中英教学段对照), sentence by sentence. */
const teaching = {
  zh: [
    "剩余股利政策：目标资本结构决定投资所需的权益资金，净利润先满足它，剩余部分才作为股利发放。",
    "固定股利支付率政策：每年按净利润的固定比例发放股利，股利随利润变动。",
    "两种政策下，本年股利加留存收益都等于本年净利润。",
  ],
  en: [
    "Residual policy: the target capital structure sets the equity the investment needs; net income meets it first, and only the rest is paid as dividends.",
    "Fixed payout policy: each year a fixed share of net income is paid as dividends, so the dividend moves with profit.",
    "Under both policies, this year's dividend plus retained earnings equals this year's net income.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1265 宽度): each typed amount at M, each
 * ratio at 100.00 and each shown figure at M, Δ at −M (15 characters), under each of the five
 * branches; `none` quotes new equity, its longer sentence.
 */
const M = "999999999.99";
const widestInput = {
  netIncome: M,
  investmentRequirement: M,
  targetEquityRatio: "100.00",
  payoutRatio: "100.00",
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [residual, comparison] = branch.split(" ") as [never, never];
  const result = {
    equityNeed: M,
    residualDividend: M,
    residualRetained: M,
    externalEquity: M,
    fixedDividend: M,
    fixedRetained: M,
    difference: `-${M}`,
    claims: { residual, comparison },
  };
  const context = {
    scope: "dividendPolicy",
    language,
    teaching: teachingOn,
    input: widestInput,
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the five branches. */
function dividendPolicyStructuralBounds(): Record<string, number> {
  const bounds: Record<string, number> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false])
      bounds[`${language}${teachingOn ? "+principles" : ""}`] = Math.max(
        ...everyBranch.map((branch) => lengthOf(language, teachingOn, branch)),
      );
  return bounds;
}

describe("demoDividendPolicy", () => {
  it("the sample: the facts, the claims, the retained earnings, then the teaching paragraph", () => {
    expect(answer("zh", ma28.inputs)).toMatch(/^演示解读/u);
    expectInOrder(answer("zh", ma28.inputs), [
      "本年净利润 2,000,000.00，下年投资所需资金 1,800,000.00，目标资本结构中权益资金比例 60.00%。",
      "本年净利润高于投资所需权益资金 1,080,000.00，按剩余股利政策先满足投资需要，剩余的 920,000.00 作为股利发放。",
      "按固定股利支付率政策，股利为净利润的 40.00%，即 800,000.00；剩余股利政策的股利多 120,000.00。",
      "留存收益：剩余股利政策 1,080,000.00，固定股利支付率政策 1,200,000.00。",
      "管理会计原理：",
      ...teaching.zh,
      "本页只计算，不记账。",
    ]);
    expectInOrder(answer("en", ma28.inputs), [
      "Net income 2,000,000.00, capital needed 1,800,000.00, equity share 60.00%.",
      "pays the remaining 920,000.00 as dividends.",
      "the residual policy pays 120,000.00 more.",
      "Retained earnings: 1,080,000.00 under the residual policy, 1,200,000.00 under the fixed payout policy.",
      "Management accounting principles: ",
      ...teaching.en,
      "Nothing is posted.",
    ]);
  });

  it("a quotes the new equity and the fixed policy's lead unsigned", () => {
    const zh = answer("zh", cases.shortfall.inputs);
    expect(zh).toContain("还需外部权益筹资 80,000.00。");
    expect(zh).toContain("固定股利支付率政策的股利多 400,000.00。");
    expect(zh).not.toContain("\u2212400,000.00");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { result } = dividendPolicyContext(input);
    const raises = result.externalEquity !== "0.00";
    const { said, unsaid } = claimExpectations(result.claims, raises);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma28.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma28.inputs, false)).not.toContain("管理会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", ma28.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.exact.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3, cases.w4])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds = dividendPolicyStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-28 structural bounds", bounds, "measured max", measured);
    for (const length of Object.values(bounds))
      expect(length).toBeLessThanOrEqual(aiInterpretLimits.answer);
  });

  it("D990: the search's starts cover all 5 reachable branches and both `none` sentences", () => {
    const entry = searchEntries.find(({ scope }) => scope === "dividendPolicy");
    if (!entry?.claim) throw new Error("dividendPolicy is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as DividendPolicyInput);
    expect([...new Set(starts.map(branchOf))].sort()).toEqual([...everyBranch].sort());
    const none = starts.filter((input) => branchOf(input).startsWith("none "));
    const raises = new Set(
      none.map((input) => dividendPolicyContext(input).result.externalEquity !== "0.00"),
    );
    expect([...raises].sort()).toEqual([false, true]);
  });
});
