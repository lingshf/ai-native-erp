// FAMA-73 (D1299 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own valuation
// table, exactly the claim sentences of its own `result.claims` — the terminal value's share
// first, then the equity — and none of another value's, and the fixed teaching paragraph; then the
// task's "Claim 渲染清单" for each of the four terminal × equity cells, and n4's whole-set rule
// shown instead of a result. A negative amount is quoted with its minus sign, as the table shows it.
import {
  enterpriseValuationClaimFigures,
  enterpriseValuationClaimText,
  enterpriseValuationFieldText,
  enterpriseValuationTeaching,
} from "@erp/core/contracts/enterprise-valuation";
import {
  type EnterpriseValuationContrast,
  ma32Contrasts,
  ma32EnterpriseValuation,
  ma32RuleBreaks,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { enterpriseValuationEn as en } from "../src/enterprise-valuation/enterprise-valuation-labels-en.ts";
import { enterpriseValuationZh as zh } from "../src/enterprise-valuation/enterprise-valuation-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import type { Language } from "../src/ui/labels.ts";
import {
  claims,
  expectNoResult,
  explain,
  fill,
  open,
  rules,
  shown,
  type Text,
  valuation,
} from "./enterprise-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, EnterpriseValuationContrast][] = [
  ["sample", ma32EnterpriseValuation],
  ...Object.entries(ma32Contrasts),
];

/** ND as the page echoes it: the input's normalised text. */
const netDebtOf = ({ inputs }: EnterpriseValuationContrast) =>
  enterpriseValuationFieldText(inputs.netDebt);

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf(contrast: EnterpriseValuationContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const { expected } = contrast;
  const figures = enterpriseValuationClaimFigures(expected, netDebtOf(contrast), format);
  return enterpriseValuationClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, PV1 to Q; ND is the input. */
const amountsOf = (contrast: EnterpriseValuationContrast) => {
  const { expected: e } = contrast;
  return [
    e.presentValue1,
    e.presentValue2,
    e.presentValue3,
    e.forecastPresentValue,
    e.terminalValue,
    e.terminalPresentValue,
    e.entityValue,
    netDebtOf(contrast),
    e.equityValue,
  ].map((amount) => decimalText(amount, "zh"));
};

const teaching = (language: Language) =>
  enterpriseValuationTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /股票价值|股利|股权现金流量|市盈率|市净率|市销率|相对价值|多阶段|负增长|值得投资|不值得|应当收购|经营|不可靠/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: EnterpriseValuationContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-73 figures and claims per contrast (rule 31)", () => {
  it.each(cases)("%s: its own table, sentences and teaching", async (_name, contrast) => {
    await typed(contrast);
    expect(valuation().map((row) => row[1])).toEqual(amountsOf(contrast));
    const own = claimsOf(contrast, "zh");
    expect(claims()).toEqual(own);
    for (const [, other] of cases)
      for (const sentence of claimsOf(other, "zh"))
        if (!own.includes(sentence)) expect(shown()).not.toContain(sentence);
    expect(shown()).not.toMatch(NEVER);
    expect(shown()).toContain(teaching("zh"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("speaks the sample's sentences and the teaching in %s", async (language, t) => {
    await open("?sample=MA-32", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma32EnterpriseValuation, language));
    expect(shown()).toContain(teaching(language));
  });
});

const dominant = (pvtv: string, pvf: string) =>
  `终值现值 ${pvtv} 高于预测期现金流量现值合计 ${pvf}，企业价值主要来自预测期以后。`;
const notDominant = (pvtv: string, pvf: string) =>
  `终值现值 ${pvtv} 不高于预测期现金流量现值合计 ${pvf}，企业价值主要不是来自预测期以后。`;
const positive = (e: string, nd: string, q: string) =>
  `企业实体价值 ${e} 减去净债务 ${nd}，股权价值为 ${q}。`;
const nonPositive = (e: string, nd: string, q: string) =>
  `企业实体价值 ${e} 减去净债务 ${nd}，股权价值为 ${q}，不大于零，按本页口径股权没有价值。`;

const sampleTerminal = dominant("12,622.09", "1,725.01");
const highWaccTerminal = notDominant("1,213.78", "1,239.87");

/** terminal × equity: all four cells, each with a fixed MA-32 value, and the boundaries. */
const branches: [string, EnterpriseValuationContrast, string[]][] = [
  [
    "dominant × positive (sample)",
    ma32EnterpriseValuation,
    [sampleTerminal, positive("14,347.10", "3,000.00", "11,347.10")],
  ],
  [
    "dominant × nonPositive (b)",
    ma32Contrasts.heavyDebt,
    [sampleTerminal, nonPositive("14,347.10", "20,000.00", "−5,652.90")],
  ],
  [
    "notDominant × positive (c), ND signed",
    ma32Contrasts.netAssets,
    [highWaccTerminal, positive("2,453.65", "−500.00", "2,953.65")],
  ],
  [
    "notDominant × nonPositive (a), Q signed",
    ma32Contrasts.highWacc,
    [highWaccTerminal, nonPositive("2,453.65", "3,000.00", "−546.35")],
  ],
  [
    "Q 0.00 is not positive (d)",
    ma32Contrasts.zeroEquity,
    [sampleTerminal, nonPositive("14,347.10", "14,347.10", "0.00")],
  ],
  [
    "a negative PVF is always dominated (w2)",
    ma32Contrasts.w2,
    [
      dominant("99.97", "−1,999,700.01"),
      nonPositive("−1,999,600.04", "999,999,999.99", "−1,001,999,600.03"),
    ],
  ],
];

describe("FAMA-73 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-32", [], en);
    expect(claims()).toEqual([
      "The terminal value's present value of 12,622.09 is above the 1,725.01 total present value of the forecast years, so most of the value comes after them.",
      "The entity value of 14,347.10 less net debt of 3,000.00 gives an equity value of 11,347.10.",
    ]);
  });
});

describe("FAMA-73 whole-set rule (n4)", () => {
  it.each(ma32RuleBreaks.map((caseN4) => [caseN4.inputs.growthRate, caseN4] as const))(
    "g %s: only the rule text, no table or claims; ✦ out of scope",
    async (_g, { inputs }) => {
      await open();
      fill(inputs);
      expect(rules()).toEqual([zh["ev.rule.growth_not_below_wacc"]]);
      expect(rules()).toEqual(["永续增长率不低于加权平均资本成本，永续增长模型不适用"]);
      expectNoResult(zh["ev.outOfScope"]);
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("w 0.01% above g is in scope (n4″)", async () => {
    await typed(ma32Contrasts.w3);
    expect(rules()).toEqual([]);
    expect(valuation()).toHaveLength(9);
  });

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma32RuleBreaks[0]?.inputs ?? ma32EnterpriseValuation.inputs);
    expect(rules()).toEqual([en["ev.rule.growth_not_below_wacc"]]);
    expect(explain(en).title).toBe(en["ev.outOfScope"]);
  });
});
