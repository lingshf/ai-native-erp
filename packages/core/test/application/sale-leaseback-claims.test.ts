// FAMA-88 (D1336, D1253 ②) AC 1 and 3: FA-43's claims and whole-set rules — a fixed witness for
// each of the ten reachable combinations (the sample, a–i), the gate's exact boundaries in cents
// (P against FV, 2M against FV), the rules r1, r1s, r2, r3, r3′ and r13 against the legal edges
// r1′, r2′, r3″ and r3s (only the first rule reported, rule 1 on both branches), and the Claim
// 渲染清单 and teaching paragraph word for word in Chinese and English.
import {
  calculateSaleLeaseback as calculate,
  type SaleLeasebackInput,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackFieldText,
  saleLeasebackTeaching,
} from "@erp/core/contracts/sale-leaseback";
import { saleLeasebackClaims } from "@erp/core/contracts/sale-leaseback-claims";
import { describe, expect, it } from "vitest";
import { fa43Sample, ruleOf, withFa43 } from "../support/sale-leaseback-sample.ts";

const grouped = (value: string) => value.replace(/\B(?=(\d{3})+(?!\d))/gu, ",");

function claimsOf(input: SaleLeasebackInput) {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  return result.claims;
}

/** The two claim sentences for a valid input, amounts grouped as the page shows them. */
function claimText(language: "zh" | "en", input: SaleLeasebackInput) {
  const result = calculate(input);
  if (result.status !== "calculated") throw new Error(`no claims for ${JSON.stringify(input)}`);
  const typed = {
    carryingAmount: saleLeasebackFieldText("carryingAmount", input.carryingAmount),
    price: saleLeasebackFieldText("price", input.price),
  };
  const source = result.transfer === "sale" ? { ...result, ...typed } : typed;
  return saleLeasebackClaimText(
    language,
    result.claims,
    saleLeasebackClaimFigures(source, grouped),
  );
}

describe("FA-43 claims (D1336)", () => {
  it("fixed witnesses cover all ten reachable combinations: the sample and a–i", () => {
    const witnesses: [string, Partial<SaleLeasebackInput>][] = [
      ["aboveFair/mostRecognized", { annualRent: "200000" }],
      ["aboveFair/even", { term: "1", annualRent: "3045000" }],
      ["aboveFair/mostDeferred", {}],
      ["belowFair/mostRecognized", { price: "4600000", annualRent: "200000" }],
      ["belowFair/even", { price: "4600000", term: "1", annualRent: "2205000" }],
      ["belowFair/mostDeferred", { price: "4600000" }],
      ["atFair/mostRecognized", { price: "5000000", annualRent: "200000" }],
      ["atFair/even", { price: "5000000", term: "1", annualRent: "2625000" }],
      ["atFair/mostDeferred", { price: "5000000" }],
      ["notSale/notSale", { transfer: "notSale" }],
    ];
    for (const [combination, change] of witnesses) {
      const { pricing, gainShare } = claimsOf(withFa43(change));
      expect(`${pricing}/${gainShare}`).toBe(combination);
    }
  });

  it("the gate compares whole cents exactly: P against FV, 2M against FV", () => {
    const gate = (price: bigint, marketValue: bigint) =>
      saleLeasebackClaims({ price, fairValue: 1_000n, marketValue });
    expect([gate(1_001n, 499n), gate(999n, 500n), gate(1_000n, 501n)]).toEqual([
      { pricing: "aboveFair", gainShare: "mostRecognized" },
      { pricing: "belowFair", gainShare: "even" },
      { pricing: "atFair", gainShare: "mostDeferred" },
    ]);
    expect(saleLeasebackClaims()).toEqual({ pricing: "notSale", gainShare: "notSale" });
  });
});

describe("FA-43 whole-set rules", () => {
  it.each([
    ["r1: fair value 0.01 below the carrying amount", {}, "fair_value_below_carrying"],
    ["r1s: rule 1 holds without a sale too", { transfer: "notSale" }, "fair_value_below_carrying"],
    [
      "r13: rules 1 and 3 both broken, rule 1 reported",
      { annualRent: "750000" },
      "fair_value_below_carrying",
    ],
  ] as const)("%s", (_, change, code) => {
    expect(ruleOf(withFa43({ fairValue: "2999999.99", ...change }))).toEqual([code]);
  });

  it.each([
    [
      "r2: M exactly zero",
      { term: "1", annualRent: "1050000", price: "6000000" },
      "leaseback_not_positive",
    ],
    ["r3: L above P, M above FV", { annualRent: "750000" }, "leaseback_whole_asset"],
    ["r3′: L = P, M exactly FV", { term: "1", annualRent: "5670000" }, "leaseback_whole_asset"],
  ] as const)("%s", (_, change, code) => {
    expect(calculate(withFa43(change))).toEqual({
      status: "invalid",
      issues: [{ path: [], code }],
    });
  });

  it.each([
    ["r1′: fair value equal to the carrying amount", { fairValue: "3000000" }],
    ["r2′: M 0.01", { term: "1", annualRent: "1050000", price: "5999999.99" }],
    ["r3″: M 0.01 below FV", { term: "1", annualRent: "5669999.99" }],
    ["r3s: r3's rent without a sale", { transfer: "notSale", annualRent: "750000" }],
  ] as const)("%s is legal", (_, change) => {
    expect(ruleOf(withFa43(change))).toEqual([]);
    expect(calculate(withFa43(change)).status).toBe("calculated");
  });
});

describe("FA-43 Claim 渲染清单 (D1253 ②)", () => {
  it.each([
    [
      "aboveFair / mostDeferred (sample)",
      fa43Sample,
      [
        "转让价格 5,400,000.00 高于资产公允价值，高出的 400,000.00 作为出租人提供的额外融资，确认为金融负债；按市场条款计算的租回付款额现值为 3,306,432.77。",
        "租回部分 3,306,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 677,426.89，其余 1,322,573.11 属于保留部分，不确认。",
      ],
      [
        "Price 5,400,000.00 exceeds fair value: the 400,000.00 excess is extra financing, a financial liability; market-terms lease value 3,306,432.77.",
        "Leaseback 3,306,432.77 is over half of fair value, so most rights stay: of the 2,000,000.00 gain, only 677,426.89 is recognised, 1,322,573.11 retained.",
      ],
    ],
    [
      "belowFair (c)",
      withFa43({ price: "4600000" }),
      [
        "转让价格 4,600,000.00 低于资产公允价值，差额 400,000.00 作为预付租金，计入使用权资产；按市场条款计算的租回付款额现值为 4,106,432.77。",
        "租回部分 4,106,432.77 高于公允价值的一半，保留的权利占多数：处置利得总额 2,000,000.00 中只确认 357,426.89，其余 1,642,573.11 属于保留部分，不确认。",
      ],
      [
        "Price 4,600,000.00 is below fair value: the 400,000.00 gap is prepaid rent, added to the right-of-use asset; market-terms lease value 4,106,432.77.",
        "Leaseback 4,106,432.77 is over half of fair value, so most rights stay: of the 2,000,000.00 gain, only 357,426.89 is recognised, 1,642,573.11 retained.",
      ],
    ],
    [
      "atFair / mostRecognized (g)",
      withFa43({ price: "5000000", annualRent: "200000" }),
      [
        "转让价格 5,000,000.00 等于资产公允价值，无需调整；租回付款额现值 1,544,346.99 即按市场条款计算的金额。",
        "租回部分 1,544,346.99 低于公允价值的一半，转让给出租人的权利占多数：处置利得总额 2,000,000.00 中确认 1,382,261.20，其余 617,738.80 属于保留部分，不确认。",
      ],
      [
        "Price 5,000,000.00 equals fair value: no adjustment; the lease value 1,544,346.99 is already at market terms.",
        "Leaseback 1,544,346.99 is under half of fair value, so most rights pass: of the 2,000,000.00 gain, 1,382,261.20 is recognised, 617,738.80 retained.",
      ],
    ],
    [
      "even (h)",
      withFa43({ price: "5000000", term: "1", annualRent: "2625000" }),
      [
        "转让价格 5,000,000.00 等于资产公允价值，无需调整；租回付款额现值 2,500,000.00 即按市场条款计算的金额。",
        "租回部分 2,500,000.00 恰为公允价值的一半：处置利得总额 2,000,000.00 中确认 1,000,000.00，其余 1,000,000.00 属于保留部分，不确认。",
      ],
      [
        "Price 5,000,000.00 equals fair value: no adjustment; the lease value 2,500,000.00 is already at market terms.",
        "Leaseback 2,500,000.00 is exactly half of fair value: of the 2,000,000.00 gain, 1,000,000.00 is recognised, 1,000,000.00 retained.",
      ],
    ],
    [
      "notSale / notSale (i)",
      withFa43({ transfer: "notSale" }),
      [
        "转让不属于销售：继续确认该资产，账面价值 3,000,000.00 不变；收到的 5,400,000.00 确认为金融负债。",
        "不终止确认资产，不确认使用权资产，也不确认处置利得。",
      ],
      [
        "The transfer is not a sale: the asset stays at 3,000,000.00; the 5,400,000.00 received is a financial liability.",
        "No derecognition, no right-of-use asset, no gain.",
      ],
    ],
  ])("%s", (_, input, zh, en) => {
    expect([claimText("zh", input), claimText("en", input)]).toEqual([zh, en]);
  });

  it("the inputs are read normalised", () => {
    const typed = withFa43({ price: " 05400000.0 ", carryingAmount: "3000000" });
    expect(claimText("zh", typed)).toEqual(claimText("zh", fa43Sample));
  });

  it("the teaching paragraph, three sentences in each language", () => {
    expect([saleLeasebackTeaching("zh"), saleLeasebackTeaching("en")]).toEqual([
      [
        "售后租回中，转让是否属于销售按收入准则中控制权是否转移判断；不属于销售的，卖方继续确认该资产，收到的款项确认为金融负债。",
        "属于销售的，卖方按原账面价值中与租回获得的使用权有关的部分计量使用权资产，只确认转让给出租人的权利有关的利得。",
        "转让价格高于公允价值的部分作为额外融资，低于公允价值的部分作为预付租金，均先按市场条款调整后再计量。",
      ],
      [
        "The sale test is the revenue standard's control test; if it fails, the seller keeps the asset and books the cash as a financial liability.",
        "If it is a sale, the right-of-use asset is the retained share of the carrying amount; only the gain on rights passed to the lessor is recognised.",
        "A price off fair value is adjusted first: any excess is extra financing, any shortfall prepaid rent.",
      ],
    ]);
  });
});
