// FAMA-96 (D1361): FA-47's calculation. The sample's two tables (18 values) and every contrast
// (the sample, a–h, a′, b′, z, x1′, r1, r2, w) equal the task book key for key, both claims
// included; the sample and a–h witness the eight claim combinations; the claims are judged on
// exact values, not shown ones; x1, x1″ and x1‴ break the one whole-set rule and m = T does not;
// and the sample's sentences are the task book's word for word.
import {
  type ContractCostsFigures,
  type ContractCostsInput,
  calculateContractCosts as calculate,
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsClaimValues,
  contractCostsFactsText,
  contractCostsMethodText,
  contractCostsTeaching,
  contractCostsTotalText,
} from "@erp/core/contracts/contract-costs";
import { describe, expect, it } from "vitest";
import { contractCostsContextResult } from "../../src/application/contract-costs.ts";
import {
  fa47ContractCosts,
  fa47RuleBreaks,
  withFa47,
} from "../../src/textbook/fa47-contract-costs.ts";
import { fa47Contrasts } from "../../src/textbook/fa47-contract-costs-contrasts.ts";

const { inputs: sample, expected: fa47Expected } = fa47ContractCosts;

const figuresOf = (input: ContractCostsInput): ContractCostsFigures => {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(JSON.stringify(result));
  return result;
};
const claimsOf = (change: Partial<ContractCostsInput>) => figuresOf(withFa47(change)).claims;
/** A contrast's inputs by its task book name; "sample" is the sample. */
const inputsOf = (name: string) => fa47Contrasts[name]?.inputs ?? sample;
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const groupedFigure = (value: string) => {
  const [whole = "", fraction] = value.split(".");
  return fraction === undefined ? grouped(whole) : `${grouped(whole)}.${fraction}`;
};
/** A carrying total of 1/120 of a cent, shown 0.00, against R − E of 0.01 or 0.00. */
const tinyCarrying = (costsToCome: string) =>
  withFa47({
    incrementalCost: "0",
    qualifyingFulfilmentCost: "0.01",
    amortisationMonths: "120",
    elapsedMonths: "119",
    remainingConsideration: "0.01",
    costsToCome,
  });

describe("FA-47 sample", () => {
  it("the two tables' 18 values and both claims, every key in order", () => {
    expect(JSON.stringify(calculate(sample))).toBe(
      JSON.stringify({
        status: "calculated",
        costsIncurredToObtain: "145000.00",
        costsIncurredToFulfil: "410000.00",
        expensedToObtain: "25000.00",
        expensedToFulfil: "50000.00",
        assetToObtain: "120000.00",
        assetToFulfil: "360000.00",
        monthlyToObtain: "2000.00",
        monthlyToFulfil: "6000.00",
        amortisedToObtain: "24000.00",
        amortisedToFulfil: "72000.00",
        carryingToObtain: "96000.00",
        carryingToFulfil: "288000.00",
        carryingTotal: "384000.00",
        considerationLeft: "1000000.00",
        costsToComeShown: "700000.00",
        difference: "300000.00",
        impairmentLoss: "84000.00",
        carryingAfter: "300000.00",
        claims: { expedient: "capitalised", impairment: "partial" },
      }),
    );
    expect(calculate(sample)).toEqual(fa47Expected);
  });

  it("the task book's contrasts, none missing", () => {
    expect(Object.keys(fa47Contrasts)).toEqual("a a′ b b′ c d e f g h z x1′ r1 r2 w".split(" "));
  });

  it.each(Object.entries(fa47Contrasts))("%s equals the task book", (_, contrast) => {
    expect(calculate(contrast.inputs)).toEqual(contrast.expected);
  });

  it("the rounding witnesses and the widest figures, as the recompute script shows them", () => {
    const of = (name: string) => figuresOf(inputsOf(name));
    expect(of("d")).toMatchObject({ monthlyToObtain: "9230.77", carryingTotal: "36923.08" });
    expect(of("r1")).toMatchObject({ carryingToObtain: "0.01", carryingTotal: "0.01" });
    expect(of("r2")).toMatchObject({ carryingTotal: "0.03", impairmentLoss: "0.01" });
    expect(of("r2").carryingAfter).toBe("0.02");
    expect(of("w")).toMatchObject({ costsIncurredToObtain: "19999999.98" });
    expect(of("w")).toMatchObject({ difference: "-9999999.99", carryingAfter: "0.00" });
  });

  it("the model's result: exactly the 18 figures and the claims, in the whitelist's order", () => {
    const context = contractCostsContextResult(figuresOf(sample));
    const { status: _, ...expected } = fa47Expected;
    expect(Object.keys(context)).toEqual(Object.keys(expected));
    expect(context).toEqual(expected);
  });
});

describe("FA-47 claims", () => {
  it("the sample, a–c and e–h witness all eight combinations, each once (d repeats a)", () => {
    const names = ["sample", "a", "b", "c", "e", "f", "g", "h"];
    const seen = names.map((name) => {
      const { claims } = figuresOf(inputsOf(name));
      return `${claims.expedient}/${claims.impairment}`;
    });
    expect(figuresOf(inputsOf("d")).claims).toEqual(figuresOf(inputsOf("a")).claims);
    const { expedient, impairment } = contractCostsClaimValues;
    const all = expedient.flatMap((e) => impairment.map((i) => `${e}/${i}`));
    expect([...seen].sort()).toEqual([...all].sort());
  });

  it("each boundary: T against 12 months, the impairment against the difference", () => {
    expect(claimsOf({ amortisationMonths: "12" })).toMatchObject({ expedient: "applied" });
    expect(claimsOf({ amortisationMonths: "13" })).toMatchObject({ expedient: "capitalised" });
    expect(claimsOf({ costsToCome: "616000" })).toMatchObject({ impairment: "none" });
    expect(claimsOf({ costsToCome: "616000.01" })).toMatchObject({ impairment: "partial" });
    expect(claimsOf({ costsToCome: "999999.99" })).toMatchObject({ impairment: "partial" });
    expect(claimsOf({ costsToCome: "1000000" })).toMatchObject({ impairment: "full" });
    expect(claimsOf({ elapsedMonths: "59" })).toMatchObject({ impairment: "none" });
    expect(claimsOf({ elapsedMonths: "60" })).toMatchObject({ impairment: "nothingToTest" });
  });

  it("the gate reads exact values: a total shown 0.00 is still tested", () => {
    const shownZero = { carryingTotal: "0.00", impairmentLoss: "0.00" };
    expect(figuresOf(tinyCarrying("0"))).toMatchObject({
      ...shownZero,
      claims: { impairment: "none" },
    });
    expect(figuresOf(tinyCarrying("0.01"))).toMatchObject({
      ...shownZero,
      carryingAfter: "0.00",
      claims: { impairment: "full" },
    });
  });

  it("an impairment shown 0.00 is still partial (r1 with R 0.01)", () => {
    const result = figuresOf({ ...inputsOf("r1"), remainingConsideration: "0.01" });
    expect(result).toMatchObject({
      carryingTotal: "0.01",
      difference: "0.01",
      impairmentLoss: "0.00",
      carryingAfter: "0.01",
      claims: { expedient: "capitalised", impairment: "partial" },
    });
  });
});

describe("FA-47 whole-set rule", () => {
  it.each(fa47RuleBreaks.map(({ inputs }) => [JSON.stringify(inputs), inputs] as const))(
    "%s: elapsed_exceeds_period",
    (_, inputs) => {
      expect(calculate(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "elapsed_exceeds_period" }],
      });
    },
  );

  it("x1 is m 61 against T 60; m = T is allowed (x1′), also at 1 and 120 months", () => {
    expect(calculate(withFa47({ elapsedMonths: "61" })).status).toBe("invalid");
    const edges = [["60", "60"], ["1", "1"], ["120", "120"]] as const;
    for (const [amortisationMonths, elapsedMonths] of edges)
      expect(calculate(withFa47({ amortisationMonths, elapsedMonths })).status).toBe("calculated");
  });
});

describe("FA-47 sentences", () => {
  const sentences = (language: "zh" | "en") => {
    const result = figuresOf(sample);
    const figures = contractCostsClaimFigures(result, sample, groupedFigure);
    return [
      contractCostsFactsText(language, figures),
      contractCostsMethodText(language, figures),
      ...contractCostsClaimText(language, result.claims, figures),
      contractCostsTotalText(language, figures),
      ...contractCostsTeaching(language),
    ];
  };

  it("Chinese: facts, method, both claims, total and teaching, word for word", () => {
    expect(sentences("zh").join("")).toBe(
      "增量取得成本 120,000.00，其他取得支出 25,000.00；满足条件的履约成本 360,000.00，" +
        "其他履约支出 50,000.00；摊销期 60 个月，已摊销 12 个月；剩余对价 1,000,000.00，" +
        "估计将要发生的成本 700,000.00。计入当期损益 25,000.00 与 50,000.00；" +
        "确认为合同取得成本 120,000.00、合同履约成本 360,000.00，" +
        "累计摊销 24,000.00 与 72,000.00。摊销期 60 个月，超过一年：" +
        "增量取得成本 120,000.00 确认为合同取得成本，每月摊销 2,000.00。" +
        "减值前账面价值 384,000.00 高于剩余对价 1,000,000.00 " +
        "减估计将要发生的成本 700,000.00 后的差额 300,000.00：" +
        "计提减值 84,000.00，减值后账面价值为 300,000.00。减值后合同成本账面价值合计 300,000.00。" +
        "为取得合同发生的增量成本预期能够收回的，确认为合同取得成本；摊销期不超过一年的，" +
        "可以在发生时计入当期损益。为履行合同发生的成本，与合同直接相关、" +
        "增加了未来用于履约的资源且预期能够收回的，确认为合同履约成本。" +
        "两项资产按与相关收入确认相同的基础摊销；账面价值高于剩余对价减估计将要发生的成本的，" +
        "超出部分计提减值。",
    );
  });

  it("English: facts, method, both claims, total and teaching, word for word", () => {
    expect(sentences("en").join(" ")).toBe(
      "To obtain: incremental 120,000.00, other 25,000.00; to fulfil: qualifying 360,000.00, " +
        "other 50,000.00; 60 months, 12 elapsed; consideration left 1,000,000.00, costs to come " +
        "700,000.00. Expensed 25,000.00 and 50,000.00; assets 120,000.00 and 360,000.00, " +
        "amortised so far 24,000.00 and 72,000.00. 60 months is over a year: the incremental " +
        "cost 120,000.00 is an asset, amortised 2,000.00 a month. The carrying amount 384,000.00 " +
        "exceeds 1,000,000.00 less 700,000.00, which is 300,000.00: an impairment of 84,000.00 " +
        "leaves 300,000.00. After impairment the assets total 300,000.00. " +
        "Incremental costs of obtaining a contract are an asset if expected to be recovered; " +
        "with a period of a year or less they may be expensed. " +
        "Costs to fulfil a contract are an asset if directly related, " +
        "adding resources for future performance and expected to be recovered. " +
        "Both are amortised in line with the related revenue; " +
        "any carrying amount above the consideration left less costs to come is impaired.",
    );
  });

  it("the other claim sentences (c, b′, e); a negative difference is never quoted", () => {
    const quoted = (name: string) => {
      const inputs = inputsOf(name);
      const result = figuresOf(inputs);
      const figures = contractCostsClaimFigures(result, inputs);
      return contractCostsClaimText("en", result.claims, figures).join(" ");
    };
    expect(quoted("c")).toBe(
      "12 months is a year or less: the incremental cost 120000.00 is expensed as incurred. " +
        "The carrying amount 180000.00 does not exceed 1000000.00 less 700000.00, " +
        "which is 300000.00: no impairment.",
    );
    expect(quoted("b′")).toBe(
      "60 months is over a year: the incremental cost 120000.00 is an asset, amortised 2000.00 " +
        "a month. Consideration left 1000000.00 does not exceed costs to come 1200000.00: " +
        "all of 384000.00 is impaired.",
    );
    expect(quoted("e")).toContain(
      "The carrying amount is 0.00; there is nothing to test for impairment.",
    );
    expect(`${quoted("b′")} ${quoted("w")}`).not.toContain("-");
  });
});
