// FAMA-78 (D1312 ⑤, S63 rules 27, 31): every contrast typed into the page shows its own three
// tables, exactly the claim sentences of its own `result.claims` — moneyness first, then time
// value, then the detail sentence — and none of another value's, the fixed teaching paragraph and
// the simplifications; then the task's "Claim 渲染清单" for each of the four moneyness × time-value
// cells and the boundaries (d: S0 = K; b: TV = 0; f: K = Su), in Chinese and English; and case x's
// whole-set rule (r not below u), which shows only the rule text and puts ✦ out of scope.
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

/** Opens the page with a contrast typed in. */
async function typed(contrast: OptionValuationContrast, t: Text = zh) {
  await open("", [], t);
  fill(contrast.inputs);
}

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

const inTheMoney = (s0: string, k: string, iv: string) =>
  `现价 ${s0} 高于执行价格 ${k}，看涨期权处于实值，内在价值 ${iv}。`;
const notInTheMoney = (s0: string, k: string) =>
  `现价 ${s0} 不高于执行价格 ${k}，看涨期权不处于实值，内在价值 0.00。`;
const hasTimeValue = (c: string, tv: string) => `看涨期权价值 ${c} 高于内在价值，时间价值 ${tv}。`;
const noTimeValue = (c: string) => `看涨期权价值 ${c} 不高于内在价值，没有时间价值。`;
/** Su, Sd, Cu, Cd, H, B, p, P. */
const detail = (...[su, sd, cu, cd, h, b, p, put]: string[]) =>
  `上行股价 ${su}、下行股价 ${sd}，到期价值 ${cu} / ${cd}；套期保值比率 ${h}，借款 ${b}；风险中性上行概率 ${p}；看跌期权价值 ${put}。`;
const ends = ["75.00", "48.00"];

/** moneyness × time value: all four cells, each with a fixed MA-35 value, and the boundaries. */
const branches: [string, OptionValuationContrast, string[]][] = [
  [
    "notInTheMoney × hasTimeValue (sample)",
    ma35OptionValuation,
    [
      notInTheMoney("60.00", "62.00"),
      hasTimeValue("6.45", "6.45"),
      detail(...ends, "13.00", "0.00", "0.4815", "22.44", "0.5111", "6.65"),
    ],
  ],
  [
    "inTheMoney × hasTimeValue (a, K 40)",
    ma35Contrasts.inTheMoney,
    [
      inTheMoney("60.00", "40.00", "20.00"),
      hasTimeValue("21.17", "1.17"),
      detail(...ends, "35.00", "8.00", "1.0000", "38.83", "0.5111", "0.00"),
    ],
  ],
  [
    "inTheMoney × noTimeValue (b, K 40 and r 0), TV 0.00",
    ma35Contrasts.noTimeValue,
    [
      inTheMoney("60.00", "40.00", "20.00"),
      noTimeValue("20.00"),
      detail(...ends, "35.00", "8.00", "1.0000", "40.00", "0.4444", "0.00"),
    ],
  ],
  [
    "notInTheMoney × noTimeValue (c, K 80)",
    ma35Contrasts.worthless,
    [
      notInTheMoney("60.00", "80.00"),
      noTimeValue("0.00"),
      detail(...ends, "0.00", "0.00", "0.0000", "0.00", "0.5111", "17.67"),
    ],
  ],
  [
    "S0 = K is not in the money (d, K 60)",
    ma35Contrasts.atTheMoney,
    [
      notInTheMoney("60.00", "60.00"),
      hasTimeValue("7.44", "7.44"),
      detail(...ends, "15.00", "0.00", "0.5556", "25.89", "0.5111", "5.70"),
    ],
  ],
  [
    "r 0 alone keeps the time value (e)",
    ma35Contrasts.noInterest,
    [
      notInTheMoney("60.00", "62.00"),
      hasTimeValue("5.78", "5.78"),
      detail(...ends, "13.00", "0.00", "0.4815", "23.11", "0.4444", "7.78"),
    ],
  ],
  [
    "K = Su pays nothing, H 0 (f, K 75)",
    ma35Contrasts.strikeAtUpPrice,
    [
      notInTheMoney("60.00", "75.00"),
      noTimeValue("0.00"),
      detail(...ends, "0.00", "0.00", "0.0000", "0.00", "0.5111", "12.82"),
    ],
  ],
  [
    "the widest figures keep their digit groups (w1)",
    ma35Contrasts.w1,
    [
      inTheMoney("9,999,999.99", "0.01", "9,999,999.98"),
      noTimeValue("9,999,999.98"),
      detail(
        "109,999,999.89",
        "1,000.00",
        "109,999,999.88",
        "999.99",
        "1.0000",
        "0.01",
        "0.0909",
        "0.00",
      ),
    ],
  ],
  [
    "the widest put (w2)",
    ma35Contrasts.w2,
    [
      notInTheMoney("9,999,999.99", "9,999,999.99"),
      hasTimeValue("9,090,537.15", "9,090,537.15"),
      detail(
        "109,999,999.89",
        "1,000.00",
        "99,999,999.90",
        "0.00",
        "0.9091",
        "454.57",
        "0.1818",
        "4,090,787.17",
      ),
    ],
  ],
];

describe("FAMA-78 Claim 渲染清单 (D1253 ②)", () => {
  it.each(branches)("%s", async (_branch, contrast, sentences) => {
    await typed(contrast);
    expect(claims()).toEqual(sentences);
  });

  it.each([
    [
      "notInTheMoney × hasTimeValue (sample)",
      ma35OptionValuation,
      [
        "The stock price 60.00 is not above the strike 62.00, so the call is not in the money; intrinsic value is 0.00.",
        "The call is worth 6.45, above its intrinsic value; time value is 6.45.",
        "Up price 75.00, down price 48.00; call payoffs 13.00 / 0.00; hedge ratio 0.4815, borrowing 22.44; risk-neutral up probability 0.5111; put value 6.65.",
      ],
    ],
    [
      "inTheMoney × hasTimeValue (a)",
      ma35Contrasts.inTheMoney,
      [
        "The stock price 60.00 is above the strike 40.00, so the call is in the money with intrinsic value 20.00.",
        "The call is worth 21.17, above its intrinsic value; time value is 1.17.",
        "Up price 75.00, down price 48.00; call payoffs 35.00 / 8.00; hedge ratio 1.0000, borrowing 38.83; risk-neutral up probability 0.5111; put value 0.00.",
      ],
    ],
    [
      "inTheMoney × noTimeValue (b)",
      ma35Contrasts.noTimeValue,
      [
        "The stock price 60.00 is above the strike 40.00, so the call is in the money with intrinsic value 20.00.",
        "The call is worth 20.00, no more than its intrinsic value, so it has no time value.",
        "Up price 75.00, down price 48.00; call payoffs 35.00 / 8.00; hedge ratio 1.0000, borrowing 40.00; risk-neutral up probability 0.4444; put value 0.00.",
      ],
    ],
    [
      "notInTheMoney × noTimeValue (c)",
      ma35Contrasts.worthless,
      [
        "The stock price 60.00 is not above the strike 80.00, so the call is not in the money; intrinsic value is 0.00.",
        "The call is worth 0.00, no more than its intrinsic value, so it has no time value.",
        "Up price 75.00, down price 48.00; call payoffs 0.00 / 0.00; hedge ratio 0.0000, borrowing 0.00; risk-neutral up probability 0.5111; put value 17.67.",
      ],
    ],
  ] as const)("speaks %s in English", async (_branch, contrast, sentences) => {
    await typed(contrast, en);
    expect(claims()).toEqual(sentences);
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
