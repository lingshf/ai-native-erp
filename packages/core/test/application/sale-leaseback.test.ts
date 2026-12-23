// FAMA-88 (D1336) AC 1 and 3: FA-43's sample in every key and its order; contrasts a–j with the
// task book's figures (each title names what its case catches); the table's relations on every
// sale case (expectSaleRelations); and "not a sale" (i, r3s). The edges k, r1′, r2′, r3″ and w
// are in sale-leaseback-edges.test.ts, the whole-set rules and claims in -claims.test.ts.
import {
  calculateSaleLeaseback as calculate,
  type SaleLeasebackInput,
  type SaleLeasebackSaleFigures,
} from "@erp/core/contracts/sale-leaseback";
import { describe, expect, it } from "vitest";
import {
  expectSaleRelations,
  fa43Sample,
  saleFiguresOf,
  withFa43,
} from "../support/sale-leaseback-sample.ts";

type Figures = Partial<Omit<SaleLeasebackSaleFigures, "status" | "transfer" | "claims">>;
const saleCases: [string, Partial<SaleLeasebackInput>, Figures][] = [
  [
    "a: a smaller rent leaves most of the gain recognised",
    { annualRent: "200000" },
    {
      presentValue: "1544346.99",
      marketValue: "1144346.99",
      rightOfUseAsset: "686608.19",
      recognisedGain: "1542261.20",
      retainedGain: "457738.80",
      entryTotal: "6086608.19",
    },
  ],
  [
    "b: one year, the leaseback exactly half of fair value",
    { term: "1", annualRent: "3045000" },
    {
      annuityFactor: "0.9524",
      presentValue: "2900000.00",
      marketValue: "2500000.00",
      rightOfUseAsset: "1500000.00",
      recognisedGain: "1000000.00",
      retainedGain: "1000000.00",
      entryTotal: "6900000.00",
    },
  ],
  [
    "c: a price below fair value adds prepaid rent, no long-term payable",
    { price: "4600000" },
    {
      offMarketAmount: "400000.00",
      marketValue: "4106432.77",
      rightOfUseAsset: "2463859.66",
      recognisedGain: "357426.89",
      retainedGain: "1642573.11",
      leaseLiability: "3706432.77",
      extraFinancing: "0.00",
      entryTotal: "7063859.66",
    },
  ],
  [
    "d: prepaid rent with a smaller rent",
    { price: "4600000", annualRent: "200000" },
    {
      presentValue: "1544346.99",
      marketValue: "1944346.99",
      rightOfUseAsset: "1166608.19",
      recognisedGain: "1222261.20",
      retainedGain: "777738.80",
      entryTotal: "5766608.19",
    },
  ],
  [
    "e: prepaid rent and exactly half",
    { price: "4600000", term: "1", annualRent: "2205000" },
    {
      presentValue: "2100000.00",
      marketValue: "2500000.00",
      rightOfUseAsset: "1500000.00",
      recognisedGain: "1000000.00",
      retainedGain: "1000000.00",
      entryTotal: "6100000.00",
    },
  ],
  [
    "f: a price at fair value needs no adjustment, M = L",
    { price: "5000000" },
    {
      presentValue: "3706432.77",
      marketValue: "3706432.77",
      rightOfUseAsset: "2223859.66",
      recognisedGain: "517426.89",
      retainedGain: "1482573.11",
      entryTotal: "7223859.66",
    },
  ],
  [
    "g: at fair value with a smaller rent",
    { price: "5000000", annualRent: "200000" },
    {
      presentValue: "1544346.99",
      marketValue: "1544346.99",
      rightOfUseAsset: "926608.19",
      recognisedGain: "1382261.20",
      retainedGain: "617738.80",
      entryTotal: "5926608.19",
    },
  ],
  [
    "h: at fair value and exactly half",
    { price: "5000000", term: "1", annualRent: "2625000" },
    {
      presentValue: "2500000.00",
      marketValue: "2500000.00",
      rightOfUseAsset: "1500000.00",
      recognisedGain: "1000000.00",
      retainedGain: "1000000.00",
      entryTotal: "6500000.00",
    },
  ],
  [
    "j: a fully depreciated asset has no right-of-use asset",
    { carryingAmount: "0" },
    {
      rightOfUseAsset: "0.00",
      totalGain: "5000000.00",
      recognisedGain: "1693567.23",
      retainedGain: "3306432.77",
      entryTotal: "5400000.00",
    },
  ],
];

describe("FA-43 sale and leaseback: a sale", () => {
  it("the sample: every figure, keys in order", () => {
    expect(JSON.stringify(calculate(fa43Sample))).toBe(
      JSON.stringify({
        status: "calculated",
        transfer: "sale",
        annuityFactor: "7.7217",
        presentValue: "3706432.77",
        offMarketAmount: "400000.00",
        marketValue: "3306432.77",
        rightOfUseAsset: "1983859.66",
        totalGain: "2000000.00",
        recognisedGain: "677426.89",
        retainedGain: "1322573.11",
        leaseLiability: "3306432.77",
        extraFinancing: "400000.00",
        entryTotal: "7383859.66",
        claims: { pricing: "aboveFair", gainShare: "mostDeferred" },
      }),
    );
  });

  it.each(saleCases)("%s", (_, change, expected) => {
    expect(saleFiguresOf(withFa43(change))).toMatchObject(expected);
  });

  it.each([["sample", {}, {}], ...saleCases] as typeof saleCases)(
    "%s: the table's relations hold",
    (_, change) => expectSaleRelations(withFa43(change)),
  );
});

describe("FA-43 sale and leaseback: not a sale", () => {
  it("i: the asset stays, the price is a financial liability, keys in order", () => {
    expect(JSON.stringify(calculate(withFa43({ transfer: "notSale" })))).toBe(
      JSON.stringify({
        status: "calculated",
        transfer: "notSale",
        financialLiability: "5400000.00",
        entryTotal: "5400000.00",
        claims: { pricing: "notSale", gainShare: "notSale" },
      }),
    );
  });

  it("r3s: a rent that breaks a sale's rule is legal without a sale", () => {
    expect(calculate(withFa43({ transfer: "notSale", annualRent: "750000" }))).toMatchObject({
      status: "calculated",
      financialLiability: "5400000.00",
      entryTotal: "5400000.00",
    });
  });
});
