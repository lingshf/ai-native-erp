// FAMA-91 (D1341, S63 rules 27, 31): every contrast typed into the page shows its own tables,
// exactly the sentences of its own `result.claims` — the strategy claim, then the peakBorrowing
// claim — and none of another contrast's, the teaching sentences only in the tip, the rounding
// footnote and the simplifications; and the whole-set rules (x1, x2, x1 + x2), which show only
// the rule text and put ✦ out of scope. The task's "Claim 渲染清单" is in
// working-capital-financing-claim-list.test.tsx. As FAMA-89's
// managerial-statement-analysis-claims.test.tsx.
import {
  type WorkingCapitalFinancingRuleCode,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingTeaching,
} from "@erp/core/contracts/working-capital-financing";
import {
  ma42Contrasts,
  ma42RuleBreaks,
  ma42WorkingCapitalFinancing,
  type WorkingCapitalFinancingContrast,
  withMa42,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Language } from "../src/ui/labels.ts";
import { workingCapitalFinancingZh as zh } from "../src/working-capital-financing/working-capital-financing-labels.ts";
import { workingCapitalFinancingEn as en } from "../src/working-capital-financing/working-capital-financing-labels-en.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  groupedText,
  missingReason,
  open,
  pointRowsOf,
  pointsTable,
  rules,
  shown,
  sourceRowsOf,
  sourcesTable,
  type Text,
  typed,
} from "./working-capital-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, WorkingCapitalFinancingContrast][] = [
  ["sample", ma42WorkingCapitalFinancing],
  ...Object.entries(ma42Contrasts),
];

/** The sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: WorkingCapitalFinancingContrast, language: Language) {
  const figures = workingCapitalFinancingClaimFigures(expected, inputs, (value) =>
    groupedText(value, language),
  );
  return workingCapitalFinancingClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /分录|一定|保证|应当|建议|最优|最佳|放弃现金折扣|实际利率|journal|guarantee|should|recommend|optimal|best|effective rate/iu;

/** The result without the simplifications, which name what the page leaves out. */
function outsideNotes() {
  const body = document.querySelector(".wcf-results-body");
  expect(body).toBeTruthy();
  const results = body?.cloneNode(true) as Element | undefined;
  results?.querySelector(".wcf-simplified")?.remove();
  return results?.textContent ?? "";
}

/** The results show none of the teaching sentences (the tip's) and say none of NEVER. */
function expectOnlyClaims(language: Language) {
  for (const sentence of workingCapitalFinancingTeaching(language))
    expect(shown()).not.toContain(sentence);
  expect(outsideNotes()).not.toMatch(NEVER);
}

describe("FAMA-91 figures and claims per contrast (rule 31)", () => {
  it.each(cases)(
    "%s: its own tables, sentences and notes; no teaching",
    async (_name, contrast) => {
      await typed(contrast);
      expect(sourcesTable()).toEqual(sourceRowsOf(contrast));
      expect(pointsTable()).toEqual(pointRowsOf(contrast));
      const own = claimsOf(contrast, "zh");
      expect(claims()).toEqual(own);
      for (const [, other] of cases)
        for (const sentence of claimsOf(other, "zh"))
          if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
      expectOnlyClaims("zh");
      expect(shown()).toContain(zh["wcf.rounding"]);
      expect(shown()).toContain(zh["wcf.simplified"]);
      expect(rules()).toEqual([]);
    },
  );

  it("r: the peak ratio 5/7 shows 0.71; the footnote says the ratio is rounded", async () => {
    await typed(ma42Contrasts.roundedPeak);
    expect(pointsTable()[6]).toEqual(["易变现率", "1.25", "0.71"]);
    expect(shown()).toContain(zh["wcf.rounding"]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-42", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma42WorkingCapitalFinancing, language));
    expectOnlyClaims(language);
    expect(shown()).toContain(t["wcf.rounding"]);
    expect(shown()).toContain(t["wcf.simplified"]);
  });
});

const ruleTexts: Record<WorkingCapitalFinancingRuleCode, string> = {
  long_term_assets_not_covered: "长期资金来源小于长期资产，易变现率为负，超出本页范围，先修改输入",
  ratio_over_hundred: "低谷易变现率高于 100，超出本页范围，先修改输入",
};
const ruleNames = ["x1", "x2", "x1 + x2"];

describe("FAMA-91 whole-set rules (x1, x2, x1 + x2)", () => {
  it("names every rule break", () => {
    expect(ruleNames).toHaveLength(ma42RuleBreaks.length);
  });

  it.each(ma42RuleBreaks.map((rule, at) => [ruleNames[at], rule.issues[0], rule] as const))(
    "%s (%s): only the rule text, no tables or claims; ✦ out of scope",
    async (_r, code, rule) => {
      await open();
      fill(rule.inputs);
      const text = ruleTexts[code as WorkingCapitalFinancingRuleCode];
      expect(rules()).toEqual([text]);
      expect(zh[`wcf.rule.${code as WorkingCapitalFinancingRuleCode}`]).toBe(text);
      expectNoResult(zh["wcf.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("x1 with EQ cleared as well: only the field is named; the rule is not judged", async () => {
    await open();
    fill(withMa42({ longTermAssets: "7500000.01", equity: "" }));
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("equity"));
  });

  it("speaks the rules in English", async () => {
    await open("", [], en);
    fill(ma42RuleBreaks[0]?.inputs ?? ma42WorkingCapitalFinancing.inputs);
    expect(rules()).toEqual([
      "Long-term sources are below long-term assets, so the ratio is negative, outside this page; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
    fill(ma42RuleBreaks[1]?.inputs ?? ma42WorkingCapitalFinancing.inputs);
    expect(rules()).toEqual([
      "The trough long-term funding ratio is above 100, outside this page; change the inputs",
    ]);
  });
});
