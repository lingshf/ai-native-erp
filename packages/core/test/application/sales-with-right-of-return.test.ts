// FAMA-94 (D1352): FA-46's calculation. The sample's two tables (16 distinct values) and every
// contrast (the sample, a–h, z, z2, all, x1′, r1–r3, u, w) equal the task book key for key, both
// claims included; the sample and a–h witness the nine claim combinations; the settlement gate
// compares k with the exact n × r1, not a rounded count; x1, x1″ and x1‴ break the one whole-set
// rule and k = n does not; and the sample's sentences are the task book's word for word.
import {
  calculateSalesWithRightOfReturn as calculate,
  type SalesWithRightOfReturnFigures,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
  salesWithRightOfReturnClaimValues,
  salesWithRightOfReturnFactsText,
  salesWithRightOfReturnMethodText,
  salesWithRightOfReturnTeaching,
  salesWithRightOfReturnTotalText,
} from "@erp/core/contracts/sales-with-right-of-return";
import { describe, expect, it } from "vitest";
import { salesWithRightOfReturnContextResult } from "../../src/application/sales-with-right-of-return.ts";
import {
  fa46RuleBreaks,
  fa46SalesWithRightOfReturn,
  withFa46,
} from "../../src/textbook/fa46-sales-with-right-of-return.ts";
import { fa46Contrasts } from "../../src/textbook/fa46-sales-with-right-of-return-contrasts.ts";

const { inputs: sample, expected: fa46Expected } = fa46SalesWithRightOfReturn;

const figuresOf = (input: SalesWithRightOfReturnInput): SalesWithRightOfReturnFigures => {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(JSON.stringify(result));
  return result;
};
const claimsOf = (change: Partial<SalesWithRightOfReturnInput>) =>
  figuresOf(withFa46(change)).claims;
const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");
const groupedFigure = (value: string) => {
  const [whole = "", fraction] = value.split(".");
  return fraction === undefined ? grouped(whole) : `${grouped(whole)}.${fraction}`;
};

describe("FA-46 sample", () => {
  it("the two tables' 16 values and both claims, every key in order", () => {
    expect(JSON.stringify(calculate(sample))).toBe(
      JSON.stringify({
        status: "calculated",
        refundLiabilityAtSale: "500000.00",
        returnAssetAtSale: "400000.00",
        refundLiabilityChange: "-125000.00",
        returnAssetChange: "-100000.00",
        refundLiability: "375000.00",
        returnAsset: "300000.00",
        refundsPaid: "300000.00",
        returnedGoodsCost: "240000.00",
        refundLiabilityLeft: "75000.00",
        returnAssetLeft: "60000.00",
        revenueAtSale: "2000000.00",
        costAtSale: "1600000.00",
        revenueChange: "125000.00",
        costChange: "100000.00",
        cumulativeRevenue: "2200000.00",
        cumulativeCost: "1760000.00",
        claims: { reestimate: "lower", settlement: "fewer" },
      }),
    );
    expect(calculate(sample)).toEqual(fa46Expected);
  });

  it.each(Object.entries(fa46Contrasts))("%s equals the task book", (_, contrast) => {
    expect(calculate(contrast.inputs)).toEqual(contrast.expected);
  });

  it("the model's result: exactly the 16 figures and the claims, in the whitelist's order", () => {
    const context = salesWithRightOfReturnContextResult(figuresOf(sample));
    const { status: _, ...expected } = fa46Expected;
    expect(Object.keys(context)).toEqual(Object.keys(expected));
    expect(context).toEqual(expected);
  });
});

describe("FA-46 claims", () => {
  it("the sample and a–h witness all nine combinations, each once", () => {
    const names = ["sample", "a", "b", "c", "d", "e", "f", "g", "h"];
    const seen = names.map((name) => {
      const { claims } = figuresOf(fa46Contrasts[name]?.inputs ?? sample);
      return `${claims.reestimate}/${claims.settlement}`;
    });
    const { reestimate, settlement } = salesWithRightOfReturnClaimValues;
    const all = reestimate.flatMap((r) => settlement.map((s) => `${r}/${s}`));
    expect([...seen].sort()).toEqual([...all].sort());
  });

  it("each boundary: r1 against r0, k against n × r1", () => {
    expect(claimsOf({ revisedReturnRate: "19.99" })).toMatchObject({ reestimate: "lower" });
    expect(claimsOf({ revisedReturnRate: "20.00" })).toMatchObject({ reestimate: "unchanged" });
    expect(claimsOf({ revisedReturnRate: "20.01" })).toMatchObject({ reestimate: "higher" });
    expect(claimsOf({ unitsReturned: "749" })).toMatchObject({ settlement: "fewer" });
    expect(claimsOf({ unitsReturned: "750" })).toMatchObject({ settlement: "asExpected" });
    expect(claimsOf({ unitsReturned: "751" })).toMatchObject({ settlement: "more" });
  });

  it("the settlement gate uses the exact n × r1: 3 × 50% = 1.5 units", () => {
    const at = (unitsReturned: string) =>
      claimsOf({ quantitySold: "3", revisedReturnRate: "50", unitsReturned }).settlement;
    expect([at("1"), at("2")]).toEqual(["fewer", "more"]);
    expect(claimsOf({ quantitySold: "2", revisedReturnRate: "50", unitsReturned: "1" })).toEqual({
      reestimate: "higher",
      settlement: "asExpected",
    });
  });
});

describe("FA-46 whole-set rule", () => {
  it.each(fa46RuleBreaks.map(({ inputs }) => [JSON.stringify(inputs), inputs] as const))(
    "%s: returned_exceeds_sold",
    (_, inputs) => {
      expect(calculate(inputs)).toEqual({
        status: "invalid",
        issues: [{ path: [], code: "returned_exceeds_sold" }],
      });
    },
  );

  it("k = n is allowed (x1′), also for a single unit", () => {
    expect(calculate(withFa46({ unitsReturned: "5000" })).status).toBe("calculated");
    expect(calculate(withFa46({ quantitySold: "1", unitsReturned: "1" })).status).toBe(
      "calculated",
    );
  });
});

describe("FA-46 sentences", () => {
  const sentences = (language: "zh" | "en") => {
    const result = figuresOf(sample);
    const figures = salesWithRightOfReturnClaimFigures(result, sample, groupedFigure);
    return [
      salesWithRightOfReturnFactsText(language, figures),
      salesWithRightOfReturnMethodText(language, figures),
      ...salesWithRightOfReturnClaimText(language, result.claims, figures),
      salesWithRightOfReturnTotalText(language, figures),
      ...salesWithRightOfReturnTeaching(language),
    ];
  };

  it("Chinese: facts, method, both claims, total and teaching, word for word", () => {
    expect(sentences("zh").join("")).toBe(
      "销售 5,000 件，单位售价 500.00，单位成本 400.00；销售时预计退货率 20.00%，资产负债表日重估退货率 15.00%；退货期满实际退货 600 件。" +
        "销售时确认应付退货款 500,000.00、应收退货成本 400,000.00，确认收入 2,000,000.00、成本 1,600,000.00。" +
        "资产负债表日退货率由 20.00% 下调为 15.00%：应付退货款减少 125,000.00，增加收入；应收退货成本减少 100,000.00，增加成本。" +
        "实际退货 600 件，少于按 15.00% 预计的数量：退还价款 300,000.00，应付退货款余下的 75,000.00 确认为收入；收回商品成本 240,000.00，应收退货成本余下的 60,000.00 结转为成本。" +
        "退货期满累计确认收入 2,200,000.00、成本 1,760,000.00。" +
        "附有销售退回条款的销售，按预期有权收取的对价确认收入，预计退回部分确认为应付退货款。" +
        "预计退回商品的成本确认为应收退货成本，其余结转为营业成本。" +
        "每个资产负债表日重估退货率，退货期满按实际退货结算，差额都调整收入与成本。",
    );
  });

  it("English: facts, method, both claims, total and teaching, word for word", () => {
    expect(sentences("en").join(" ")).toBe(
      "5,000 units sold at 500.00, unit cost 400.00; return rate 20.00% at sale, 15.00% at the balance sheet date; 600 units returned. " +
        "At sale: refund liability 500,000.00, return asset 400,000.00, revenue 2,000,000.00, cost 1,600,000.00. " +
        "The rate is revised down from 20.00% to 15.00%: the refund liability and return asset drop by 125,000.00 and 100,000.00, added to revenue and cost. " +
        "Fewer than expected at 15.00% came back: after refunds of 300,000.00, the remaining liability 75,000.00 becomes revenue; after goods back at cost 240,000.00, the remaining asset 60,000.00 becomes cost. " +
        "In total, revenue is 2,200,000.00 and cost 1,760,000.00. " +
        "With a right of return, revenue is the consideration expected to be kept; expected refunds are a refund liability. " +
        "The cost of goods expected back is a return asset; the rest goes to cost of sales. " +
        "The rate is re-estimated at each balance sheet date and actual returns are settled at the end, each change going to revenue and cost.",
    );
  });

  it("negative adjustments are quoted by their size (b: more, f: higher)", () => {
    const quoted = (name: string) => {
      const inputs = fa46Contrasts[name]?.inputs ?? sample;
      const result = figuresOf(inputs);
      const figures = salesWithRightOfReturnClaimFigures(result, inputs);
      return salesWithRightOfReturnClaimText("en", result.claims, figures).join(" ");
    };
    expect(quoted("b")).toContain("exceed the liability 375000.00 by 75000.00, taken off revenue");
    expect(quoted("f")).toContain("grow by 125000.00 and 100000.00, taken off revenue and cost");
    expect(`${quoted("b")} ${quoted("f")}`).not.toContain("-");
  });
});
