// FAMA-89 (D1337 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own tables,
// exactly the sentences of its own `result.claims` — the substitution sentence, the spread claim,
// then the mainDriver claim — and none of another contrast's, the teaching sentences only in the
// tip, the rounding footnote and the simplifications; and the whole-set rules (x1, x1′, x2, x2″,
// x3, x3″, x1 + x2), which show only the rule text and put ✦ out of scope. The task's "Claim 渲染
// 清单" is in managerial-statement-analysis-claim-list.test.tsx. As FAMA-87's
// project-sensitivity-claims.test.tsx.
import {
  type ManagerialStatementAnalysisRuleCode,
  managerialStatementAnalysisClaimFigures,
  managerialStatementAnalysisClaimText,
  managerialStatementAnalysisTeaching,
} from "@erp/core/contracts/managerial-statement-analysis";
import {
  type ManagerialStatementAnalysisContrast,
  ma41Contrasts,
  ma41ManagerialStatementAnalysis,
  ma41RuleBreaks,
  withMa41,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { managerialStatementAnalysisEn as en } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels-en.ts";
import { managerialStatementAnalysisZh as zh } from "../src/managerial-statement-analysis/managerial-statement-analysis-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  dupont,
  dupontRowsOf,
  expectNoResult,
  explain,
  fill,
  groupedText,
  missingReason,
  open,
  rules,
  shown,
  substitution,
  substitutionRowsOf,
  summary,
  summaryRowsOf,
  type Text,
  typed,
} from "./managerial-statement-analysis-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ManagerialStatementAnalysisContrast][] = [
  ["sample", ma41ManagerialStatementAnalysis],
  ...Object.entries(ma41Contrasts),
];

/** The sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: ManagerialStatementAnalysisContrast, language: Language) {
  const figures = managerialStatementAnalysisClaimFigures(expected, inputs, (value) =>
    groupedText(value, language),
  );
  return managerialStatementAnalysisClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /分录|一定|保证|应当|建议|可持续增长|企业价值|平均余额|传统杜邦|journal|guarantee|should|recommend|sustainable growth|valuation|average balance/iu;

/** The result without the simplifications, which name what the page leaves out. */
function outsideNotes() {
  const body = document.querySelector(".msa-results-body");
  expect(body).toBeTruthy();
  const results = body?.cloneNode(true) as Element | undefined;
  results?.querySelector(".msa-simplified")?.remove();
  return results?.textContent ?? "";
}

/** The results show none of the teaching sentences (the tip's) and say none of NEVER. */
function expectOnlyClaims(language: Language) {
  for (const sentence of managerialStatementAnalysisTeaching(language))
    expect(shown()).not.toContain(sentence);
  expect(outsideNotes()).not.toMatch(NEVER);
}

describe("FAMA-89 figures and claims per contrast (rule 31)", () => {
  it.each(cases)(
    "%s: its own tables, sentences and notes; no teaching",
    async (_name, contrast) => {
      await typed(contrast);
      expect(summary()).toEqual(summaryRowsOf(contrast));
      expect(dupont()).toEqual(dupontRowsOf(contrast));
      expect(substitution()).toEqual(substitutionRowsOf(contrast));
      const own = claimsOf(contrast, "zh");
      expect(claims()).toEqual(own);
      for (const [, other] of cases)
        for (const sentence of claimsOf(other, "zh"))
          if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
      expectOnlyClaims("zh");
      expect(shown()).toContain(zh["msa.rounding"]);
      expect(shown()).toContain(zh["msa.simplified"]);
      expect(rules()).toEqual([]);
    },
  );

  it("r: the effects shown sum to 0.10 beside a change of 0.11; the footnote explains it", async () => {
    await typed(ma41Contrasts.roundingGap);
    expect(substitution().map(([, , effect]) => effect)).toEqual([
      "",
      "-1.50",
      "-0.50",
      "2.10",
      "0.11",
    ]);
    expect(dupont()[7]).toEqual(["权益净利率（%）", "19.50", "19.61"]);
    expect(shown()).toContain(zh["msa.rounding"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-41", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma41ManagerialStatementAnalysis, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["msa.rounding"]);
    expect(shown()).toContain(t["msa.simplified"]);
  });
});

const ruleTexts: Record<ManagerialStatementAnalysisRuleCode, string> = {
  equity_not_positive: "有一年的净经营资产不大于净负债，股东权益不为正，先修改输入",
  rate_over_hundred: "有一年的税后经营净利率或税后利息率高于 100%，超出本页范围，先修改输入",
  times_over_hundred: "有一年的净经营资产周转次数或净财务杠杆高于 100，超出本页范围，先修改输入",
};
const ruleNames = ["x1", "x1′", "x2", "x2″", "x3", "x3″", "x1 + x2"];

describe("FAMA-89 whole-set rules (x1–x3″)", () => {
  it("names every rule break", () => {
    expect(ruleNames).toHaveLength(ma41RuleBreaks.length);
  });

  it.each(ma41RuleBreaks.map((rule, at) => [ruleNames[at], rule.issues[0], rule] as const))(
    "%s (%s): only the rule text, no tables or claims; ✦ out of scope",
    async (_r, code, rule) => {
      await open();
      fill(rule.inputs);
      const text = ruleTexts[code as ManagerialStatementAnalysisRuleCode];
      expect(rules()).toEqual([text]);
      expect(zh[`msa.rule.${code as ManagerialStatementAnalysisRuleCode}`]).toBe(text);
      expectNoResult(zh["msa.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("x1 with I1 cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withMa41({ priorNetDebt: "2400000", currentInterest: "" }));
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("currentInterest"));
  });

  it("speaks the rules in English", async () => {
    await open("", [], en);
    fill(ma41RuleBreaks[0]?.inputs ?? ma41ManagerialStatementAnalysis.inputs);
    expect(rules()).toEqual([
      "In one year net operating assets do not exceed net debt, so equity is not positive; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
    fill(ma41RuleBreaks[2]?.inputs ?? ma41ManagerialStatementAnalysis.inputs);
    expect(rules()).toEqual([
      "In one year the after-tax operating margin or interest rate is above 100%, outside this page; change the inputs",
    ]);
    fill(ma41RuleBreaks[4]?.inputs ?? ma41ManagerialStatementAnalysis.inputs);
    expect(rules()).toEqual([
      "In one year NOA turnover or net financial leverage is above 100, outside this page; change the inputs",
    ]);
  });
});
