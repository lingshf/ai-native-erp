// FAMA-81 (D1319 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own table,
// exactly the claim sentences of its own `result.claims` — the method sentence first, then the
// financing claim — and none of another value's, no teaching paragraph (the page has none; the
// sentences are only for the answer) and the simplifications; and case e's whole-set rule (the
// credit period not after the discount period), which shows only the rule text and puts ✦ out of
// scope. The task's "Claim 渲染清单" is in short-term-financing-claim-list.test.tsx.
import {
  shortTermFinancingClaimFigures,
  shortTermFinancingClaimText,
  shortTermFinancingTeaching,
} from "@erp/core/contracts/short-term-financing";
import {
  ma37Contrasts,
  ma37FieldErrors,
  ma37RuleBreaks,
  ma37ShortTermFinancing,
  type ShortTermFinancingContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { shortTermFinancingEn as en } from "../src/short-term-financing/short-term-financing-labels-en.ts";
import { shortTermFinancingZh as zh } from "../src/short-term-financing/short-term-financing-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  comparison,
  expectNoResult,
  explain,
  fill,
  missingReason,
  open,
  rules,
  shown,
  type Text,
  typed,
  valuesOf,
} from "./short-term-financing-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ShortTermFinancingContrast][] = [
  ["sample", ma37ShortTermFinancing],
  ...Object.entries(ma37Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: ShortTermFinancingContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = shortTermFinancingClaimFigures(expected, inputs, format);
  return shortTermFinancingClaimText(language, expected.claims, figures);
}

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /借多少|何时还款|最优|最好|更好|应收账款机会成本|坏账|收账费用|最佳现金持有量|optimal|\bbest\b|\bbetter\b|receivables|bad debts?|cash balance/iu;
/** What only the simplifications may name, as left out; never a claim sentence. */
const LEFT_OUT = /贴现法|加息法|周转信贷|承诺费|discounted interest|add-on|revolving/iu;

/** The page shows none of the answer's teaching sentences. */
function expectNoTeaching(language: Language) {
  for (const sentence of shortTermFinancingTeaching(language))
    expect(shown()).not.toContain(sentence);
}

describe("FAMA-81 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and notes; no teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(comparison().map((row) => row[1])).toEqual(valuesOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(LEFT_OUT);
    expectNoTeaching("zh");
    expect(shown()).toContain(zh["stf.simplified"]);
    expect(rules()).toEqual([]);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences in %s, without the teaching", async (language, t) => {
    await open("?sample=MA-37", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma37ShortTermFinancing, language));
    expect(shown()).not.toMatch(NEVER);
    expectNoTeaching(language);
    expect(shown()).toContain(t["stf.simplified"]);
  });
});

describe("FAMA-81 whole-set rule (e)", () => {
  it.each(
    ma37RuleBreaks.map(
      (caseE) => [caseE.inputs.discountDays, caseE.inputs.creditDays, caseE] as const,
    ),
  )("D %s, N %s: only the rule text, no table or claims; ✦ out of scope", async (_d, _n, e) => {
    await open();
    fill(e.inputs);
    expect(rules()).toEqual([zh["stf.rule.credit_not_after_discount"]]);
    expect(rules()).toEqual(["信用期不晚于折扣期，先修改输入"]);
    expectNoResult(zh["stf.outOfScope"]);
    expect(explain().title).toBe("不在本页范围，先修改输入");
    expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
  });

  it("e with r cleared as well: only the field is named; the rule is not judged", async () => {
    const [caseE2] = ma37FieldErrors.filter(
      ({ inputs }) => inputs.creditDays === "10" && inputs.loanRate === "",
    );
    await open();
    fill(caseE2?.inputs ?? ma37ShortTermFinancing.inputs);
    expect(rules()).toEqual([]);
    expectNoResult(missingReason("loanRate"));
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma37RuleBreaks[0]?.inputs ?? ma37ShortTermFinancing.inputs);
    expect(rules()).toEqual([
      "The credit period is not after the discount period; change the inputs",
    ]);
    expect(explain(en).title).toBe("Outside this page; change the inputs first");
  });
});
