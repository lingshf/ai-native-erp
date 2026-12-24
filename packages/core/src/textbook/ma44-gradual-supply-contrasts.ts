// MA-44 (FAMA-95, D1353): the task book's contrasts a, b, c, e, f, g, h, t, o and x3 and the width
// cases w, w2 and w3 (the rule breaks x1 and x2 and the field errors n1–n10 are in
// ma44-gradual-supply.ts), every figure from the exact-fraction script
// design/tasks/FAMA-95-evidence/recompute-fama95.py (D841, rule 34). Each contrast is the change,
// then the making column [carrying cost per unit, lot, delivery days, peak stock, average stock,
// lots per year, inventory cost, acquisition cost, total cost], the buying column (the same rows
// without delivery days) and the claims. The sample, a, b, c, e and f witness the six claim
// pairs; g's roots are not exact; h rounds 7.625 half up; t's totals show equal yet making is
// lower; o's carrying cost per unit shows 0.00.
import {
  ma44Claims as claims,
  ma44Contrast as contrast,
  ma44SampleBuy as sampleBuy,
} from "./ma44-gradual-supply.ts";

const max = "999999.99";

export const ma44Contrasts = {
  // a. Km 6: making is lower on both acquisition and inventory cost.
  lowSetup: contrast(
    { setupCost: "6" },
    ["0.60", "300.00", "6.00", "240.00", "120.00", "12.00", "144.00", "10800.00", "10944.00"],
    sampleBuy,
    claims("make", "no"),
  ),
  // b. Km 5,400: making's inventory cost outweighs its cheaper units.
  highSetup: contrast(
    { setupCost: "5400" },
    ["0.60", "9000.00", "180.00", "7200.00", "3600.00", "0.40", "4320.00", "10800.00", "15120.00"],
    sampleBuy,
    claims("buy", "yes"),
  ),
  // c. Um 4, Km 200: the same unit cost, so buying's lower inventory cost decides.
  costlyMake: contrast(
    { makeUnitCost: "4", setupCost: "200" },
    ["0.80", "1500.00", "30.00", "1200.00", "600.00", "2.40", "960.00", "14400.00", "15360.00"],
    sampleBuy,
    claims("buy", "no"),
  ),
  // e. Km 337.5, Ub 3.24: equal totals from opposite costs; buying's Kc 0.648 shows 0.65.
  sameTradeOff: contrast(
    { setupCost: "337.5", buyUnitPrice: "3.24" },
    ["0.60", "2250.00", "45.00", "1800.00", "900.00", "1.60", "1080.00", "10800.00", "11880.00"],
    ["0.65", "333.33", "333.33", "166.67", "10.80", "216.00", "11664.00", "11880.00"],
    claims("same", "yes"),
  ),
  // f. Um 4, Km 12.5: equal on both costs.
  sameNoTradeOff: contrast(
    { makeUnitCost: "4", setupCost: "12.5" },
    ["0.80", "375.00", "7.50", "300.00", "150.00", "9.60", "240.00", "14400.00", "14640.00"],
    sampleBuy,
    claims("same", "no"),
  ),
  // g. Km 25, Um 10, p 30: making's roots are not exact; each value is rounded once.
  inexactRoot: contrast(
    { setupCost: "25", makeUnitCost: "10", dailyOutput: "30" },
    ["2.00", "367.42", "12.25", "244.95", "122.47", "9.80", "489.90", "36000.00", "36489.90"],
    sampleBuy,
    claims("buy", "no"),
  ),
  // h. D 3,721, Km 15.36: making's lots per year are exactly 7.625 and show 7.63.
  halfUp: contrast(
    { annualDemand: "3721", setupCost: "15.36" },
    ["0.60", "488.00", "9.76", "390.40", "195.20", "7.63", "234.24", "11163.00", "11397.24"],
    ["0.80", "305.00", "305.00", "152.50", "12.20", "244.00", "14884.00", "15128.00"],
    claims("make", "no"),
  ),
  // t. Km 82.8, Ub 3.09: both totals show 11,334.94; making's is about 0.0045 lower.
  equalShown: contrast(
    { setupCost: "82.8", buyUnitPrice: "3.09" },
    ["0.60", "1114.45", "22.29", "891.56", "445.78", "3.23", "534.94", "10800.00", "11334.94"],
    ["0.62", "341.33", "341.33", "170.66", "10.55", "210.94", "11124.00", "11334.94"],
    claims("make", "yes"),
  ),
  // o. Every field at its least: Kc is exactly 0.000001 and shows 0.00.
  least: contrast(
    {
      annualDemand: "1",
      dailyUsage: "0.01",
      carryingRate: "0.01",
      setupCost: "0.01",
      makeUnitCost: "0.01",
      dailyOutput: "0.02",
      orderCost: "0.01",
      buyUnitPrice: "0.01",
    },
    ["0.00", "200.00", "10000.00", "100.00", "50.00", "0.01", "0.00", "0.01", "0.01"],
    ["0.00", "141.42", "141.42", "70.71", "0.01", "0.00", "0.01", "0.01"],
    claims("make", "no"),
  ),
  // x3. p 10.01, just above the daily usage: allowed, with a very long lot.
  justAboveUsage: contrast(
    { dailyOutput: "10.01" },
    ["0.60", "84895.23", "8481.04", "84.81", "42.41", "0.04", "50.89", "10800.00", "10850.89"],
    sampleBuy,
    claims("make", "no"),
  ),
  // w. The widest quantity: making's lot, 21 characters grouped.
  widestLot: contrast(
    {
      annualDemand: "9999999",
      dailyUsage: "999999.98",
      carryingRate: "0.01",
      setupCost: max,
      makeUnitCost: "0.01",
      dailyOutput: max,
      orderCost: max,
      buyUnitPrice: max,
    },
    [
      "0.00",
      "44721356866714.19",
      "44721357.31",
      "447213.57",
      "223606.79",
      "0.00",
      "0.45",
      "99999.99",
      "100000.44",
    ],
    [
      "100.00",
      "447213.57",
      "447213.57",
      "223606.79",
      "22.36",
      "44721356.87",
      "9999998900000.01",
      "10000043621356.88",
    ],
    claims("make", "no"),
  ),
  // w2. The widest amount: buying's total, 21 characters grouped.
  widestCost: contrast(
    {
      annualDemand: "9999999",
      dailyUsage: "0.01",
      carryingRate: "100",
      setupCost: max,
      makeUnitCost: max,
      dailyOutput: max,
      orderCost: max,
      buyUnitPrice: max,
    },
    [
      max,
      "4472.14",
      "0.00",
      "4472.14",
      "2236.07",
      "2236.07",
      "4472135664.31",
      "9999998900000.01",
      "10004471035664.32",
    ],
    [
      max,
      "4472.14",
      "4472.14",
      "2236.07",
      "2236.07",
      "4472135686.67",
      "9999998900000.01",
      "10004471035686.68",
    ],
    claims("make", "no"),
  ),
  // w3. The widest delivery days and buying's widest lot.
  widestDays: contrast(
    {
      annualDemand: "9999999",
      dailyUsage: "0.01",
      carryingRate: "0.01",
      setupCost: max,
      makeUnitCost: "0.01",
      dailyOutput: "0.02",
      orderCost: max,
      buyUnitPrice: "0.01",
    },
    [
      "0.00",
      "6324554972.49",
      "316227748624.31",
      "3162277486.24",
      "1581138743.12",
      "0.00",
      "3162.28",
      "99999.99",
      "103162.27",
    ],
    [
      "0.00",
      "4472135709.03",
      "4472135709.03",
      "2236067854.52",
      "0.00",
      "4472.14",
      "99999.99",
      "104472.13",
    ],
    claims("make", "no"),
  ),
};
