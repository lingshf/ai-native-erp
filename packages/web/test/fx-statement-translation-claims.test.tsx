// FAMA-63 (D1251 ④, S63 rules 27, 31): every contrast typed into the page shows its own translated
// balance sheet, exactly the claim sentence of its own `result.claims` and none of another value's,
// and the fixed principle. A debit is shown in words too (借记, a minus sign), not by colour alone.
import {
  fxStatementTranslationClaimText,
  fxStatementTranslationPrinciple,
} from "@erp/core/contracts/fx-statement-translation";
import {
  type FxStatementTranslationContrast,
  fa32Contrasts,
  fa32FxStatementTranslation,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fxStatementTranslationEn as en } from "../src/fx-statement-translation/fx-statement-translation-labels-en.ts";
import { fxStatementTranslationZh as zh } from "../src/fx-statement-translation/fx-statement-translation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  fill,
  input,
  open,
  rmb,
  shown,
  statement,
  type Text,
  type,
} from "./fx-statement-translation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, FxStatementTranslationContrast][] = [
  ["sample", fa32FxStatementTranslation],
  ...Object.entries(fa32Contrasts),
];

/** The claim sentence a contrast's claim chooses, as the page words it. */
function claimOf({ expected }: FxStatementTranslationContrast, language: Language) {
  const unsigned = expected.translationDifference.replace(/^-/u, "");
  return fxStatementTranslationClaimText(
    language,
    expected.claims,
    decimalText(unsigned, language),
  );
}

/** The yuan column as the page shows it, top to bottom. */
function yuanOf({ expected }: FxStatementTranslationContrast) {
  return [
    expected.assets,
    expected.liabilities,
    expected.paidInCapital,
    expected.closingRetainedEarnings,
    expected.closingTranslationDifference,
    expected.equity,
    expected.assets,
  ].map((amount) => decimalText(amount, "zh"));
}

/** Claims the page never makes (task "不允许的论断" and "三端措辞 — 不说"). */
const NEVER =
  /计入财务费用|汇兑收益|汇兑损失|计入当期损益|少数股东|处置境外经营|恶性通货膨胀|盈余公积|股利|汇率相同就没有差额|期末汇率高于平均汇率/u;

describe("FAMA-63 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own sheet, sentence and principle", async (_name, contrast) => {
    await open();
    fill(contrast.inputs);
    expect(statement().map((row) => row[3])).toEqual(yuanOf(contrast));
    expect(statement()[3]?.[1]).toBe(decimalText(contrast.expected.foreignRetainedEarnings, "zh"));
    expect(statement()[5]?.[1]).toBe(decimalText(contrast.expected.foreignEquity, "zh"));
    const own = claimOf(contrast, "zh");
    expect(shown()).toContain(own);
    for (const [, other] of cases) {
      const sentence = claimOf(other, "zh");
      if (sentence !== own) expect(shown()).not.toContain(sentence);
    }
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(fxStatementTranslationPrinciple("zh"));
  });

  it("a: the closing rate 6.9 reads −75,000.00 and 借记, both emphasised", async () => {
    await open("?sample=FA-32");
    type(input("closingRate"), "6.9");
    expect(rmb(4)).toBe("77,500.00");
    const negative = [...document.querySelectorAll(".fst-negative")].map(
      (node) => node.textContent,
    );
    expect(negative).toEqual([
      "本年外币报表折算差额 = 期末 77,500.00 − 期初 152,500.00 = −75,000.00",
      "本年外币报表折算差额 75,000.00，借记其他综合收益。",
    ]);
  });

  it("d: a negative closing balance or equity is emphasised and keeps its minus sign", async () => {
    await open();
    fill(fa32Contrasts.negativeNetAssets.inputs);
    for (const cell of document.querySelectorAll(".fst-table td.fst-negative"))
      expect(cell.textContent?.startsWith("−")).toBe(true);
    expect(document.querySelectorAll(".fst-table td.fst-negative").length).toBeGreaterThan(0);
  });

  it("b: no difference says 为 0 and gives no amount in the sentence", async () => {
    await open();
    fill(fa32Contrasts.noDifference.inputs);
    expect(shown()).toContain("本年外币报表折算差额为 0。");
    expect(shown()).not.toMatch(/[贷借]记其他综合收益/u);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentence and the principle in %s", async (language, t) => {
    await open("?sample=FA-32", [], t as Text);
    expect(shown()).toContain(claimOf(fa32FxStatementTranslation, language));
    expect(shown()).toContain(fxStatementTranslationPrinciple(language));
  });
});
