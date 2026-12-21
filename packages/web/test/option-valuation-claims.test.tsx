// FAMA-78 (D1312 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own three
// tables, exactly the claim sentences of its own `result.claims` — moneyness first, then time
// value, then the detail sentence — and none of another value's, the fixed teaching paragraph and
// the simplifications; and case x's whole-set rule (r not below u), which shows only the rule text
// and puts ✦ out of scope. The task's "Claim 渲染清单" is in option-valuation-claim-list.test.tsx.
import {
  optionValuationClaimFigures,
  optionValuationClaimInputs,
  optionValuationClaimText,
  optionValuationTeaching,
} from "@erp/core/contracts/option-valuation";
import {
  ma35Contrasts,
  ma35FieldErrors,
  ma35OptionValuation,
  ma35RuleBreaks,
  type OptionValuationContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { optionValuationEn as en } from "../src/option-valuation/option-valuation-labels-en.ts";
import { optionValuationZh as zh } from "../src/option-valuation/option-valuation-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  missingReason,
  open,
  rules,
  shown,
  type Text,
  typed,
  valuation,
} from "./option-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, OptionValuationContrast][] = [
  ["sample", ma35OptionValuation],
  ...Object.entries(ma35Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: OptionValuationContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = optionValuationClaimFigures(expected, optionValuationClaimInputs(inputs), format);
  return optionValuationClaimText(language, expected.claims, figures);
}

/** The value column as the page shows it, Su to TV. */
const valuesOf = ({ expected: e }: OptionValuationContrast) =>
  [
    e.upPrice,
    e.downPrice,
    e.upPayoff,
    e.downPayoff,
    e.hedgeRatio,
    e.borrowing,
    e.callValue,
    e.upProbability,
    e.putValue,
    e.intrinsicValue,
    e.timeValue,
  ].map((value) => decimalText(value, "zh"));

const teaching = (language: Language) =>
  optionValuationTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /布莱克|斯科尔斯|Black|Scholes|多期二叉树|美式期权|提前行权|股利调整|实物期权|应当买入|应当卖出|应当行权|应该买入|应该卖出|隐含波动率|股份支付/u;

describe("FAMA-78 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own tables, sentences, teaching and notes", async (_name, contrast) => {
    await typed(contrast);
    expect(valuation().map((row) => row[1])).toEqual(valuesOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
    expect(shown()).toContain(zh["ov.simplified"]);
    expect(rules()).toEqual([]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=MA-35", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma35OptionValuation, language));
    expect(shown()).toContain(teaching(language));
    expect(shown()).toContain(t["ov.simplified"]);
  });
});

describe("FAMA-78 whole-set rule (x)", () => {
  it.each(ma35RuleBreaks.map((caseX) => [caseX.inputs.riskFreeRate, caseX] as const))(
    "r %s: only the rule text, no table or claims; ✦ out of scope",
    async (_r, { inputs }) => {
      await open();
      fill(inputs);
      expect(rules()).toEqual([zh["ov.rule.rate_not_below_up_move"]]);
      expect(rules()).toEqual(["无风险利率不低于上行幅度，先修改输入"]);
      expectNoResult(zh["ov.outOfScope"]);
      expect(explain().title).toBe("不在本页范围，先修改输入");
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("x′: with K cleared as well only the field is named; the rule is not judged", async () => {
    const [caseX2] = ma35FieldErrors.filter(({ inputs }) => inputs.riskFreeRate === "25");
    await open();
    fill(caseX2?.inputs ?? ma35OptionValuation.inputs);
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("strikePrice"));
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma35RuleBreaks[0]?.inputs ?? ma35OptionValuation.inputs);
    expect(rules()).toEqual(["The risk-free rate is not below the up move; change the inputs"]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
