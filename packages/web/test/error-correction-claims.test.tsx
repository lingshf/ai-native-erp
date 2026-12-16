// FAMA-67 (D1263 ④, S63 rules 27, 31): every contrast typed into the page shows its own effect
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" row by row. An understatement is said
// in words too (少计), not by colour or the minus sign alone.
import {
  errorCorrectionClaimFigures,
  errorCorrectionClaimText,
  errorCorrectionTeaching,
} from "@erp/core/contracts/error-correction";
import {
  type ErrorCorrectionContrast,
  fa35Contrasts,
  fa35ErrorCorrection,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { errorCorrectionEn as en } from "../src/error-correction/error-correction-labels-en.ts";
import { errorCorrectionZh as zh } from "../src/error-correction/error-correction-labels.ts";
import type { Language } from "../src/ui/labels.ts";
import { claims, effect, fill, open, shown, type Text } from "./error-correction-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, ErrorCorrectionContrast][] = [
  ["sample", fa35ErrorCorrection],
  ...Object.entries(fa35Contrasts),
];

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ expected }: ErrorCorrectionContrast, language: Language) {
  const figures = errorCorrectionClaimFigures(expected, (value) => decimalText(value, language));
  return errorCorrectionClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, D to U. */
const amountsOf = ({ expected }: ErrorCorrectionContrast) =>
  [
    expected.expenseAdjustment,
    expected.taxExpenseReduction,
    expected.netProfitReduction,
    expected.surplusReserveReduction,
    expected.retainedEarningsReduction,
  ].map((amount) => decimalText(amount, "zh"));

const teaching = (language: Language) =>
  errorCorrectionTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER = /应交所得税|递延所得税|现金流量|会计政策变更|会计估计变更|不切实可行|附注/u;
/** What each method's sentences never say: this year's profit, or a restatement. */
const NEVER_FOR = {
  retrospective_restatement: /调整本年利润|计入本年损益|计入本期损益/u,
  current_period: /采用追溯|追溯重述法|年初未分配利润调减/u,
} as const;
/** The results without the fixed scope note, which names what the page leaves out. */
const claimed = () => shown().replace(zh["erc.assume.scope"], "");

/** Opens the page with a contrast typed in. */
async function typed(contrast: ErrorCorrectionContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-67 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(effect().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(claimed()).not.toMatch(NEVER);
    expect(claims().join("")).not.toMatch(NEVER_FOR[contrast.expected.claims.method]);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=FA-35", [], t as Text);
    expect(claims()).toEqual(claimsOf(fa35ErrorCorrection, language));
    expect(shown()).toContain(teaching(language));
  });
});

const restated =
  "该前期差错重要，采用追溯重述法：通过以前年度损益调整，调整年初留存收益和比较报表的相关数字。";
const current = "该前期差错不重要，不追溯重述，直接计入本期损益，年初留存收益不调整。";
const noAmount = "原已确认的费用等于应确认的费用，没有需要更正的金额。";

describe("FAMA-67 Claim 渲染清单 (D1253 ②)", () => {
  it("sample: restated retrospectively; the prior profit was overstated by 500,000.00", async () => {
    await open("?sample=FA-35");
    expect(claims()).toEqual([
      restated,
      "应确认的费用比原已确认的多 500,000.00，前期利润多计 500,000.00（税前）。",
    ]);
  });

  it("a: understated by 300,000.00, unsigned in the sentence", async () => {
    await typed(fa35Contrasts.profitUnderstated);
    expect(claims()[1]).toBe(
      "原已确认的费用比应确认的多 300,000.00，前期利润少计 300,000.00（税前）。",
    );
  });

  it("b and c3: nothing to correct under either method; no amount", async () => {
    await typed(fa35Contrasts.noDifference);
    expect(claims()).toEqual([restated, noAmount]);
    cleanup();
    await typed(fa35Contrasts.immaterialNoDifference);
    expect(claims()).toEqual([current, noAmount]);
  });

  it("c and c2: an immaterial error is corrected in the current period", async () => {
    await typed(fa35Contrasts.immaterial);
    expect(claims()[0]).toBe(current);
    cleanup();
    await typed(fa35Contrasts.immaterialUnderstated);
    expect(claims()).toEqual([
      current,
      "原已确认的费用比应确认的多 300,000.00，前期利润少计 300,000.00（税前）。",
    ]);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=FA-35", [], en);
    expect(claims()).toEqual([
      "The prior-period error is material, so it is restated retrospectively: through the prior-year profit and loss adjustment, opening retained earnings and the comparative figures are restated.",
      "The correct expense exceeds the recorded expense by 500,000.00, so the prior period's profit before tax was overstated by 500,000.00.",
    ]);
  });
});
