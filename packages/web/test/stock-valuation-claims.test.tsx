// FAMA-72 (D1290 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own valuation
// table, exactly the claim sentences of its own `result.claims` and none of another value's, and
// the fixed teaching paragraph; then the task's "Claim 渲染清单" for each of the six growth ×
// decision branches, and n4's whole-set rule shown instead of a result. D below the price is said
// in words too, not by colour or the minus sign alone.
import {
  stockValuationClaimFigures,
  stockValuationClaimText,
  stockValuationFieldText,
  stockValuationTeaching,
} from "@erp/core/contracts/stock-valuation";
import {
  ma31Contrasts,
  ma31RuleBreaks,
  ma31StockValuation,
  type StockValuationContrast,
} from "@erp/core/textbook";
import { cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { decimalText } from "../src/management/page-text.ts";
import { stockValuationEn as en } from "../src/stock-valuation/stock-valuation-labels-en.ts";
import { stockValuationZh as zh } from "../src/stock-valuation/stock-valuation-labels.ts";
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
} from "./stock-valuation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const cases: [string, StockValuationContrast][] = [
  ["sample", ma31StockValuation],
  ...Object.entries(ma31Contrasts),
];

/** g, rs and P as the page echoes them: the inputs' normalised texts. */
const echoed = ({ growthRate, requiredReturn, price }: StockValuationContrast["inputs"]) => ({
  growthRate: stockValuationFieldText(growthRate),
  requiredReturn: stockValuationFieldText(requiredReturn),
  price: stockValuationFieldText(price),
});

/** The claim sentences a contrast's claims choose, as the page words them. */
function claimsOf({ inputs, expected }: StockValuationContrast, language: Language) {
  const format = (value: string) => decimalText(value, language);
  const figures = stockValuationClaimFigures(expected, echoed(inputs), format);
  return stockValuationClaimText(language, expected.claims, figures);
}

/** The amount column as the page shows it, D1 to D; P is the input. */
const amountsOf = ({ inputs, expected }: StockValuationContrast) =>
  [expected.nextDividend, expected.shareValue, echoed(inputs).price, expected.valueLessPrice].map(
    (amount) => decimalText(amount, "zh"),
  );

const teaching = (language: Language) =>
  stockValuationTeaching(language).join(language === "zh" ? "" : " ");

/** Claims the page never makes (task "三端措辞 — 不说"). */
const NEVER =
  /债券|两阶段|非固定增长|负增长|预期报酬率|期望报酬率|内部收益率|优先股|市盈率|增长率高|所以值得|交易费用|税收/u;

/** Opens the page with a contrast typed in. */
async function typed(contrast: StockValuationContrast) {
  await open();
  fill(contrast.inputs);
}

describe("FAMA-72 figures and claims per contrast (rule 31)", () => {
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
    await open("?sample=MA-31", [], t as Text);
    expect(claims()).toEqual(claimsOf(ma31StockValuation, language));
    expect(shown()).toContain(teaching(language));
  });
});

const zero = (v: string) =>
  `股利不增长，按零增长模型，股票价值 ${v} 等于每年股利除以必要报酬率 10.00%。`;
const constant = (g: string, v: string, rs = "10.00") =>
  `股利每年按 ${g}% 固定增长，按固定增长模型，股票价值 ${v} 等于下一年股利除以必要报酬率 ${rs}% 与增长率之差。`;
const worth = (p: string, d: string) => `股票价值比市场价格 ${p} 高 ${d}，按本页口径值得购买。`;
const notWorth = (p: string, d: string) =>
  `股票价值比市场价格 ${p} 低 ${d}，按本页口径不值得购买。`;
const equal = (p: string) => `股票价值等于市场价格 ${p}，按本页口径买与不买无差别。`;

/** growth × decision: all six branches, each with a fixed MA-31 value (task "分支格"). */
const branches: [string, StockValuationContrast, string[]][] = [
  ["zero × worth (d)", ma31Contrasts.zeroWorth, [zero("20.00"), worth("15.00", "5.00")]],
  [
    "zero × notWorth (a), D unsigned",
    ma31Contrasts.zeroGrowth,
    [zero("20.00"), notWorth("40.00", "20.00")],
  ],
  ["zero × equal (c)", ma31Contrasts.zeroEqual, [zero("20.00"), equal("20.00")]],
  [
    "constant × worth (sample)",
    ma31StockValuation,
    [constant("5.00", "42.00"), worth("40.00", "2.00")],
  ],
  [
    "constant × notWorth (e)",
    ma31Contrasts.higherReturn,
    [constant("5.00", "30.00", "12.00"), notWorth("40.00", "10.00")],
  ],
  ["constant × equal (b)", ma31Contrasts.equalPrice, [constant("5.00", "42.00"), equal("42.00")]],
];

describe("FAMA-72 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it("speaks the English rows with the same figures", async () => {
    await open("?sample=MA-31", [], en);
    expect(claims()).toEqual([
      "Dividends grow at 5.00% a year, so under the constant-growth model the share's value of 42.00 is next year's dividend divided by the required return of 10.00% less the growth rate.",
      "The value is 2.00 above the market price of 40.00, so on this page's basis the share is worth buying.",
    ]);
  });
});

describe("FAMA-72 whole-set rule (n4)", () => {
  it.each(ma31RuleBreaks.map((caseN4) => [caseN4.inputs.growthRate, caseN4] as const))(
    "g %s: only the rule text, no table or claims; ✦ out of scope",
    async (_g, { inputs }) => {
      await open();
      fill(inputs);
      expect(rules()).toEqual([zh["sv.rule.growth_not_below_return"]]);
      expectNoResult(zh["sv.outOfScope"]);
      expect(document.querySelectorAll("[aria-invalid='true']")).toHaveLength(0);
    },
  );

  it("speaks the rule in English", async () => {
    await open("", [], en);
    fill(ma31RuleBreaks[0]?.inputs ?? ma31StockValuation.inputs);
    expect(rules()).toEqual([en["sv.rule.growth_not_below_return"]]);
    expect(explain(en).title).toBe(en["sv.outOfScope"]);
  });
});
