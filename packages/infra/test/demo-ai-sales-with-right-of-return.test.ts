import { fa46Contrasts, fa46SalesWithRightOfReturn, withFa46 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import {
  NEVER,
  salesWithRightOfReturnResult,
} from "./support/demo-answer-cases-sales-with-right-of-return.ts";
import { claimExpectations } from "./support/sales-with-right-of-return-claim-patterns.ts";
import {
  answer,
  answered,
  everyAnswer,
  opening,
  principles,
} from "./support/sales-with-right-of-return-demo.ts";

// FAMA-94 (D1352): the demo answer quotes the context's own figures in the task book's order (the
// facts, the method, the two claims, the total), in both languages, word for word as
// recompute-fama94.out.txt prints the sample, b, d and h — Chinese joined with "", English with
// " ", the teaching paragraph after "\n\n"; each claim value's sentence appears only in its own
// cases, with and without teaching, and the NEVER list nowhere in the whole answer (S63 rule 31,
// S84 action 3). The nine combinations and the D990 bounds:
// demo-ai-sales-with-right-of-return-bounds.test.ts.

const fa46Sample = fa46SalesWithRightOfReturn.inputs;
/** A contrast's inputs by its task book name. */
function inputsOf(name: string) {
  const contrast = fa46Contrasts[name];
  if (!contrast) throw new Error(`FA-46 has no contrast ${name}`);
  return contrast.inputs;
}

/** The facts, method and total sentences; the printed cases differ only in r1, k and the totals. */
const facts = {
  zh: (r1: string, k: string) =>
    `销售 5,000 件，单位售价 500.00，单位成本 400.00；销售时预计退货率 20.00%，资产负债表日重估退货率 ${r1}%；退货期满实际退货 ${k} 件。销售时确认应付退货款 500,000.00、应收退货成本 400,000.00，确认收入 2,000,000.00、成本 1,600,000.00。`,
  en: (r1: string, k: string) =>
    `5,000 units sold at 500.00, unit cost 400.00; return rate 20.00% at sale, ${r1}% at the balance sheet date; ${k} units returned. At sale: refund liability 500,000.00, return asset 400,000.00, revenue 2,000,000.00, cost 1,600,000.00.`,
};
const total = {
  zh: (revenue: string, cost: string) => `退货期满累计确认收入 ${revenue}、成本 ${cost}。`,
  en: (revenue: string, cost: string) => `In total, revenue is ${revenue} and cost ${cost}.`,
};
const DOWN = {
  zh: "资产负债表日退货率由 20.00% 下调为 15.00%：应付退货款减少 125,000.00，增加收入；应收退货成本减少 100,000.00，增加成本。",
  en: "The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125,000.00 and 100,000.00, added to revenue and cost.",
};

/** recompute-fama94.out.txt `== … 回答`: each sentence after the opening, and the lengths. */
const printed = [
  {
    name: "sample",
    input: fa46Sample,
    lengths: [547, 1096],
    zh: [
      facts.zh("15.00", "600"),
      DOWN.zh,
      "实际退货 600 件，少于按 15.00% 预计的数量：退还价款 300,000.00，应付退货款余下的 75,000.00 确认为收入；收回商品成本 240,000.00，应收退货成本余下的 60,000.00 结转为成本。",
      total.zh("2,200,000.00", "1,760,000.00"),
    ],
    en: [
      facts.en("15.00", "600"),
      DOWN.en,
      "Fewer than expected at 15.00% came back: after refunds of 300,000.00, the remaining liability 75,000.00 becomes revenue; after goods back at cost 240,000.00, the remaining asset 60,000.00 becomes cost.",
      total.en("2,200,000.00", "1,760,000.00"),
    ],
  },
  {
    name: "b",
    input: inputsOf("b"),
    lengths: [571, 1109],
    zh: [
      facts.zh("15.00", "900"),
      DOWN.zh,
      "实际退货 900 件，多于按 15.00% 预计的数量：退还价款 450,000.00 超过应付退货款 375,000.00，差额 75,000.00 冲减收入；收回商品成本 360,000.00 超过应收退货成本 300,000.00，差额 60,000.00 冲减成本。",
      total.zh("2,050,000.00", "1,640,000.00"),
    ],
    en: [
      facts.en("15.00", "900"),
      DOWN.en,
      "More than expected at 15.00% came back: refunds of 450,000.00 exceed the liability 375,000.00 by 75,000.00, taken off revenue; goods back at cost 360,000.00 exceed the asset 300,000.00 by 60,000.00, taken off cost.",
      total.en("2,050,000.00", "1,640,000.00"),
    ],
  },
  {
    name: "d",
    input: inputsOf("d"),
    lengths: [513, 1008],
    zh: [
      facts.zh("20.00", "1,000"),
      "资产负债表日退货率仍为 20.00%：应付退货款 500,000.00 与应收退货成本 400,000.00 不作调整。",
      "实际退货 1,000 件，与按 20.00% 预计的数量相同：应付退货款 500,000.00 正好用于退还价款，应收退货成本 400,000.00 正好转为收回的商品，收入与成本不再调整。",
      total.zh("2,000,000.00", "1,600,000.00"),
    ],
    en: [
      facts.en("20.00", "1,000"),
      "The rate stays at 20.00%: the refund liability 500,000.00 and return asset 400,000.00 are unchanged.",
      "As many as expected at 20.00% came back: the liability 500,000.00 covers the refunds and the asset 400,000.00 becomes the goods taken back; no further change.",
      total.en("2,000,000.00", "1,600,000.00"),
    ],
  },
  {
    name: "h",
    input: inputsOf("h"),
    lengths: [575, 1110],
    zh: [
      facts.zh("25.00", "1,400"),
      "资产负债表日退货率由 20.00% 上调为 25.00%：应付退货款增加 125,000.00，冲减收入；应收退货成本增加 100,000.00，冲减成本。",
      "实际退货 1,400 件，多于按 25.00% 预计的数量：退还价款 700,000.00 超过应付退货款 625,000.00，差额 75,000.00 冲减收入；收回商品成本 560,000.00 超过应收退货成本 500,000.00，差额 60,000.00 冲减成本。",
      total.zh("1,800,000.00", "1,440,000.00"),
    ],
    en: [
      facts.en("25.00", "1,400"),
      "The rate is revised up from 20.00% to 25.00%: the refund liability and return asset grow by 125,000.00 and 100,000.00, taken off revenue and cost.",
      "More than expected at 25.00% came back: refunds of 700,000.00 exceed the liability 625,000.00 by 75,000.00, taken off revenue; goods back at cost 560,000.00 exceed the asset 500,000.00 by 60,000.00, taken off cost.",
      total.en("1,800,000.00", "1,440,000.00"),
    ],
  },
];

describe("demoSalesWithRightOfReturn", () => {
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
    expect(answer("zh", fa46Sample, false)).toBe(`${opening.zh}${printed[0]?.zh.join("")}`);
    expect(answer("en", fa46Sample, false)).toBe([opening.en, ...(printed[0]?.en ?? [])].join(" "));
  });

  it("the inputs are quoted normalised: 05000 units as 5,000, 0500.5 as 500.50", () => {
    const text = answer("zh", withFa46({ quantitySold: " 05000 ", unitPrice: " 0500.5 " }));
    expect(text).toContain("销售 5,000 件，单位售价 500.50，单位成本 400.00；");
  });

  it("w quotes the widest values grouped, never signed", () => {
    const text = answer("zh", inputsOf("w"));
    expect(text).toContain(
      "销售 99,999 件，单位售价 9,999.99，单位成本 9,999.99；销售时预计退货率 100.00%，资产负债表日重估退货率 0.00%；退货期满实际退货 99,999 件。",
    );
    expect(text).toContain("应付退货款减少 999,989,000.01，增加收入；");
    for (const text of everyAnswer(inputsOf("w"))) expect(text).not.toMatch(/-\d|\u2212/u);
  });

  it.each(answered)("%s says only its own claims' words, and no NEVER word", (_, input, claims) => {
    const result = salesWithRightOfReturnResult(input);
    expect([result.claims.reestimate, result.claims.settlement]).toEqual(claims);
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});
