import {
  type AiInterpretContext,
  aiInterpretLimits,
  type BusinessCombinationInput,
  businessCombinationClaimValues,
  calculateBusinessCombination,
} from "@erp/core/application";
import {
  fa39Contrasts as cases,
  fa39BusinessCombination as fa39,
  withFa39,
} from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations } from "./support/business-combination-claim-patterns.ts";
import {
  businessCombinationContext,
  NEVER,
} from "./support/demo-answer-cases-business-combination.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-79 (D1315) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages; each claim value's sentence appears only in its own cases, with and
// without the teaching paragraph (S63 rule 31), whose three sentences follow in order. The
// Copilot instruction's side is in http/ai-interpret-fa-s79-business-combination.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: BusinessCombinationInput, teaching = true) =>
  demoInterpretAnswer({
    ...businessCombinationContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: BusinessCombinationInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", fa39.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
] as [string, BusinessCombinationInput][];

/** The four D990 branches (D1315 ⑤): controlType × consideration, all reachable. */
const { controlType: controlTypes, consideration: considerations } = businessCombinationClaimValues;
const everyBranch = controlTypes.flatMap((type) => considerations.map((c) => `${type} ${c}`));
function claimsOf(input: BusinessCombinationInput) {
  const result = calculateBusinessCombination(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims;
}
const branchOf = (input: BusinessCombinationInput) => {
  const { controlType, consideration } = claimsOf(input);
  return `${controlType} ${consideration}`;
};

/** The task book's teaching table (中英教学段), sentence by sentence. */
const teaching = {
  zh: [
    "参与合并的企业在合并前后均受同一方最终控制且非暂时性的，为同一控制下的企业合并：合并方按被合并方账面净资产的份额确认长期股权投资，与支付对价的差额调整资本公积（股本溢价），不足冲减的调整留存收益。",
    "其余为非同一控制下的企业合并：购买方按合并成本确认长期股权投资，合并成本超过所取得可辨认净资产公允价值份额的差额，在合并财务报表中确认为商誉。",
    "合并成本小于该份额的差额，经复核后计入当期损益。",
  ],
  en: [
    "Under common control (the same party ultimately controls both entities before and after, not transitorily) the acquirer carries the investment at its share of book net assets, and the difference from the price goes to share premium, then retained earnings.",
    "Otherwise it is carried at cost, and any excess over the share of identifiable net assets at fair value is consolidated goodwill.",
    "A shortfall below that share is, after reassessment, recognised in profit or loss.",
  ],
};

/**
 * Every figure as wide as the renderer can quote it (D1315 D990, recompute-fama79.py): each amount
 * at 999,999,999.99 and the share at 100.00, under each of the four branches; the other type's
 * figures null.
 */
const MAX = "999999999.99";
const widestInput = {
  consideration: MAX,
  sharePercent: "100.00",
  bookNetAssets: MAX,
  fairNetAssets: MAX,
  sharePremium: MAX,
};
function lengthOf(language: Language, teachingOn: boolean, branch: string) {
  const [controlType, consideration] = branch.split(" ") as ["nonCommon" | "common", never];
  const fair = controlType === "nonCommon" ? MAX : null;
  const book = controlType === "common" ? MAX : null;
  const result = {
    fairShare: fair,
    goodwill: fair,
    bargainGain: fair,
    nonControllingInterest: fair,
    bookShare: book,
    difference: book,
    premiumReduced: book,
    retainedReduced: book,
    premiumAdded: book,
    claims: { controlType, consideration },
  };
  const context = {
    scope: "businessCombination",
    language,
    teaching: teachingOn,
    input: { ...widestInput, controlType },
    result,
  } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

/** D990 structural bound per language × teaching over the four branches, and the branches reaching it. */
function businessCombinationStructuralBounds() {
  const bounds: Record<string, number> = {};
  const widest: Record<string, string[]> = {};
  for (const language of ["zh", "en"] as const)
    for (const teachingOn of [true, false]) {
      const key = `${language}${teachingOn ? "+principles" : ""}`;
      const lengths = everyBranch.map((branch) => lengthOf(language, teachingOn, branch));
      bounds[key] = Math.max(...lengths);
      widest[language] = everyBranch.filter((_, at) => lengths[at] === bounds[key]);
    }
  return { bounds, widest };
}

describe("demoBusinessCombination", () => {
  it("the sample: facts, not under common control with goodwill, then the teaching paragraph", () => {
    const zh = answer("zh", fa39.inputs);
    expect(zh).toBe(
      [
        "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
        "以银行存款 9,000,000.00 取得被合并方 80.00% 的股权：被合并方账面净资产 8,000,000.00，可辨认净资产公允价值 10,000,000.00，合并方资本公积（股本溢价）500,000.00。",
        "非同一控制：长期股权投资按合并成本 9,000,000.00 入账，可辨认净资产公允价值份额 8,000,000.00，少数股东权益 2,000,000.00。",
        "合并成本 9,000,000.00 超过所取得份额 8,000,000.00，差额 1,000,000.00 在合并财务报表中确认为商誉。",
        "\n\n会计原理：",
        ...teaching.zh,
        "本页只计算，不记账。",
      ].join(""),
    );
    expect(zh).toHaveLength(500);
    const en = answer("en", fa39.inputs);
    expect(en).toBe(
      [
        "Demo interpretation: a template with these numbers filled in, not a real analysis.",
        "Paid 9,000,000.00 in cash for 80.00% of the acquiree: book net assets 8,000,000.00, identifiable net assets at fair value 10,000,000.00, acquirer's share premium 500,000.00.",
        "Not under common control: the investment is carried at the 9,000,000.00 cost; the share of net assets at fair value is 8,000,000.00 and the non-controlling interest 2,000,000.00.",
        "The 9,000,000.00 cost exceeds the 8,000,000.00 share, so the 1,000,000.00 difference is goodwill in the consolidated statements.\n\nAccounting principles:",
        ...teaching.en,
        "Nothing is posted.",
      ].join(" "),
    );
    expect(en).toHaveLength(1077);
  });

  it("a: under common control the difference reduces share premium, then retained earnings", () => {
    const zh = answer("zh", cases.common.inputs);
    expect(zh).toContain(
      "同一控制：长期股权投资按被合并方账面净资产的 80.00% 入账，初始投资成本 6,400,000.00，不确认商誉。支付的对价 9,000,000.00 超过初始投资成本 6,400,000.00，差额 2,600,000.00 先冲减资本公积（股本溢价）500,000.00，不足部分冲减留存收益 2,100,000.00。",
    );
    expect(zh).toHaveLength(515);
    const en = answer("en", cases.common.inputs);
    expect(en).toContain(
      "Under common control: the investment is carried at 80.00% of book net assets, 6,400,000.00, with no goodwill. The 9,000,000.00 paid exceeds the 6,400,000.00 initial cost, so the 2,600,000.00 difference reduces share premium by 500,000.00, then retained earnings by 2,100,000.00.",
    );
    expect(en).toHaveLength(1048);
  });

  it("a′: the inputs are quoted normalised, 9000000 as 9,000,000.00 and 080 as 80.00", () => {
    const zh = answer("zh", withFa39({ consideration: "9000000", sharePercent: "080" }));
    expect(zh).toContain("以银行存款 9,000,000.00 取得被合并方 80.00% 的股权");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(claimsOf(input));
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoBusinessCombination teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa39.inputs, true)).toContain("会计原理");
    expect(answer("zh", fa39.inputs, false)).not.toContain("会计原理");
    for (const sentence of teaching.zh)
      expect(answer("zh", fa39.inputs, false)).not.toContain(sentence);
    expect(answer("en", cases.common.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every branch at the widest fits in both languages", () => {
    for (const { inputs } of [cases.w1, cases.w2, cases.w3])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const { bounds, widest } = businessCombinationStructuralBounds();
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("FA-39 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama79.py), 98 under the 1,200 limit.
    expect(bounds).toEqual({ "zh+principles": 540, zh: 330, "en+principles": 1102, en: 589 });
    expect(widest).toEqual({ zh: ["common exceeds"], en: ["nonCommon notExceeds"] });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(98);
  });

  it("D990: the search's starts cover all 4 branches", () => {
    const entry = searchEntries.find(({ scope }) => scope === "businessCombination");
    if (!entry?.claim) throw new Error("businessCombination is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as BusinessCombinationInput);
    const branches = [...new Set(starts.map(branchOf))].sort();
    expect(branches).toEqual([...everyBranch].sort());
  });
});
