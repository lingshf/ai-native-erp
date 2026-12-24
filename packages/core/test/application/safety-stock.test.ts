// FAMA-93 (D1348) AC 1 and 3: MA-43's calculation on the task book's sample and its contrasts
// (样例 MA-43, 对照用例), each figure as the PO's recompute script (recompute-fama93.py) prints it.
// The whole-set rules are in safety-stock-fields.test.ts.
import { calculateSafetyStock as calculate } from "@erp/core/contracts/safety-stock";
import { describe, expect, it } from "vitest";
import { distribution, figuresOf, sample, variant } from "../support/safety-stock.ts";

const STEPS = ["80", "90", "100", "110", "120"];
const SKEWED = distribution(STEPS, ["5", "15", "45", "30", "5"]);

/** The four claim pairs, as the task book's witnesses name them. */
const NONE = { safetyStock: "none", stockout: "none" };
const POSITIVE = { safetyStock: "positive", stockout: "none" };
const REMAINING = { safetyStock: "none", stockout: "remaining" };
const BOTH = { safetyStock: "positive", stockout: "remaining" };

/** Each option as "safety stock: stockout / carrying / total", as the task book writes them. */
const table = (input: Parameters<typeof figuresOf>[0]) =>
  figuresOf(input).options.map(
    (o) => `${o.safetyStock}: ${o.stockoutCost} / ${o.carryingCost} / ${o.totalCost}`,
  );
/** The lowest option's B / R / S and the claims. */
const lowestOf = (input: Parameters<typeof figuresOf>[0]) => {
  const { lowest, claims } = figuresOf(input);
  return [lowest.safetyStock, lowest.reorderPoint, lowest.expectedShortage, claims];
};

describe("MA-43 sample", () => {
  it("shows the mean, three options and the lowest exactly as the task book", () => {
    const option = (B: string, R: string, S: string, SC: string, CC: string, TC: string) => ({
      safetyStock: B,
      reorderPoint: R,
      expectedShortage: S,
      stockoutCost: SC,
      carryingCost: CC,
      totalCost: TC,
    });
    const lowest = option("10.00", "110.00", "0.50", "24.00", "30.00", "54.00");
    expect(calculate(sample)).toEqual({
      status: "calculated",
      meanDemand: "100.00",
      options: [
        option("0.00", "100.00", "3.00", "144.00", "0.00", "144.00"),
        lowest,
        option("20.00", "120.00", "0.00", "0.00", "60.00", "60.00"),
      ],
      lowest,
      lowestIndex: 1,
      tie: false,
      claims: BOTH,
    });
  });

  it("accepts canonical variants of the same values: 12.00, 012 and blanks", () => {
    const same = variant({ ordersPerYear: " 012.00 ", demand2: " 090 ", probability3: "50.0" });
    expect(calculate(same)).toEqual(calculate(sample));
  });
});

describe("MA-43 contrasts", () => {
  it.each([
    ["a", distribution(STEPS, ["0", "0", "100", "0", "0"]), ["0.00: 0.00 / 0.00 / 0.00"]],
    [
      "b",
      { stockoutCostPerUnit: "40" },
      [
        "0.00: 1440.00 / 0.00 / 1440.00",
        "10.00: 240.00 / 30.00 / 270.00",
        "20.00: 0.00 / 60.00 / 60.00",
      ],
    ],
    [
      "c",
      { stockoutCostPerUnit: "0.5" },
      ["0.00: 18.00 / 0.00 / 18.00", "10.00: 3.00 / 30.00 / 33.00", "20.00: 0.00 / 60.00 / 60.00"],
    ],
    [
      "m",
      SKEWED,
      [
        "0.00: 166.80 / 0.00 / 166.80",
        "8.50: 24.00 / 25.50 / 49.50",
        "18.50: 0.00 / 55.50 / 55.50",
      ],
    ],
    [
      "r",
      {
        ...SKEWED,
        ordersPerYear: "12.5",
        stockoutCostPerUnit: "4.02",
        carryingCostPerUnit: "3.33",
      },
      [
        "0.00: 174.62 / 0.00 / 174.62",
        "8.50: 25.13 / 28.31 / 53.43",
        "18.50: 0.00 / 61.61 / 61.61",
      ],
    ],
    [
      "x2′",
      distribution(STEPS, ["5", "20", "75", "0", "0"]),
      ["0.00: 108.00 / 0.00 / 108.00", "3.00: 0.00 / 9.00 / 9.00"],
    ],
  ] as const)("%s: the options table", (_, changes, rows) => {
    expect(table(variant(changes))).toEqual(rows);
  });

  it.each([
    ["a", distribution(STEPS, ["0", "0", "100", "0", "0"]), "0.00", "100.00", "0.00", NONE],
    ["b", { stockoutCostPerUnit: "40" }, "20.00", "120.00", "0.00", POSITIVE],
    ["c", { stockoutCostPerUnit: "0.5" }, "0.00", "100.00", "3.00", REMAINING],
    ["k0", { carryingCostPerUnit: "0" }, "20.00", "120.00", "0.00", POSITIVE],
    ["u0", { stockoutCostPerUnit: "0" }, "0.00", "100.00", "3.00", REMAINING],
    ["m", SKEWED, "8.50", "110.00", "0.50", BOTH],
    ["x2′", distribution(STEPS, ["5", "20", "75", "0", "0"]), "3.00", "100.00", "0.00", POSITIVE],
  ] as const)("%s: the lowest option and the claims", (_, changes, B, R, S, claims) => {
    expect(lowestOf(variant(changes))).toEqual([B, R, S, claims]);
  });

  it("m: the mean 101.50 is not whole and B = 0 expects 3.475, shown 3.48", () => {
    const { meanDemand, options } = figuresOf(variant(SKEWED));
    expect([meanDemand, options[0]?.expectedShortage]).toEqual(["101.50", "3.48"]);
  });
});

describe("MA-43 ties and bounds", () => {
  it("t and u0k0: a tied total takes the smaller safety stock and flags the tie", () => {
    for (const changes of [
      { stockoutCostPerUnit: "1" },
      { stockoutCostPerUnit: "0", carryingCostPerUnit: "0" },
    ]) {
      const { lowestIndex, tie, lowest, claims } = figuresOf(variant(changes));
      expect([lowestIndex, tie, lowest.safetyStock, lowest.expectedShortage]).toEqual([
        0,
        true,
        "0.00",
        "3.00",
      ]);
      expect(claims).toEqual(REMAINING);
    }
    expect(table(variant({ stockoutCostPerUnit: "1" }))[1]).toBe("10.00: 6.00 / 30.00 / 36.00");
    expect(figuresOf(sample).tie).toBe(false);
  });

  it("k0: with no carrying cost the largest safety stock is lowest at 0.00", () => {
    expect(table(variant({ carryingCostPerUnit: "0" }))).toEqual([
      "0.00: 144.00 / 0.00 / 144.00",
      "10.00: 24.00 / 0.00 / 24.00",
      "20.00: 0.00 / 0.00 / 0.00",
    ]);
  });

  it("z: an exact shortage of 0.00009999 shows 0.00 and still remains", () => {
    const z = variant(
      distribution(["100", "101", "102", "103", "104"], ["99.99", "0.01", "0", "0", "0"]),
    );
    expect(figuresOf(z).meanDemand).toBe("100.00");
    expect(table(z)).toEqual(["0.00: 0.00 / 0.00 / 0.00", "1.00: 0.00 / 3.00 / 3.00"]);
    expect(lowestOf(z)).toEqual(["0.00", "100.00", "0.00", REMAINING]);
  });

  it("o: the lower bounds give a single option of zeros", () => {
    const o = variant({
      ...distribution(["0", "1", "2", "3", "4"], ["100", "0", "0", "0", "0"]),
      ...{ ordersPerYear: "0.01", stockoutCostPerUnit: "0", carryingCostPerUnit: "0" },
    });
    expect([figuresOf(o).meanDemand, ...table(o)]).toEqual(["0.00", "0.00: 0.00 / 0.00 / 0.00"]);
    expect(figuresOf(o).claims).toEqual(NONE);
  });

  it("w: the widest figures reach the task book's upper bounds", () => {
    const w = variant({
      ...distribution(["0", "1", "2", "3", "9999999"], ["50", "0", "0", "0", "50"]),
      ...{ ordersPerYear: "9999.99", stockoutCostPerUnit: "999999.99" },
      carryingCostPerUnit: "999999.99",
    });
    expect(figuresOf(w).meanDemand).toBe("4999999.50");
    expect(table(w)).toEqual([
      "0.00: 24999972250002775.00 / 0.00 / 24999972250002775.00",
      "4999999.50: 0.00 / 4999999450000.01 / 4999999450000.01",
    ]);
    expect(lowestOf(w)).toEqual(["4999999.50", "9999999.00", "0.00", POSITIVE]);
  });
});
