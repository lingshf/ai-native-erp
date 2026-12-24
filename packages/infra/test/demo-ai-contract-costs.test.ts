import { fa47ContractCosts, fa47Contrasts, withFa47 } from "@erp/core/textbook";
import { describe, expect, it } from "vitest";
import { claimExpectations } from "./support/contract-costs-claim-patterns.ts";
import {
  answer,
  answered,
  everyAnswer,
  opening,
  principles,
} from "./support/contract-costs-demo.ts";
import { contractCostsResult, NEVER } from "./support/demo-answer-cases-contract-costs.ts";

// FAMA-96 (D1361): the demo answer quotes the context's own figures in the task book's order (the
// facts, the method, the two claims, the total), in both languages, word for word as
// recompute-fama96.out.txt prints the sample, a, c and e — Chinese joined with "", English with
// " ", the teaching paragraph after "\n\n"; each claim value's sentence appears only in its own
// cases, with and without teaching, and the NEVER list nowhere in the whole answer (S63 rule 31,
// S84 action 3). The eight combinations and the D990 bounds: demo-ai-contract-costs-bounds.test.ts.

const fa47Sample = fa47ContractCosts.inputs;
/** A contrast's inputs by its task book name. */
function inputsOf(name: string) {
  const contrast = fa47Contrasts[name];
  if (!contrast) throw new Error(`FA-47 has no contrast ${name}`);
  return contrast.inputs;
}

/** The facts sentence; the printed cases differ only in T, m and E. */
const facts = {
  zh: (t: string, m: string, e: string) =>
    "增量取得成本 120,000.00，其他取得支出 25,000.00；满足条件的履约成本 360,000.00，" +
    `其他履约支出 50,000.00；摊销期 ${t} 个月，已摊销 ${m} 个月；剩余对价 1,000,000.00，` +
    `估计将要发生的成本 ${e}。`,
  en: (t: string, m: string, e: string) =>
    "To obtain: incremental 120,000.00, other 25,000.00; to fulfil: qualifying 360,000.00, " +
    `other 50,000.00; ${t} months, ${m} elapsed; consideration left 1,000,000.00, ` +
    `costs to come ${e}.`,
};
/** The method sentence; the printed cases differ only in the cost to obtain and the amortised. */
const method = {
  zh: (expensed: string, asset: string, toObtain: string, toFulfil: string) =>
    `计入当期损益 ${expensed} 与 50,000.00；确认为合同取得成本 ${asset}、合同履约成本 ` +
    `360,000.00，累计摊销 ${toObtain} 与 ${toFulfil}。`,
  en: (expensed: string, asset: string, toObtain: string, toFulfil: string) =>
    `Expensed ${expensed} and 50,000.00; assets ${asset} and 360,000.00, ` +
    `amortised so far ${toObtain} and ${toFulfil}.`,
};
const total = {
  zh: (after: string) => `减值后合同成本账面价值合计 ${after}。`,
  en: (after: string) => `After impairment the assets total ${after}.`,
};
const CAPITALISED = {
  zh: "摊销期 60 个月，超过一年：增量取得成本 120,000.00 确认为合同取得成本，每月摊销 2,000.00。",
  en:
    "60 months is over a year: the incremental cost 120,000.00 is an asset, " +
    "amortised 2,000.00 a month.",
};
const noImpairment = {
  zh: (carrying: string, e: string, difference: string) =>
    `减值前账面价值 ${carrying} 不高于剩余对价 1,000,000.00 减估计将要发生的成本 ${e} ` +
    `后的差额 ${difference}：不计提减值。`,
  en: (carrying: string, e: string, difference: string) =>
    `The carrying amount ${carrying} does not exceed 1,000,000.00 less ${e}, ` +
    `which is ${difference}: no impairment.`,
};

/** recompute-fama96.out.txt `== … 回答`: each sentence after the opening, and the lengths. */
const printed = [
  {
    name: "sample",
    input: fa47Sample,
    lengths: [624, 1104],
    zh: [
      facts.zh("60", "12", "700,000.00"),
      method.zh("25,000.00", "120,000.00", "24,000.00", "72,000.00"),
      CAPITALISED.zh,
      "减值前账面价值 384,000.00 高于剩余对价 1,000,000.00 减估计将要发生的成本 700,000.00 " +
        "后的差额 300,000.00：计提减值 84,000.00，减值后账面价值为 300,000.00。",
      total.zh("300,000.00"),
    ],
    en: [
      facts.en("60", "12", "700,000.00"),
      method.en("25,000.00", "120,000.00", "24,000.00", "72,000.00"),
      CAPITALISED.en,
      "The carrying amount 384,000.00 exceeds 1,000,000.00 less 700,000.00, which is " +
        "300,000.00: an impairment of 84,000.00 leaves 300,000.00.",
      total.en("300,000.00"),
    ],
  },
  {
    name: "a",
    input: inputsOf("a"),
    lengths: [596, 1081],
    zh: [
      facts.zh("60", "12", "500,000.00"),
      method.zh("25,000.00", "120,000.00", "24,000.00", "72,000.00"),
      CAPITALISED.zh,
      noImpairment.zh("384,000.00", "500,000.00", "500,000.00"),
      total.zh("384,000.00"),
    ],
    en: [
      facts.en("60", "12", "500,000.00"),
      method.en("25,000.00", "120,000.00", "24,000.00", "72,000.00"),
      CAPITALISED.en,
      noImpairment.en("384,000.00", "500,000.00", "500,000.00"),
      total.en("384,000.00"),
    ],
  },
  {
    name: "c",
    input: inputsOf("c"),
    lengths: [588, 1058],
    zh: [
      facts.zh("12", "6", "700,000.00"),
      method.zh("145,000.00", "0.00", "0.00", "180,000.00"),
      "摊销期 12 个月，不超过一年：增量取得成本 120,000.00 采用简化处理，在发生时计入当期损益，" +
        "不确认为资产。",
      noImpairment.zh("180,000.00", "700,000.00", "300,000.00"),
      total.zh("180,000.00"),
    ],
    en: [
      facts.en("12", "6", "700,000.00"),
      method.en("145,000.00", "0.00", "0.00", "180,000.00"),
      "12 months is a year or less: the incremental cost 120,000.00 is expensed as incurred.",
      noImpairment.en("180,000.00", "700,000.00", "300,000.00"),
      total.en("180,000.00"),
    ],
  },
  {
    name: "e",
    input: inputsOf("e"),
    lengths: [530, 1034],
    zh: [
      facts.zh("60", "60", "700,000.00"),
      method.zh("25,000.00", "120,000.00", "120,000.00", "360,000.00"),
      CAPITALISED.zh,
      "减值前账面价值为 0.00，不需要减值测试。",
      total.zh("0.00"),
    ],
    en: [
      facts.en("60", "60", "700,000.00"),
      method.en("25,000.00", "120,000.00", "120,000.00", "360,000.00"),
      CAPITALISED.en,
      "The carrying amount is 0.00; there is nothing to test for impairment.",
      total.en("0.00"),
    ],
  },
];

describe("demoContractCosts", () => {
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
    expect(answer("zh", fa47Sample, false)).toBe(`${opening.zh}${printed[0]?.zh.join("")}`);
    expect(answer("en", fa47Sample, false)).toBe([opening.en, ...(printed[0]?.en ?? [])].join(" "));
  });

  it("the inputs are quoted normalised: 0120000.5 as 120,000.50, 060 months as 60", () => {
    const spelt = withFa47({ incrementalCost: " 0120000.5 ", amortisationMonths: "060" });
    const text = answer("zh", spelt);
    expect(text).toContain("增量取得成本 120,000.50，其他取得支出 25,000.00；");
    expect(text).toContain("摊销期 60 个月，已摊销 12 个月；");
  });

  it("w quotes the widest values grouped, never signed", () => {
    const text = answer("zh", inputsOf("w"));
    expect(text).toContain(
      "增量取得成本 9,999,999.99，其他取得支出 9,999,999.99；满足条件的履约成本 9,999,999.99，" +
        "其他履约支出 9,999,999.99；摊销期 120 个月，已摊销 0 个月；剩余对价 0.00，" +
        "估计将要发生的成本 9,999,999.99。",
    );
    expect(text).toContain(
      "剩余对价 0.00 不超过估计将要发生的成本 9,999,999.99：" +
        "减值前账面价值 19,999,999.98 全部计提减值。",
    );
    for (const text of everyAnswer(inputsOf("w"))) expect(text).not.toMatch(/-\d|\u2212/u);
  });

  it.each(answered)("%s says only its own claims' words, and no NEVER word", (_, input, claims) => {
    const result = contractCostsResult(input);
    expect([result.claims.expedient, result.claims.impairment]).toEqual(claims);
    const { said, unsaid } = claimExpectations(result);
    for (const text of everyAnswer(input)) {
      for (const pattern of said) expect(text).toMatch(pattern);
      for (const pattern of unsaid) expect(text).not.toMatch(pattern);
      expect(text).not.toMatch(NEVER);
    }
  });
});
