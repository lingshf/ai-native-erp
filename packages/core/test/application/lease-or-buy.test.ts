// FAMA-77 (D1311) AC 1, 2 and 3: MA-34's sample and contrasts a–h, t1 and w1–w3 to the 0.01 in all
// fifteen rows and both claims (each title names the mistake its case catches), the table's
// identities, BV taken from P directly, t1's half cents rounded away from zero, r = 0 giving
// AF = n, a fixed witness for each of the four claim cells and the two claim boundaries, the Claim
// 渲染清单 row by row in Chinese and English, and the three teaching sentences.
import { leaseOrBuyFieldText, leaseOrBuyTeaching } from "@erp/core/contracts/lease-or-buy";
import { leaseOrBuyClaims } from "@erp/core/contracts/lease-or-buy-claims";
import { describe, expect, it } from "vitest";
import {
  cellOf,
  claimText,
  everyCell,
  figuresOf,
  inputOf,
  type LeaseOrBuyCaseName,
  leaseOrBuyCases,
  rowsOf,
  units,
} from "../support/lease-or-buy.ts";

const guards: Record<LeaseOrBuyCaseName, string> = {
  sample: "sample: NAL 53,382.00 > 0 and a loss on disposal",
  a: "a: L = 245,000 turns NAL negative",
  b: "b: R = BV makes G exactly 0, no gain tax",
  c: "c: a taxed gain while leasing stays better",
  d: "d: R = 400,000 taxes the gain and buying wins",
  e: "e: n = T leaves BV at 0, the whole residual a gain",
  f: "f: t = 0 removes every tax shield",
  g: "g: rd = 0 makes AF = n",
  h: "h: all rates 0 make NAL exactly 0",
  t1: "t1: the half cents in D, S and TG round away from zero",
  w1: "w1: the most negative NAL",
  w2: "w2: the largest P with the smallest rent",
  w3: "w3: rd = rp = 100 brings DF to 0.0000",
};
const names = Object.keys(leaseOrBuyCases) as LeaseOrBuyCaseName[];
const cases = names.map((name) => [guards[name], name] as const);
const amountsOf = (name: LeaseOrBuyCaseName) => rowsOf(inputOf(name)).slice(3).map(units);

describe("MA-34 lease or buy", () => {
  it.each(cases)("%s: all fifteen rows as the book prints them", (_, name) => {
    expect(rowsOf(inputOf(name))).toEqual(leaseOrBuyCases[name].rows);
  });

  it.each(cases)("%s: both claims as the book's table", (_, name) => {
    expect(cellOf(inputOf(name))).toBe(leaseOrBuyCases[name].cell);
  });

  it("the result's keys in order", () => {
    expect(Object.keys(figuresOf(inputOf("sample")))).toEqual([
      "status",
      ...["afterTaxBorrowingRate", "annuityFactor", "discountFactor", "annualDepreciation"],
      ...["depreciationTaxShield", "pvTaxShields", "bookValueAtEnd", "disposalGain", "gainTax"],
      ...["afterTaxResidual", "pvResidual", "netCostOfBuying", "afterTaxRent", "pvAfterTaxRent"],
      ...["netAdvantageOfLeasing", "claims"],
    ]);
  });

  it.each(cases)("%s: G = R − BV, RC = R − TG, PC = P − PVS − PVR, NAL = PC − PVL", (_, name) => {
    const input = inputOf(name);
    const [p, r] = (["purchaseCost", "residualProceeds"] as const).map((field) =>
      units(leaseOrBuyFieldText(field, input[field])),
    ) as [bigint, bigint];
    const [, , pvs, bv, g, tg, rc, pvr, pc, , pvl, nal] = amountsOf(name) as bigint[];
    expect([r - bv, r - tg, p - pvs - pvr, pc - pvl]).toEqual([g, rc, pc, nal]);
  });

  it("BV is taken from P directly, not from the rounded D: t1's 0.03 − 0.015 = 0.015 → 0.02", () => {
    const t1 = figuresOf(inputOf("t1"));
    expect([t1.annualDepreciation, t1.bookValueAtEnd]).toEqual(["0.02", "0.02"]);
  });

  it("t1: each half cent rounds away from zero, the negative gain tax too", () => {
    const t1 = figuresOf(inputOf("t1"));
    expect([t1.depreciationTaxShield, t1.gainTax, t1.afterTaxRent]).toEqual([
      "0.01",
      "-0.01",
      "0.01",
    ]);
  });

  it("r = 0 gives AF = n exactly (g, h, w1, w2)", () => {
    const factors = (["g", "h", "w1", "w2"] as const).map(
      (name) => figuresOf(inputOf(name)).annuityFactor,
    );
    expect(factors).toEqual(["6.0000", "6.0000", "50.0000", "50.0000"]);
  });

  it("fixed witnesses cover all four claim cells", () => {
    const witnesses = ["sample", "c", "d", "a"] as const;
    const cells = witnesses.map((name) => cellOf(inputOf(name)));
    expect(cells.toSorted()).toEqual(everyCell.toSorted());
  });

  it("the claim boundaries: NAL = 0 is leaseNotBetter, G = 0 is noGainTax", () => {
    expect(leaseOrBuyClaims({ netAdvantageOfLeasing: 0n, disposalGain: 0n })).toEqual({
      decision: "leaseNotBetter",
      residualTax: "noGainTax",
    });
    expect(leaseOrBuyClaims({ netAdvantageOfLeasing: 1n, disposalGain: 1n })).toEqual({
      decision: "leaseBetter",
      residualTax: "gainTaxed",
    });
    expect(cellOf(inputOf("b"))).toBe("leaseBetter noGainTax");
    expect(cellOf(inputOf("h"))).toBe("leaseNotBetter noGainTax");
  });
});

describe("MA-34 Claim 渲染清单 (D1253 ②)", () => {
  const both = (name: LeaseOrBuyCaseName) => [
    claimText("zh", inputOf(name)),
    claimText("en", inputOf(name)),
  ];
  const detail = [
    "折旧抵税现值 184,398.75，残值现值 189,975.00；税后借款利率 6.00%，年金现值系数 4.9173，复利现值系数 0.5066。",
    "PV of tax shields 184,398.75; PV of residual 189,975.00; after-tax borrowing rate 6.00%, annuity factor 4.9173, discount factor 0.5066.",
  ];

  it("leaseBetter and noGainTax (sample), then the detail sentence", () => {
    expect(both("sample")).toEqual([
      [
        "净租赁优势 53,382.00 为正：税后租金现值 848,234.25 低于购买的净成本现值 901,616.25，租赁更划算。",
        "期末残值变现 200,000.00 不高于账面价值 300,000.00，没有利得要交税（损失可抵税），税后残值现金流 225,000.00。",
        "折旧抵税现值 184,398.75，残值现值 113,985.00；税后借款利率 6.00%，年金现值系数 4.9173，复利现值系数 0.5066。",
      ],
      [
        "Net advantage of leasing 53,382.00 is positive: after-tax rent costs 848,234.25 in present value, less than the 901,616.25 net cost of buying.",
        "Residual proceeds 200,000.00 do not exceed book value 300,000.00, so no gain is taxed (a loss saves tax); after tax the residual brings 225,000.00.",
        "PV of tax shields 184,398.75; PV of residual 113,985.00; after-tax borrowing rate 6.00%, annuity factor 4.9173, discount factor 0.5066.",
      ],
    ]);
  });

  it("leaseBetter and gainTaxed (c)", () => {
    expect(both("c")).toEqual([
      [
        "净租赁优势 14,271.75 为正：税后租金现值 811,354.50 低于购买的净成本现值 825,626.25，租赁更划算。",
        "期末残值变现 400,000.00 高于账面价值 300,000.00，利得 100,000.00 要交所得税 25,000.00，税后残值现金流 375,000.00。",
        detail[0],
      ],
      [
        "Net advantage of leasing 14,271.75 is positive: after-tax rent costs 811,354.50 in present value, less than the 825,626.25 net cost of buying.",
        "Residual proceeds 400,000.00 exceed book value 300,000.00; the 100,000.00 gain is taxed 25,000.00, leaving 375,000.00 after tax.",
        detail[1],
      ],
    ]);
  });

  it("leaseNotBetter (d) quotes the negative NAL", () => {
    expect([claimText("zh", inputOf("d"))[0], claimText("en", inputOf("d"))[0]]).toEqual([
      "净租赁优势 -22,608.00 不为正：税后租金现值 848,234.25 不低于购买的净成本现值 825,626.25，租赁不比购买划算。",
      "Net advantage of leasing -22,608.00 is not positive: after-tax rent costs 848,234.25 in present value, not less than the 825,626.25 net cost of buying.",
    ]);
  });
});

describe("MA-34 teaching paragraph", () => {
  it("three sentences in each language, as the book's table", () => {
    expect(leaseOrBuyTeaching("zh")).toEqual([
      "租赁或购买决策比较两种方式税后现金流出的现值：净租赁优势 = 购买的净成本现值 − 税后租金现值，为正时租赁更划算。",
      "租金和折旧抵税的风险与借款相当，用税后借款利率折现；期末残值风险较大，用项目要求的报酬率折现。",
      "残值变现高于账面价值的利得要交所得税，低于账面价值的损失可以抵税。",
    ]);
    expect(leaseOrBuyTeaching("en")).toEqual([
      "Lease or buy compares the present value of after-tax outflows: net advantage of leasing = net cost of buying − PV of after-tax rent; lease if it is positive.",
      "Rent and tax shields are as risky as debt and use the after-tax borrowing rate; the residual is riskier and uses the project's required return.",
      "A gain over book value on disposal is taxed; a loss saves tax.",
    ]);
  });
});
