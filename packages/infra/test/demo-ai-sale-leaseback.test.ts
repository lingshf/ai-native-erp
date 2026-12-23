import {
  type AiInterpretContext,
  type SaleLeasebackInput,
  saleLeasebackClaimValues,
} from "@erp/core/application";
import { describe, expect, it } from "vitest";
import { demoInterpretAnswer } from "../src/demo-ai-interpret.ts";
import {
  NEVER,
  opening,
  principles,
  saleLeasebackContext,
  saleLeasebackResult,
} from "./support/demo-answer-cases-sale-leaseback.ts";
import { claimExpectations } from "./support/sale-leaseback-claim-patterns.ts";
import {
  fa43Cases,
  fa43Sample,
  fa43SampleClaims,
  withFa43,
} from "./support/sale-leaseback-cases.ts";

// FAMA-88 (D1336) AC 4 and 6: the demo answer for a sale quotes the context's own figures in the
// task book's order, in both languages, word for word as recompute-fama88.out.txt prints the
// sample and c; each claim value's sentence appears only in its own cases, with and without the
// teaching paragraph (S63 rule 31), and the nine sale combinations each have a fixed witness.
// Without a sale (i, r3s) and the D990 bounds: demo-ai-sale-leaseback-not-sale.test.ts.
type Language = "zh" | "en";
const answer = (language: Language, input: SaleLeasebackInput, teaching = true) =>
  demoInterpretAnswer({
    ...saleLeasebackContext(input, language),
    teaching,
  } satisfies AiInterpretContext);
const everyAnswer = (input: SaleLeasebackInput) =>
  (["zh", "en"] as const).flatMap((language) =>
    [true, false].map((teaching) => answer(language, input, teaching)),
  );

/** The sample and every fixed sale contrast: a–h, j, k, r1′, r2′, r3″ and w. */
const sales = [
  ["sample", fa43Sample, fa43SampleClaims],
  ...Object.entries(fa43Cases)
    .filter(([, { input }]) => input.transfer === "sale")
    .map(([name, { input, claims }]) => [name, input, claims]),
] as [string, SaleLeasebackInput, readonly [string, string]][];

/** The facts sentence for a sale; the sample and c differ only in the price. */
const facts = {
  zh: (p: string) =>
    `转让属于销售；资产账面价值 3,000,000.00、公允价值 5,000,000.00，转让价格 ${p}；租回 10 年，每年年末支付租金 480,000.00，折现率 5.00%。`,
  en: (p: string) =>
    `The transfer is a sale; carrying amount 3,000,000.00, fair value 5,000,000.00, price ${p}; 10-year leaseback, 480,000.00 a year in arrears at 5.00%.`,
};
const outcome = {
  zh: (rou: string, ll: string, g: string) =>
    `年金现值系数 7.7217，租赁付款额现值 3,706,432.77；使用权资产 ${rou}，租赁负债 ${ll}，确认的资产处置损益 ${g}。`,
  en: (rou: string, ll: string, g: string) =>
    `Annuity factor 7.7217, present value 3,706,432.77; right-of-use asset ${rou}, lease liability ${ll}, gain recognised ${g}.`,
};

/** recompute-fama88.out.txt `== answers`: the sample and c, each sentence after the opening. */
const printed = [
  {
    name: "sample",
    input: fa43Sample,
    lengths: [601, 1105],
    zh: [
      facts.zh("5,400,000.00"),
      outcome.zh("1,983,859.66", "3,306,432.77", "677,426.89"),
      "转让价格 5,400,000.00 高于资产公允价值，高出的 400,000.00 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 3,306,432.77。",
      "租回部分 3,306,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 677,426.89，其余 1,322,573.11 属于保留部分，不确认。",
    ],
    en: [
      facts.en("5,400,000.00"),
      outcome.en("1,983,859.66", "3,306,432.77", "677,426.89"),
      "Price 5,400,000.00 exceeds fair value: the 400,000.00 excess is extra financing, a financial liability; market-terms lease value 3,306,432.77.",
      "Leaseback 3,306,432.77 is over half of fair value, so most rights stay: of the 2,000,000.00 gain, only 677,426.89 is recognised, 1,322,573.11 retained.",
    ],
  },
  {
    name: "c",
    input: fa43Cases.c.input,
    lengths: [594, 1110],
    zh: [
      facts.zh("4,600,000.00"),
      outcome.zh("2,463,859.66", "3,706,432.77", "357,426.89"),
      "转让价格 4,600,000.00 低于资产公允价值，差额 400,000.00 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 4,106,432.77。",
      "租回部分 4,106,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 357,426.89，其余 1,642,573.11 属于保留部分，不确认。",
    ],
    en: [
      facts.en("4,600,000.00"),
      outcome.en("2,463,859.66", "3,706,432.77", "357,426.89"),
      "Price 4,600,000.00 is below fair value: the 400,000.00 gap is prepaid rent, added to the right-of-use asset; market-terms lease value 4,106,432.77.",
      "Leaseback 4,106,432.77 is over half of fair value, so most rights stay: of the 2,000,000.00 gain, only 357,426.89 is recognised, 1,642,573.11 retained.",
    ],
  },
];

describe("demoSaleLeaseback for a sale", () => {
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
    expect(answer("zh", fa43Sample, false)).toBe(`${opening.zh}${printed[0]?.zh.join("")}`);
    expect(answer("en", fa43Sample, false)).toBe([opening.en, ...(printed[0]?.en ?? [])].join(" "));
  });

  it("the inputs are quoted normalised: 05400000 and 5400000.0 as 5,400,000.00, 5 as 5.00", () => {
    const quoted = facts.zh("5,400,000.00");
    expect(answer("zh", withFa43({ price: "05400000" }))).toContain(quoted);
    expect(answer("zh", withFa43({ price: "5400000.0", discountRate: "5" }))).toContain(quoted);
    expect(answer("en", withFa43({ term: "010" }))).toContain(" 10-year leaseback,");
  });

  it("w quotes the widest values grouped, its factor to four places", () => {
    const text = answer("zh", fa43Cases.w.input);
    expect(text).toContain("年金现值系数 0.9999，租赁付款额现值 999,900,009.99；");
    expect(text).toContain("租回 1 年，每年年末支付租金 999,999,999.99，折现率 0.01%。");
    for (const text of everyAnswer(fa43Cases.w.input)) expect(text).not.toMatch(/-\d/u);
  });

  it.each(sales)("%s says only its own claims' words", (_, input, claims) => {
    const result = saleLeasebackResult(input);
    expect([result.claims.pricing, result.claims.gainShare]).toEqual(claims);
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });

  it("the nine sale combinations each have a fixed witness", () => {
    const { pricing, gainShare } = saleLeasebackClaimValues;
    const nine = pricing
      .filter((value) => value !== "notSale")
      .flatMap((p) => gainShare.filter((g) => g !== "notSale").map((g) => `${p}/${g}`));
    const seen = sales.map(([, input]) => {
      const { claims } = saleLeasebackResult(input);
      return `${claims.pricing}/${claims.gainShare}`;
    });
    expect([...new Set(seen)].sort()).toEqual(nine.sort());
  });
});
