// FAMA-80 (D1316 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own table,
// exactly the claim sentences of its own `result.claims` — the method sentence first, then the gap
// claim — and none of another value's, no teaching paragraph (the page has none; the three
// sentences are only for the answer) and the simplifications; and case f's whole-set rule (ROE ×
// b at least 100%), which shows only the rule text and puts ✦ out of scope. The task's "Claim 渲染
// 清单" is in sustainable-growth-claim-list.test.tsx.
import {
  sustainableGrowthClaimFigures,
  sustainableGrowthClaimInputs,
  sustainableGrowthClaimText,
  sustainableGrowthTeaching,
} from "@erp/core/contracts/sustainable-growth";
import {
  ma36Contrasts,
  ma36FieldErrors,
  ma36RuleBreaks,
  ma36SustainableGrowth,
  type SustainableGrowthContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { sustainableGrowthEn as en } from "../src/sustainable-growth/sustainable-growth-labels-en.ts";
import { sustainableGrowthZh as zh } from "../src/sustainable-growth/sustainable-growth-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  growth,
  missingReason,
  open,
  rules,
  shown,
  type Text,
  typed,
  valuesOf,
} from "./sustainable-growth-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, SustainableGrowthContrast][] = [
  ["sample", ma36SustainableGrowth],
  ...Object.entries(ma36Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: SustainableGrowthContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = sustainableGrowthClaimFigures(
    expected,
    sustainableGrowthClaimInputs(inputs),
    format,
  );
  return sustainableGrowthClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /期初权益|内含增长率|外部融资|增发多少|借多少|应当增长|应该增长|不应当增长|不应该增长|最优|更好/u;

/** The page shows none of the answer's teaching sentences. */
function expectNoTeaching(language: Language) {
  for (const sentence of sustainableGrowthTeaching(language))
    expect(shown()).not.toContain(sentence);
}

describe("FAMA-80 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and notes; no teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(growth().map((row) => row[1])).toEqual(valuesOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expectNoTeaching("zh");
    expect(shown()).toContain(zh["sg.simplified"]);
    expect(rules()).toEqual([]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-36", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma36SustainableGrowth, language));
    expectNoTeaching(language);
    expect(shown()).toContain(t["sg.simplified"]);
  });
});

describe("FAMA-80 whole-set rule (f)", () => {
  it.each(
    ma36RuleBreaks.map(
      (caseF) => [caseF.inputs.profitMargin, caseF.inputs.retentionRatio, caseF] as const,
    ),
  )(
    "PM %s, b %s: only the rule text, no table or claims; ✦ out of scope",
    async (_pm, _b, { inputs }) => {
      await open();
      fill(inputs);
      expect(rules()).toEqual([zh["sg.rule.retained_roe_not_below_one"]]);
      expect(rules()).toEqual(["权益净利率 × 利润留存率不低于 100%，先修改输入"]);
      expectNoResult(zh["sg.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("f with gp cleared as well: only the field is named; the rule is not judged", async () => {
    const [caseF2] = ma36FieldErrors.filter(
      ({ inputs }) => inputs.profitMargin === "50" && inputs.retentionRatio === "100",
    );
    await open();
    fill(caseF2?.inputs ?? ma36SustainableGrowth.inputs);
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("plannedGrowth"));
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma36RuleBreaks[0]?.inputs ?? ma36SustainableGrowth.inputs);
    expect(rules()).toEqual(["Return on equity × retention is at least 100%; change the inputs"]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
