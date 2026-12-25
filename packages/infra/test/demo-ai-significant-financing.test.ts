import { fa48Contrasts, fa48SignificantFinancing, withFa48 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  NEVER,
  sfcInput,
  significantFinancingResult,
} from "./support/demo-answer-cases-significant-financing.ts";
import { claimExpectations } from "./support/significant-financing-claim-patterns.ts";
import {
  answer,
  answered,
  everyAnswer,
  opening,
  principles,
} from "./support/significant-financing-demo.ts";

// FAMA-98 (D1364): the demo answer quotes the context's own figures in the task book's order (the
// facts, the method only without the expedient, the two claims, the close), in both languages,
// word for word as recompute-fama98.out.txt prints the sample, a, b and c — Chinese joined with
// "", English with " ", the teaching paragraph after "\n\n"; each claim value's sentence appears
// only in its own cases, with and without teaching, and the NEVER list nowhere in the whole
// answer (S63 rule 31, S84 action 3). The six combinations and the D990 bounds:
// demo-ai-significant-financing-bounds.test.ts.

const fa48Sample = sfcInput(fa48SignificantFinancing.inputs);
/** A contrast's inputs by its task book name. */
function inputsOf(name: string) {
  const contrast = fa48Contrasts[name];
  if (!contrast) throw new Error(`FA-48 has no contrast ${name}`);
  return sfcInput(contrast.inputs);
}

const timing = {
  deferred: {
    zh: ["延期收款（先转让商品，后一次收款）", "利息收入", "期末摊余成本"],
    en: ["Deferred payment (goods first, paid later)", "interest income", "amortised cost"],
  },
  advance: {
    zh: ["预收款（先一次收款，后转让商品）", "利息费用", "期末合同负债"],
    en: ["Advance payment (paid first, goods later)", "interest expense", "contract liability"],
  },
} as const;
type Timing = keyof typeof timing;
/** The facts sentence; the printed cases differ only in the timing, K, n and r. */
const facts = {
  zh: (t: Timing, k: string, n: string, r: string) =>
    `${timing[t].zh[0]}：合同对价 ${k}，间隔 ${n} 年，年折现率 ${r}%。`,
  en: (t: Timing, k: string, n: string, r: string) =>
    `${timing[t].en[0]}: consideration ${k}, interval (years) ${n}, rate ${r}% a year.`,
};
/** The method sentence for two years: table 2's first and last rows. */
const method = {
  zh: (t: Timing, [i1, c1, i2, c2]: readonly string[]) => {
    const [, interest, closing] = timing[t].zh;
    return (
      `第 1 年${interest} ${i1}，${closing} ${c1}；` +
      `第 2 年${interest} ${i2}，${closing} ${c2}。`
    );
  },
  en: (t: Timing, [i1, c1, i2, c2]: readonly string[]) => {
    const [, interest, closing] = timing[t].en;
    return (
      `Year 1: ${interest} ${i1}, ${closing} ${c1}; ` +
      `year 2: ${interest} ${i2}, ${closing} ${c2}.`
    );
  },
};
const notApplied = {
  zh: (r: string) =>
    `间隔 2 年，超过一年：按年折现率 ${r}% 计算重大融资成分，逐年按实际利率法确认利息。`,
  en: (r: string) =>
    `An interval of 2 years is over a year: the financing component is measured at ${r}% ` +
    "by the effective interest method.",
};
const equal = {
  zh: (p: string) => `交易价格 ${p} 等于合同对价 ${p}：不确认融资成分。`,
  en: (p: string) =>
    `The price ${p} equals the consideration ${p}: no financing component is recognised.`,
};
const close = {
  zh: (p: string, f: string) => `收入按交易价格 ${p} 确认；融资成分 ${f}。`,
  en: (p: string, f: string) =>
    `Revenue is recognised at the price ${p}; the financing component is ${f}.`,
};
const years = ["100,000.00", "1,100,000.00", "110,000.00", "1,210,000.00"];
const flat = ["0.00", "1,210,000.00", "0.00", "1,210,000.00"];

/** recompute-fama98.out.txt `== … 回答`: each sentence after the opening, and the lengths. */
const printed = [
  {
    name: "sample",
    input: fa48Sample,
    lengths: [518, 1097],
    zh: [
      facts.zh("deferred", "1,210,000.00", "2", "10.00"),
      method.zh("deferred", years),
      notApplied.zh("10.00"),
      "交易价格 1,000,000.00 是合同对价 1,210,000.00 按 10.00% 折现 2 年的现值，低于合同对价：" +
        "差额 210,000.00 为未实现融资收益，在 2 年内按实际利率法确认为利息收入。",
      close.zh("1,000,000.00", "210,000.00"),
    ],
    en: [
      facts.en("deferred", "1,210,000.00", "2", "10.00"),
      method.en("deferred", years),
      notApplied.en("10.00"),
      "The price 1,000,000.00 is 1,210,000.00 discounted at 10.00% for 2 years, below the " +
        "consideration: the difference 210,000.00 is interest income over the 2 years.",
      close.en("1,000,000.00", "210,000.00"),
    ],
  },
  {
    name: "a",
    input: inputsOf("a"),
    lengths: [516, 1135],
    zh: [
      facts.zh("advance", "1,000,000.00", "2", "10.00"),
      method.zh("advance", years),
      notApplied.zh("10.00"),
      "交易价格 1,210,000.00 是合同对价 1,000,000.00 按 10.00% 计息 2 年后的金额，高于合同对价：" +
        "差额 210,000.00 在 2 年内按实际利率法确认为利息费用，计入合同负债。",
      close.zh("1,210,000.00", "210,000.00"),
    ],
    en: [
      facts.en("advance", "1,000,000.00", "2", "10.00"),
      method.en("advance", years),
      notApplied.en("10.00"),
      "The price 1,210,000.00 is 1,000,000.00 grown at 10.00% for 2 years, above the " +
        "consideration: the difference 210,000.00 is interest expense over the 2 years, added " +
        "to the contract liability.",
      close.en("1,210,000.00", "210,000.00"),
    ],
  },
  {
    name: "b",
    input: inputsOf("b"),
    lengths: [370, 893],
    zh: [
      facts.zh("deferred", "1,210,000.00", "1", "10.00"),
      "间隔 1 年，不超过一年：采用简化处理，不考虑重大融资成分，" +
        "交易价格即合同对价，不列逐年明细。",
      equal.zh("1,210,000.00"),
      close.zh("1,210,000.00", "0.00"),
    ],
    en: [
      facts.en("deferred", "1,210,000.00", "1", "10.00"),
      "An interval of 1 year is a year or less: the financing component is ignored and the " +
        "price is the consideration.",
      equal.en("1,210,000.00"),
      close.en("1,210,000.00", "0.00"),
    ],
  },
  {
    name: "c",
    input: inputsOf("c"),
    lengths: [438, 1016],
    zh: [
      facts.zh("deferred", "1,210,000.00", "2", "0.00"),
      method.zh("deferred", flat),
      notApplied.zh("0.00"),
      equal.zh("1,210,000.00"),
      close.zh("1,210,000.00", "0.00"),
    ],
    en: [
      facts.en("deferred", "1,210,000.00", "2", "0.00"),
      method.en("deferred", flat),
      notApplied.en("0.00"),
      equal.en("1,210,000.00"),
      close.en("1,210,000.00", "0.00"),
    ],
  },
];

describe("demoSignificantFinancing", () => {
  it.each(printed)("$name: word for word as the recompute prints it", (example) => {
    const [zhLength, enLength] = example.lengths;
    const zh = answer("zh", example.input);
    expect(zh).toBe(`${opening.zh}${example.zh.join("")}${principles.zh}`);
    expect(zh).toHaveLength(zhLength ?? 0);
    const en = answer("en", example.input);
    expect(en).toBe(`${[opening.en, ...example.en].join(" ")}${principles.en}`);
    expect(en).toHaveLength(enLength ?? 0);
  });

  it("adds the teaching paragraph only when teaching", () => {
    expect(answer("zh", fa48Sample, false)).toBe(`${opening.zh}${printed[0]?.zh.join("")}`);
    expect(answer("en", fa48Sample, false)).toBe([opening.en, ...(printed[0]?.en ?? [])].join(" "));
  });

  it("the inputs are quoted normalised: 01210000 as 1,210,000.00, 02 years as 2", () => {
    const spelt = withFa48({ consideration: " 01210000 ", years: "02", discountRate: "10.0" });
    const quoted = facts.zh("deferred", "1,210,000.00", "2", "10.00");
    expect(answer("zh", sfcInput(spelt))).toContain(quoted);
  });

  it("w quotes the widest values grouped, never signed", () => {
    const text = answer("zh", inputsOf("w"));
    expect(text).toContain(facts.zh("advance", "9,999,999.99", "10", "30.00"));
    expect(text).toContain(
      "第 1 年利息费用 3,000,000.00，期末合同负债 12,999,999.99；" +
        "第 10 年利息费用 31,813,498.09，期末合同负债 137,858,491.71。",
    );
    for (const text of everyAnswer(inputsOf("w"))) expect(text).not.toMatch(/-\d|\u2212/u);
  });

  it("r3's price shows 0.00 but is judged exactly: still below", () => {
    expect(answer("zh", inputsOf("r3"))).toContain(
      "交易价格 0.00 是合同对价 0.01 按 30.00% 折现 10 年的现值，低于合同对价：" +
        "差额 0.01 为未实现融资收益",
    );
  });

  it.each(answered)("%s says only its own claims' words, and no NEVER word", (_, input, claims) => {
    const result = significantFinancingResult(input);
    expect([result.claims.expedient, result.claims.price]).toEqual(claims);
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});
