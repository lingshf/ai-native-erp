// FAMA-95 (D1353) AC 1 and 3: MA-44's calculation on the task book's sample, its contrasts and
// width cases (样例 MA-44, 对照用例, 宽度), each figure as the PO's recompute script
// (recompute-fama95.py) prints it. The whole-set rule is in gradual-supply-fields.test.ts.
import { calculateGradualSupply as calculate } from "@erp/core/contracts/gradual-supply";
import { describe, expect, it } from "vitest";
import {
  type ContrastName,
  contrast,
  figuresOf,
  sample,
  variant,
} from "../support/gradual-supply.ts";

/** Each column's row as "make / buy", the buy delivery days as "—", as the task book's tables. */
function rows(name: ContrastName) {
  const { make, buy } = figuresOf(contrast(name));
  const row = (key: keyof typeof buy) => `${make[key]} / ${buy[key]}`;
  return {
    carryingCost: row("carryingCost"),
    lot: row("lot"),
    deliveryDays: `${make.deliveryDays} / —`,
    peakStock: row("peakStock"),
    averageStock: row("averageStock"),
    lotsPerYear: row("lotsPerYear"),
    inventoryCost: row("inventoryCost"),
    acquisitionCost: row("acquisitionCost"),
    totalCost: row("totalCost"),
  };
}

describe("MA-44 sample", () => {
  it("shows both columns and the claims exactly as the task book", () => {
    expect(calculate(sample)).toEqual({
      status: "calculated",
      make: {
        carryingCost: "0.60",
        lot: "3000.00",
        peakStock: "2400.00",
        averageStock: "1200.00",
        lotsPerYear: "1.20",
        inventoryCost: "1440.00",
        acquisitionCost: "10800.00",
        totalCost: "12240.00",
        deliveryDays: "60.00",
      },
      buy: {
        carryingCost: "0.80",
        lot: "300.00",
        peakStock: "300.00",
        averageStock: "150.00",
        lotsPerYear: "12.00",
        inventoryCost: "240.00",
        acquisitionCost: "14400.00",
        totalCost: "14640.00",
      },
      claims: { cheaper: "make", tradeOff: "yes" },
    });
  });

  it("accepts canonical variants of the same values: 3600, 03600 and blanks", () => {
    const same = variant({ annualDemand: " 03600 ", setupCost: "600.00", carryingRate: "20.0" });
    expect(calculate(same)).toEqual(calculate(sample));
  });
});

describe("MA-44 contrasts", () => {
  it.each([
    ["a", "300.00 / 300.00", "144.00 / 240.00", "10944.00 / 14640.00", "make", "no"],
    ["b", "9000.00 / 300.00", "4320.00 / 240.00", "15120.00 / 14640.00", "buy", "yes"],
    ["c", "1500.00 / 300.00", "960.00 / 240.00", "15360.00 / 14640.00", "buy", "no"],
    ["e", "2250.00 / 333.33", "1080.00 / 216.00", "11880.00 / 11880.00", "same", "yes"],
    ["f", "375.00 / 300.00", "240.00 / 240.00", "14640.00 / 14640.00", "same", "no"],
    ["g", "367.42 / 300.00", "489.90 / 240.00", "36489.90 / 14640.00", "buy", "no"],
    ["h", "488.00 / 305.00", "234.24 / 244.00", "11397.24 / 15128.00", "make", "no"],
    ["t", "1114.45 / 341.33", "534.94 / 210.94", "11334.94 / 11334.94", "make", "yes"],
    ["o", "200.00 / 141.42", "0.00 / 0.00", "0.01 / 0.01", "make", "no"],
    ["x3", "84895.23 / 300.00", "50.89 / 240.00", "10850.89 / 14640.00", "make", "no"],
  ] as const)("%s: lot %s, inventory %s, total %s, %s / %s", (name, lot, tc, total, ch, tr) => {
    const { lot: q, inventoryCost, totalCost } = rows(name);
    expect([q, inventoryCost, totalCost]).toEqual([lot, tc, total]);
    expect(figuresOf(contrast(name)).claims).toEqual({ cheaper: ch, tradeOff: tr });
  });

  it.each([
    ["a", "6.00 / —", "240.00 / 300.00", "120.00 / 150.00", "12.00 / 12.00"],
    ["b", "180.00 / —", "7200.00 / 300.00", "3600.00 / 150.00", "0.40 / 12.00"],
    ["c", "30.00 / —", "1200.00 / 300.00", "600.00 / 150.00", "2.40 / 12.00"],
    ["e", "45.00 / —", "1800.00 / 333.33", "900.00 / 166.67", "1.60 / 10.80"],
    ["f", "7.50 / —", "300.00 / 300.00", "150.00 / 150.00", "9.60 / 12.00"],
    ["g", "12.25 / —", "244.95 / 300.00", "122.47 / 150.00", "9.80 / 12.00"],
    ["h", "9.76 / —", "390.40 / 305.00", "195.20 / 152.50", "7.63 / 12.20"],
    ["t", "22.29 / —", "891.56 / 341.33", "445.78 / 170.66", "3.23 / 10.55"],
    ["o", "10000.00 / —", "100.00 / 141.42", "50.00 / 70.71", "0.01 / 0.01"],
    ["x3", "8481.04 / —", "84.81 / 300.00", "42.41 / 150.00", "0.04 / 12.00"],
  ] as const)("%s: days %s, peak %s, average %s, lots %s", (name, days, peak, avg, lots) => {
    const r = rows(name);
    expect([r.deliveryDays, r.peakStock, r.averageStock, r.lotsPerYear]).toEqual([
      days,
      peak,
      avg,
      lots,
    ]);
  });

  it.each([
    ["c", "0.80 / 0.80", "14400.00 / 14400.00"],
    ["e", "0.60 / 0.65", "10800.00 / 11664.00"],
    ["g", "2.00 / 0.80", "36000.00 / 14400.00"],
    ["h", "0.60 / 0.80", "11163.00 / 14884.00"],
    ["t", "0.60 / 0.62", "10800.00 / 11124.00"],
    ["o", "0.00 / 0.00", "0.01 / 0.01"],
  ] as const)("%s: carrying cost per unit %s, acquisition %s", (name, kc, acquisition) => {
    const r = rows(name);
    expect([r.carryingCost, r.acquisitionCost]).toEqual([kc, acquisition]);
  });

  it("only Km flips a claim: 6 makes tradeOff no, 5,400 makes buying cheaper", () => {
    expect(figuresOf(contrast("a")).claims.tradeOff).toBe("no");
    expect(figuresOf(contrast("b")).claims.cheaper).toBe("buy");
  });
});

describe("MA-44 widths", () => {
  it("w: the making lot reaches 21 characters grouped", () => {
    expect(figuresOf(contrast("w")).make.lot).toBe("44721356866714.19");
  });

  it("w2: the buying total reaches 21 characters grouped", () => {
    expect(figuresOf(contrast("w2")).buy.totalCost).toBe("10004471035686.68");
  });

  it("w3: the delivery days and the buying order quantity reach 18 and 16", () => {
    const { make, buy } = figuresOf(contrast("w3"));
    expect([make.deliveryDays, buy.lot]).toEqual(["316227748624.31", "4472135709.03"]);
  });
});
