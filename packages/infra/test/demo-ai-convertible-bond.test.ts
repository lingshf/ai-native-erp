import {
  type AiInterpretContext,
  aiInterpretLimits,
  type ConvertibleBondClaims,
  type ConvertibleBondFinancingInput,
  convertibleBondClaimValues,
} from "@erp/core/application";
import { ma39Contrasts as cases, ma39ConvertibleBond as ma39, withMa39 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import { claimExpectations, methodPattern } from "./support/convertible-bond-claim-patterns.ts";
import {
  convertibleBondContext,
  NEVER,
  wB,
  wC,
} from "./support/demo-answer-cases-convertible-bond.ts";
import { searchEntries } from "./support/demo-answer-search-scopes.ts";
import { startsOf } from "./support/demo-answer-search-suite.ts";

// FAMA-85 (D1327) AC 4 and 6: the demo answer quotes the context's own figures in the task book's
// order, in both languages, word for word as recompute-fama85.py prints the sample, b and c; each
// claim value's sentence appears only in that value's cases, with and without the teaching
// paragraph (S63 rule 31). The Copilot instruction's side is in
// http/ai-interpret-ma-s81-convertible-bond.test.ts.
type Language = "zh" | "en";
type Combination = `${ConvertibleBondClaims["conversion"]}/${ConvertibleBondClaims["range"]}`;
const answer = (language: Language, input: ConvertibleBondFinancingInput, teaching = true) =>
  demoInterpretAnswer({
    ...convertibleBondContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: ConvertibleBondFinancingInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

const named = [
  ["sample", ma39.inputs],
  ...Object.entries(cases).map(([name, example]) => [name, example.inputs]),
  ["wC", wC],
  ["wB", wB],
] as [string, ConvertibleBondFinancingInput][];
const combinations = convertibleBondClaimValues.conversion.flatMap((conversion) =>
  convertibleBondClaimValues.range.map((range) => ({ conversion, range })),
);
const nameOf = ({ conversion, range }: ConvertibleBondClaims): Combination =>
  `${conversion}/${range}`;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
const principles = {
  zh: "\n\n管理会计原理：底线价值是纯债券价值与转换价值中的较大者。税前筹资成本是使投资者各年现金流现值等于发行价格的折现率。它高于普通债券利率投资者才会购买，低于税前股权成本发行人才会发行。本页只计算，不记账。",
  en: "\n\nManagement accounting principles: The floor value is the larger of the straight-bond value and the conversion value. The pre-tax cost is the rate that prices the investor's cash flows at the issue price. Investors buy only above the straight-bond rate; the issuer issues only below the pre-tax cost of equity. Nothing is posted.",
};

/** recompute-fama85.py: the sample, b and c, each sentence after the opening, with lengths. */
const printed = [
  {
    name: "sample",
    input: ma39.inputs,
    lengths: [466, 1035],
    zh: [
      "面值 1,000.00，发行价格 1,000.00，票面利率 10.00%，期限 10 年；每张转换 40 股，股价 22.00，年增长 6.00%；第 8 年末按 1,050.00 赎回；普通债券利率 12.00%，税率 25.00%，股权成本 15.00%。",
      "每年利息 100.00，第 8 年末底线价值 1,402.59；投资者现金流的内含报酬率即税前筹资成本 13.14%；税前股权成本 = 15.00% ÷（1 − 25.00%）= 20.00%。",
      "第 8 年末转换价值 1,402.59 高于赎回价格 1,050.00，投资者选择转换。",
      "按本页口径，税前筹资成本 13.14% 高于普通债券利率 12.00%、低于税前股权成本 20.00%，在可接受区间内。",
    ],
    en: [
      "Face 1,000.00, price 1,000.00, coupon 10.00%, 10 years; converts into 40 shares at 22.00, growing 6.00% a year; called at 1,050.00 at year 8; straight-bond rate 12.00%, tax 25.00%, cost of equity 15.00%.",
      "Coupon 100.00 a year; floor value 1,402.59 at year 8; the investor's IRR, the pre-tax cost, is 13.14%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%.",
      "At year 8 the conversion value 1,402.59 is above the call price 1,050.00, so the investor converts.",
      "On this page's basis, the pre-tax cost 13.14% is above the straight-bond rate 12.00% and below the pre-tax cost of equity 20.00%: within the acceptable range.",
    ],
  },
  {
    name: "b",
    input: cases.redeemed.inputs,
    lengths: [465, 1051],
    zh: [
      "面值 1,000.00，发行价格 1,000.00，票面利率 10.00%，期限 10 年；每张转换 40 股，股价 22.00，年增长 2.00%；第 8 年末按 1,050.00 赎回；普通债券利率 12.00%，税率 25.00%，股权成本 15.00%。",
      "每年利息 100.00，第 8 年末底线价值 1,031.06；投资者现金流的内含报酬率即税前筹资成本 10.43%；税前股权成本 = 15.00% ÷（1 − 25.00%）= 20.00%。",
      "第 8 年末转换价值 1,031.06 不高于赎回价格 1,050.00，投资者接受赎回。",
      "按本页口径，税前筹资成本 10.43% 不高于普通债券利率 12.00%，投资者不会购买；需提高票面利率或转换比率。",
    ],
    en: [
      "Face 1,000.00, price 1,000.00, coupon 10.00%, 10 years; converts into 40 shares at 22.00, growing 2.00% a year; called at 1,050.00 at year 8; straight-bond rate 12.00%, tax 25.00%, cost of equity 15.00%.",
      "Coupon 100.00 a year; floor value 1,031.06 at year 8; the investor's IRR, the pre-tax cost, is 10.43%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%.",
      "At year 8 the conversion value 1,031.06 is not above the call price 1,050.00, so the investor takes the call price.",
      "On this page's basis, the pre-tax cost 10.43% is not above the straight-bond rate 12.00%, so investors will not buy; raise the coupon or the conversion ratio.",
    ],
  },
  {
    name: "c",
    input: cases.doubleRatio.inputs,
    lengths: [464, 1042],
    zh: [
      "面值 1,000.00，发行价格 1,000.00，票面利率 10.00%，期限 10 年；每张转换 80 股，股价 22.00，年增长 6.00%；第 8 年末按 1,050.00 赎回；普通债券利率 12.00%，税率 25.00%，股权成本 15.00%。",
      "每年利息 100.00，第 8 年末底线价值 2,805.17；投资者现金流的内含报酬率即税前筹资成本 20.67%；税前股权成本 = 15.00% ÷（1 − 25.00%）= 20.00%。",
      "第 8 年末转换价值 2,805.17 高于赎回价格 1,050.00，投资者选择转换。",
      "按本页口径，税前筹资成本 20.67% 不低于税前股权成本 20.00%，发行人不会发行；需降低票面利率或转换比率。",
    ],
    en: [
      "Face 1,000.00, price 1,000.00, coupon 10.00%, 10 years; converts into 80 shares at 22.00, growing 6.00% a year; called at 1,050.00 at year 8; straight-bond rate 12.00%, tax 25.00%, cost of equity 15.00%.",
      "Coupon 100.00 a year; floor value 2,805.17 at year 8; the investor's IRR, the pre-tax cost, is 20.67%; pre-tax cost of equity = 15.00% ÷ (1 − 25.00%) = 20.00%.",
      "At year 8 the conversion value 2,805.17 is above the call price 1,050.00, so the investor converts.",
      "On this page's basis, the pre-tax cost 20.67% is not below the pre-tax cost of equity 20.00%, so the issuer will not issue; lower the coupon or the conversion ratio.",
    ],
  },
] as const;

/**
 * Every placeholder as wide as the renderer can quote it (D1327 D990): amounts 999,999.99, R
 * 10,000, the years 10, percentages 99.99, Ic 999,899.99, the call-year values 21 characters, the
 * pre-tax cost 1000.00 and the pre-tax cost of equity 999900.00.
 */
function lengthOf(language: Language, teaching: boolean, claims: ConvertibleBondClaims) {
  const [amount, rate, value] = ["999999.99", "99.99", "10234881049497.60"];
  const input = {
    ...{ faceValue: amount, issuePrice: amount, couponRate: rate, term: "10" },
    ...{ conversionRatio: "10000", sharePrice: amount, growthRate: rate, callYear: "10" },
    ...{ callPrice: amount, straightRate: rate, taxRate: rate, equityCost: rate },
  };
  const result = {
    ...{ coupon: "999899.99", straightValueAtCall: value, conversionValueAtCall: value },
    ...{ floorValueAtCall: value, investorReceives: value },
    ...{ preTaxCost: "1000.00", preTaxEquityCost: "999900.00", claims },
  };
  const context = { scope: "convertibleBond", language, teaching, input, result } as const;
  return demoInterpretAnswer(context satisfies AiInterpretContext).length;
}

describe("demoConvertibleBond", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength);
  });

  it("a′: the inputs are quoted normalised, 010 as 10.00 and 10 years, 1000.0 as 1,000.00", () => {
    const spelled = withMa39({ couponRate: "010", term: "010", faceValue: "1000.0" });
    expect(everyAnswer(spelled)).toEqual(everyAnswer(ma39.inputs));
    expect(answer("zh", withMa39({ couponRate: "10.00" }))).toContain(printed[0].zh[0]);
  });

  it("wC and wB quote the widest figures, grouped", () => {
    expect(answer("en", wC)).toContain(
      "converts into 10,000 shares at 999,999.99, growing 99.99% a year; called at 0.01 at year 10",
    );
    expect(answer("en", wC)).toContain(
      "At year 10 the conversion value 10,234,881,049,497.60 is above the call price 0.01",
    );
    expect(answer("zh", wB)).toContain("每年利息 999,899.99，第 1 年末底线价值 9,993,702.45");
  });

  it.each(named)("%s says only its own claims' sentences", (_, input) => {
    const { said, unsaid } = claimExpectations(convertibleBondContext(input).result.claims);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).toMatch(methodPattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});

describe("demoConvertibleBond teaching and D990 bounds", () => {
  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", ma39.inputs, true)).toContain("管理会计原理");
    expect(answer("zh", ma39.inputs, false)).toBe(`${opening.zh}${printed[0].zh.join("")}`);
    expect(answer("en", cases.redeemed.inputs, false)).not.toContain("principles: ");
  });

  it("D990 structural bound: every claim combination at the widest fits in both languages", () => {
    for (const inputs of [wC, wB])
      for (const text of everyAnswer(inputs))
        expect(text.length).toBeLessThanOrEqual(aiInterpretLimits.answer);
    const bounds: Record<string, number> = {};
    const widest: Record<string, Combination[]> = {};
    for (const language of ["zh", "en"] as const)
      for (const teaching of [true, false]) {
        const key = `${language}${teaching ? "+principles" : ""}`;
        const lengths = combinations.map((claims) => lengthOf(language, teaching, claims));
        bounds[key] = Math.max(...lengths);
        widest[key] = combinations.filter((_, at) => lengths[at] === bounds[key]).map(nameOf);
      }
    const measured = Math.max(
      ...named.flatMap(([, input]) => everyAnswer(input).map((t) => t.length)),
    );
    console.info("MA-39 structural bounds", bounds, "measured max", measured);
    // The task book's bounds (recompute-fama85.py): Chinese widest at redeem/within, English at
    // redeem/tooHigh; margin 79.
    expect(bounds).toEqual({ "zh+principles": 530, zh: 428, "en+principles": 1121, en: 791 });
    expect(widest).toEqual({
      "zh+principles": ["redeem/within"],
      zh: ["redeem/within"],
      "en+principles": ["redeem/tooHigh"],
      en: ["redeem/tooHigh"],
    });
    expect(aiInterpretLimits.answer - (bounds["en+principles"] ?? 0)).toBe(79);
  });

  it("D990: the search's starts cover all 6 claim combinations", () => {
    const entry = searchEntries.find(({ scope }) => scope === "convertibleBond");
    if (!entry?.claim) throw new Error("convertibleBond is not registered with its claims");
    const starts = startsOf(entry).map(({ inputs }) => inputs as ConvertibleBondFinancingInput);
    const seen = starts.map((input) => nameOf(convertibleBondContext(input).result.claims));
    expect([...new Set(seen)].sort()).toEqual(combinations.map(nameOf).sort());
  });
});
