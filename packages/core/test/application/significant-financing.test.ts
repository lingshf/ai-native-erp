// FAMA-98 (D1364): FA-48's calculation. The sample's two tables and every contrast (a, b, b′, c,
// c′, d, d′, e, r1, r2, r3, w, w′) equal the task book key for key, both claims included; the
// sample, a, b, b′, c and c′ witness the six reachable claim combinations; the claims are judged
// on exact values, not shown ones; the rounding witnesses show what the task book says; and the
// sample's sentences are the task book's word for word.
import {
  type SignificantFinancingFigures,
  type SignificantFinancingInput,
  calculateSignificantFinancing as calculate,
  significantFinancingClaimFigures,
  significantFinancingClaimSentences,
  significantFinancingClaimSource,
  significantFinancingClaimText,
  significantFinancingClaimValues,
  significantFinancingCloseText,
  significantFinancingFactsText,
  significantFinancingMethodText,
  significantFinancingTeaching,
} from "@erp/core/contracts/significant-financing";
import { describe, expect, it } from "vitest";
import { significantFinancingContextResult } from "../../src/application/significant-financing.ts";
import {
  type Fa48Change,
  fa48SignificantFinancing,
  withFa48,
} from "../../src/textbook/fa48-significant-financing.ts";
import { fa48Contrasts } from "../../src/textbook/fa48-significant-financing-contrasts.ts";

/** The textbook types the timing as text so n13 and n14 can be typed; these are all valid. */
const typed = (inputs: object) => inputs as SignificantFinancingInput;
const sample = typed(fa48SignificantFinancing.inputs);
const fa48Expected = fa48SignificantFinancing.expected;

const figuresOf = (input: SignificantFinancingInput): SignificantFinancingFigures => {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(JSON.stringify(result));
  return result;
};
const claimsOf = (change: Fa48Change) => figuresOf(typed(withFa48(change))).claims;
/** A contrast's inputs by its task book name; "sample" is the sample. */
const inputsOf = (name: string) => typed(fa48Contrasts[name]?.inputs ?? sample);
const of = (name: string) => figuresOf(inputsOf(name));
const cents = (value: string) => BigInt(value.replace(".", ""));
const interests = (name: string) => of(name).schedule.map(({ interest }) => interest);
const interestTotal = ({ schedule }: SignificantFinancingFigures) =>
  schedule.reduce((sum, { interest }) => sum + cents(interest), 0n);
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const groupedFigure = (value: string) => value.replace(/\d+/u, grouped);
const figuresFor = (input: SignificantFinancingInput, format?: (value: string) => string) => {
  const source = significantFinancingClaimSource(figuresOf(input));
  return significantFinancingClaimFigures(source, input, format);
};

describe("FA-48 sample", () => {
  it("both tables and both claims, every key in order", () => {
    expect(JSON.stringify(calculate(sample))).toBe(
      JSON.stringify({
        status: "calculated",
        consideration: "1210000.00",
        transactionPrice: "1000000.00",
        financingComponent: "210000.00",
        schedule: [
          { opening: "1000000.00", interest: "100000.00", closing: "1100000.00" },
          { opening: "1100000.00", interest: "110000.00", closing: "1210000.00" },
        ],
        claims: { expedient: "notApplied", price: "below" },
      }),
    );
    expect(calculate(sample)).toEqual(fa48Expected);
  });

  it("the task book's contrasts, none missing", () => {
    expect(Object.keys(fa48Contrasts)).toEqual("a b b′ c c′ d d′ e r1 r2 r3 w w′".split(" "));
  });

  it.each(Object.entries(fa48Contrasts))("%s equals the task book", (_, contrast) => {
    expect(calculate(typed(contrast.inputs))).toEqual(contrast.expected);
  });

  it("the rounding witnesses and the widest figure, as the recompute script shows them", () => {
    expect(of("d")).toMatchObject({
      transactionPrice: "839619.28",
      financingComponent: "160380.72",
    });
    expect(of("d").schedule[0]?.interest).toBe("50377.16");
    expect(interests("e").slice(5, 7)).toEqual(["62092.14", "68301.34"]);
    expect(of("r1").schedule[0]?.interest).toBe("95663.26");
    expect(of("r2")).toMatchObject({ transactionPrice: "78.13", financingComponent: "3.80" });
    expect(interestTotal(of("r2"))).toBe(379n);
    expect(cents(of("r2").transactionPrice) + cents(of("r2").financingComponent)).toBe(8193n);
    expect(of("r3")).toMatchObject({ transactionPrice: "0.00", financingComponent: "0.01" });
    expect(interests("r3").indexOf("0.01")).toBe(7);
    expect(grouped(of("w").transactionPrice)).toBe("137,858,491.71");
  });

  it("the shown interest adds up to the component except in r2", () => {
    for (const name of ["sample", ...Object.keys(fa48Contrasts)]) {
      const figures = of(name);
      const gap = interestTotal(figures) - cents(figures.financingComponent);
      expect(gap, name).toBe(name === "r2" ? -1n : 0n);
    }
  });

  it("the model's result: table 1, the first and last years and the claims, in order", () => {
    const context = significantFinancingContextResult(figuresOf(sample));
    expect(JSON.stringify(context)).toBe(
      JSON.stringify({
        transactionPrice: "1000000.00",
        financingComponent: "210000.00",
        firstYearInterest: "100000.00",
        firstYearClosing: "1100000.00",
        lastYearInterest: "110000.00",
        lastYearClosing: "1210000.00",
        claims: { expedient: "notApplied", price: "below" },
      }),
    );
    expect(significantFinancingContextResult(of("b"))).toMatchObject({
      firstYearInterest: null,
      firstYearClosing: null,
      lastYearInterest: null,
      lastYearClosing: null,
    });
  });
});

describe("FA-48 claims", () => {
  it("the sample, a, b, b′, c and c′ witness the six reachable combinations, each once", () => {
    const names = ["sample", "a", "b", "b′", "c", "c′"];
    const seen = names.map((name) => {
      const { claims } = of(name);
      return `${inputsOf(name).timing}/${claims.expedient}/${claims.price}`;
    });
    const { expedient, price } = significantFinancingClaimValues;
    /** `applied` only with `equal`; deferred never `above`, advance never `below`. */
    const reachable = (timing: string, e: string, p: string) =>
      e === "applied" ? p === "equal" : p !== (timing === "deferred" ? "above" : "below");
    const all = ["deferred", "advance"].flatMap((timing) =>
      expedient.flatMap((e) =>
        price.filter((p) => reachable(timing, e, p)).map((p) => `${timing}/${e}/${p}`),
      ),
    );
    expect(all).toHaveLength(6);
    expect([...seen].sort()).toEqual([...all].sort());
  });

  it("each boundary: n against one year, r = 0 against the price", () => {
    expect(claimsOf({ years: "1" })).toEqual({ expedient: "applied", price: "equal" });
    expect(claimsOf({ years: "2" })).toEqual({ expedient: "notApplied", price: "below" });
    expect(claimsOf({ timing: "advance", years: "1" })).toMatchObject({ price: "equal" });
    expect(claimsOf({ discountRate: "0" })).toEqual({ expedient: "notApplied", price: "equal" });
    expect(claimsOf({ discountRate: "0.01" })).toMatchObject({ price: "below" });
    expect(claimsOf({ timing: "advance", discountRate: "0.01" }).price).toBe("above");
  });

  it("under the expedient the rate is unread: no schedule, P = K, F = 0", () => {
    const unread = typed(withFa48({ years: "1", discountRate: "30" }));
    const { transactionPrice, financingComponent, schedule } = figuresOf(unread);
    expect([transactionPrice, financingComponent, schedule]).toEqual(["1210000.00", "0.00", []]);
  });

  it("the gate reads exact values: a price shown equal to K is still below or above", () => {
    const tiny = { consideration: "0.01", discountRate: "0.01" } as const;
    const shownEqual = { transactionPrice: "0.01", financingComponent: "0.00" };
    expect(figuresOf(typed(withFa48(tiny)))).toMatchObject({
      ...shownEqual,
      claims: { price: "below" },
    });
    expect(figuresOf(typed(withFa48({ ...tiny, timing: "advance" })))).toMatchObject({
      ...shownEqual,
      claims: { price: "above" },
    });
    expect(of("r3").claims).toEqual({ expedient: "notApplied", price: "below" });
  });
});

describe("FA-48 sentences", () => {
  const sentences = (language: "zh" | "en") => {
    const figures = figuresFor(sample, groupedFigure);
    return [
      significantFinancingFactsText(language, figures),
      significantFinancingMethodText(language, figures),
      ...significantFinancingClaimText(language, of("sample").claims, figures),
      significantFinancingCloseText(language, figures),
      ...significantFinancingTeaching(language),
    ];
  };

  it("Chinese: facts, method, both claims, close and teaching, word for word", () => {
    expect(sentences("zh").join("")).toBe(
      "延期收款（先转让商品，后一次收款）：合同对价 1,210,000.00，间隔 2 年，年折现率 10.00%。" +
        "第 1 年利息收入 100,000.00，期末摊余成本 1,100,000.00；" +
        "第 2 年利息收入 110,000.00，期末摊余成本 1,210,000.00。" +
        "间隔 2 年，超过一年：按年折现率 10.00% 计算重大融资成分，逐年按实际利率法确认利息。" +
        "交易价格 1,000,000.00 是合同对价 1,210,000.00 按 10.00% 折现 2 年的现值，低于合同对价：" +
        "差额 210,000.00 为未实现融资收益，在 2 年内按实际利率法确认为利息收入。" +
        "收入按交易价格 1,000,000.00 确认；融资成分 210,000.00。" +
        "合同中存在重大融资成分的，按假定客户在取得商品控制权时即以现金支付的应付金额" +
        "（现销价格）确定交易价格。交易价格与合同对价之间的差额，在合同期间内采用实际利率法摊销，" +
        "确认为利息收入或利息费用。合同开始日预计客户付款与商品转让的间隔不超过一年的，" +
        "可以不考虑合同中存在的重大融资成分。",
    );
  });

  it("English: facts, method, both claims, close and teaching, word for word", () => {
    expect(sentences("en").join(" ")).toBe(
      "Deferred payment (goods first, paid later): consideration 1,210,000.00, interval (years) " +
        "2, rate 10.00% a year. Year 1: interest income 100,000.00, amortised cost 1,100,000.00; " +
        "year 2: interest income 110,000.00, amortised cost 1,210,000.00. An interval of 2 years " +
        "is over a year: the financing component is measured at 10.00% by the effective interest " +
        "method. The price 1,000,000.00 is 1,210,000.00 discounted at 10.00% for 2 years, below " +
        "the consideration: the difference 210,000.00 is interest income over the 2 years. " +
        "Revenue is recognised at the price 1,000,000.00; the financing component is 210,000.00. " +
        "With a significant financing component, the price is the cash selling price when " +
        "control of the goods passes. The difference between the price and the consideration is " +
        "spread over the contract by the effective interest method as interest income or " +
        "expense. If payment and transfer are expected to be a year or less apart, the financing " +
        "component may be ignored.",
    );
  });

  it("the other claim sentences (a, b, c); the method only without the expedient", () => {
    const quoted = (name: string) => {
      const inputs = inputsOf(name);
      return significantFinancingClaimSentences("en", of(name).claims, figuresFor(inputs));
    };
    const overAYear = (rate: string) =>
      `An interval of 2 years is over a year: the financing component is measured at ${rate}% ` +
      "by the effective interest method.";
    const equal =
      "The price 1210000.00 equals the consideration 1210000.00: no financing component is " +
      "recognised.";
    expect(quoted("a").slice(0, 3)).toEqual([
      "Year 1: interest expense 100000.00, contract liability 1100000.00; year 2: interest " +
        "expense 110000.00, contract liability 1210000.00.",
      overAYear("10.00"),
      "The price 1210000.00 is 1000000.00 grown at 10.00% for 2 years, above the consideration: " +
        "the difference 210000.00 is interest expense over the 2 years, added to the contract " +
        "liability.",
    ]);
    expect(quoted("b")).toEqual([
      "An interval of 1 year is a year or less: the financing component is ignored and the " +
        "price is the consideration.",
      equal,
      "Revenue is recognised at the price 1210000.00; the financing component is 0.00.",
    ]);
    expect(quoted("c").slice(1, 3)).toEqual([overAYear("0.00"), equal]);
    expect(`${quoted("w").join(" ")} ${quoted("w′").join(" ")}`).not.toContain("-");
  });
});
