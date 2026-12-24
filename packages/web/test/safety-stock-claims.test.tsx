// FAMA-93 (D1348, S63 rules 27, 31): every contrast typed into the page shows its own tables,
// exactly the sentences of its own `result.claims` — the safetyStock claim, then the stockout
// claim — and none of another contrast's, the tie footnote on a tie only, the teaching sentences
// only in the tip, the rounding footnote and the simplifications; and the whole-set rules (x1,
// x1′, x2, x2″, x1 + x2), which show only the rule text and put ✦ out of scope. The task's
// "Claim 渲染清单" is in safety-stock-claim-list.test.tsx. As FAMA-91's
// working-capital-financing-claims.test.tsx.
import {
  type SafetyStockRuleCode,
  safetyStockClaimFigures,
  safetyStockClaimText,
  safetyStockTeaching,
} from "@erp/core/contracts/safety-stock";
import {
  ma43Contrasts,
  ma43RuleBreaks,
  ma43SafetyStock,
  type SafetyStockContrast,
  withMa43,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { safetyStockZh as zh } from "../src/safety-stock/safety-stock-labels.ts";
import { safetyStockEn as en } from "../src/safety-stock/safety-stock-labels-en.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  groupedText,
  invalidMarks,
  lowestRowsOf,
  lowestTable,
  missingReason,
  open,
  optionRowsOf,
  optionsTable,
  rules,
  shown,
  type Text,
  typed,
} from "./safety-stock-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, SafetyStockContrast][] = [
  ["sample", ma43SafetyStock],
  ...Object.entries(ma43Contrasts),
];

/** The sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: SafetyStockContrast, language: Language) {
  const figures = safetyStockClaimFigures(expected, inputs, (value) =>
    groupedText(value, language),
  );
  return safetyStockClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /分录|一定|保证|应当|建议|最优|最佳|经济订货批量|journal|guarantee|should|recommend|optimal|best|economic order quantity/iu;

/** The result without the simplifications, which name what the page leaves out. */
function outsideNotes() {
  const body = document.querySelector(".ss-results-body");
  expect(body).toBeTruthy();
  const results = body?.cloneNode(true) as Element | undefined;
  results?.querySelector(".ss-simplified")?.remove();
  return results?.textContent ?? "";
}

/** The results show none of the teaching sentences (the tip's) and say none of NEVER. */
function expectOnlyClaims(language: Language) {
  for (const sentence of safetyStockTeaching(language)) expect(shown()).not.toContain(sentence);
  expect(outsideNotes()).not.toMatch(NEVER);
}

describe("FAMA-93 figures and claims per contrast (rule 31)", () => {
  it.each(cases)(
    "%s: its own tables, sentences and notes; no teaching",
    async (_name, contrast) => {
      await typed(contrast);
      expect(optionsTable()).toEqual(optionRowsOf(contrast));
      expect(lowestTable()).toEqual(lowestRowsOf(contrast));
      const own = claimsOf(contrast, "zh");
      expect(claims()).toEqual(own);
      for (const [, other] of cases)
        for (const sentence of claimsOf(other, "zh"))
          if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
      expectOnlyClaims("zh");
      expect(shown().includes(zh["ss.tie"])).toBe(contrast.expected.tie);
      expect(shown()).toContain(zh["ss.rounding"]);
      expect(shown()).toContain(zh["ss.simplified"]);
      expect(rules()).toEqual([]);
    },
  );

  it("r: 25.13 + 28.31 shows 0.01 more than the total 53.43; the footnote says why", async () => {
    await typed(ma43Contrasts.roundedTotal);
    expect(optionsTable()[1]).toEqual(["8.50（最低）", "25.13", "28.31", "53.43"]);
    expect(shown()).toContain(zh["ss.rounding"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-43", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma43SafetyStock, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["ss.rounding"]);
    expect(shown()).toContain(t["ss.simplified"]);
  });
});

const ruleTexts: Record<SafetyStockRuleCode, string> = {
  probability_sum: "5 个概率合计不等于 100%，超出本页范围，先修改输入",
  levels_not_increasing:
    "需求量须从上到下严格递增（概率为 0 的行也一样），超出本页范围，先修改输入",
};
const ruleNames = ["x1", "x1′", "x2", "x2″", "x1 + x2"];

describe("FAMA-93 whole-set rules (x1, x1′, x2, x2″, x1 + x2)", () => {
  it("names every rule break", () => {
    expect(ruleNames).toHaveLength(ma43RuleBreaks.length);
  });

  it.each(ma43RuleBreaks.map((rule, at) => [ruleNames[at], rule.issues[0], rule] as const))(
    "%s (%s): only the rule text, no tables or claims; ✦ out of scope",
    async (_r, code, rule) => {
      await open();
      fill(rule.inputs);
      const text = ruleTexts[code as SafetyStockRuleCode];
      expect(rules()).toEqual([text]);
      expect(zh[`ss.rule.${code as SafetyStockRuleCode}`]).toBe(text);
      expectNoResult(zh["ss.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(invalidMarks()).toHaveLength(0);
    },
  );

  it("x1 with Ku cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withMa43({ probability5: "4.99", stockoutCostPerUnit: "" }));
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("stockoutCostPerUnit"));
  });

  it("speaks the rules in English", async () => {
    await open("", [], en);
    fill(ma43RuleBreaks[0]?.inputs ?? ma43SafetyStock.inputs);
    expect(rules()).toEqual([
      "The five probabilities do not add up to 100%, outside this page; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
    fill(ma43RuleBreaks[2]?.inputs ?? ma43SafetyStock.inputs);
    expect(rules()).toEqual([
      "Demand levels must rise strictly from top to bottom (rows at 0% too), outside this page; change the inputs",
    ]);
  });
});
