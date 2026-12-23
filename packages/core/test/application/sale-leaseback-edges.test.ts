// FAMA-88 (D1336) AC 1 and 3: FA-43's legal edges with the task book's figures — the right-of-use
// asset rounding half away from zero (k: 0.005 → 0.01), fair value equal to the carrying amount
// (r1′), a market-terms value of 0.01 (r2′) and 0.01 below fair value (r3″), every amount at its
// widest (w) and the 30-year factor — and the table's relations on each.
import type {
  SaleLeasebackInput,
  SaleLeasebackSaleFigures,
} from "@erp/core/contracts/sale-leaseback";
import { describe, expect, it } from "vitest";
import { expectSaleRelations, saleFiguresOf, withFa43 } from "../support/sale-leaseback-sample.ts";

type Figures = Partial<Omit<SaleLeasebackSaleFigures, "status" | "transfer" | "claims">>;
const edgeCases: [string, Partial<SaleLeasebackInput>, Figures][] = [
  [
    "k: the right-of-use asset 0.005 rounds half away from zero to 0.01",
    {
      carryingAmount: "0.01",
      fairValue: "1000000",
      price: "1000000",
      term: "1",
      annualRent: "525000",
    },
    {
      presentValue: "500000.00",
      marketValue: "500000.00",
      rightOfUseAsset: "0.01",
      totalGain: "999999.99",
      recognisedGain: "500000.00",
      retainedGain: "499999.99",
      entryTotal: "1000000.01",
    },
  ],
  [
    "r1′: fair value equal to the carrying amount is legal, no gain",
    { fairValue: "3000000" },
    {
      offMarketAmount: "2400000.00",
      marketValue: "1306432.77",
      rightOfUseAsset: "1306432.77",
      totalGain: "0.00",
      recognisedGain: "0.00",
      retainedGain: "0.00",
      leaseLiability: "1306432.77",
      extraFinancing: "2400000.00",
      entryTotal: "6706432.77",
    },
  ],
  [
    "r2′: a market-terms value of 0.01 is legal",
    { term: "1", annualRent: "1050000", price: "5999999.99" },
    {
      offMarketAmount: "999999.99",
      marketValue: "0.01",
      rightOfUseAsset: "0.01",
      recognisedGain: "2000000.00",
      retainedGain: "0.00",
      leaseLiability: "0.01",
      extraFinancing: "999999.99",
      entryTotal: "6000000.00",
    },
  ],
  [
    "r3″: a market-terms value 0.01 below fair value is legal",
    { term: "1", annualRent: "5669999.99" },
    {
      presentValue: "5399999.99",
      marketValue: "4999999.99",
      rightOfUseAsset: "2999999.99",
      recognisedGain: "0.00",
      retainedGain: "2000000.00",
      entryTotal: "8399999.99",
    },
  ],
  [
    "w: every amount at its widest, one year at 0.01%",
    {
      carryingAmount: "999999999.99",
      fairValue: "999999999.99",
      price: "999999999.99",
      annualRent: "999999999.99",
      term: "1",
      discountRate: "0.01",
    },
    {
      annuityFactor: "0.9999",
      presentValue: "999900009.99",
      marketValue: "999900009.99",
      rightOfUseAsset: "999900009.99",
      totalGain: "0.00",
      recognisedGain: "0.00",
      entryTotal: "1999900009.98",
    },
  ],
];

describe("FA-43 sale and leaseback: legal edges", () => {
  it.each(edgeCases)("%s", (_, change, expected) => {
    expect(saleFiguresOf(withFa43(change))).toMatchObject(expected);
    expectSaleRelations(withFa43(change));
  });

  it("the annuity factor for 30 years at 0.01% is 29.9535", () => {
    const longest = withFa43({
      price: "5000000",
      annualRent: "1000",
      term: "30",
      discountRate: "0.01",
    });
    expect(saleFiguresOf(longest).annuityFactor).toBe("29.9535");
    expectSaleRelations(longest);
  });
});
