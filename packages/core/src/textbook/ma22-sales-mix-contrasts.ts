// MA-22 (FAMA-53, D1174): the task book's contrasts 2–9 and 11–17 (case 1 is the sample, case 10
// the field errors beside it), every key by hand (D841). Each is the counterexample to some claim
// value: the mix (2), the margins (3, 4), break-even for W ≤ 0 (5, 6, 12–17), no fixed costs (7),
// the target (8, 9, 13, 15, 16) and the widest results (11, 17).
import type {
  SalesMixContrast,
  SalesMixExpectation,
  SalesMixSampleClaims,
  SalesMixSampleInputs,
} from "./sales-mix-types.ts";
import { ma22Inputs, ma22SalesMix, withMa22Product } from "./ma22-sales-mix.ts";

const sample = ma22SalesMix.expected;
const MAX_UNIT = "999999.99";
const MAX_AMOUNT = "999999999.99";

/** A result with the sample's figures unless given; claims default to the sample's. */
function expected(
  figures: Partial<Omit<SalesMixExpectation, "claims">>,
  claims: Partial<SalesMixSampleClaims> = {},
): SalesMixExpectation {
  return { ...sample, ...figures, claims: { ...sample.claims, ...claims } };
}

/** W ≤ 0: margins and W, S as given, and no ratio, break-even or target. */
function noBreakEven(
  margins: readonly string[],
  compositeMargin: string,
  compositePrice: string,
  claims: Partial<SalesMixSampleClaims>,
): SalesMixExpectation {
  return expected(
    { margins, compositeMargin, compositePrice, ratio: null, breakEven: null, target: null },
    { ratio: "notApplicable", ...claims },
  );
}

/** Case 5's inputs (C's variable cost 86.00, W = −10.00) with F and T as given. */
const growing = (fixedCosts: string, targetProfit: string | null): SalesMixSampleInputs => ({
  ...withMa22Product(3, { variableCost: "86.00" }),
  fixedCosts,
  targetProfit,
});
/** Case 6's inputs (C's variable cost 84.00, W = 0.00) with F and T as given. */
const flat = (fixedCosts: string, targetProfit: string | null): SalesMixSampleInputs => ({
  ...withMa22Product(3, { variableCost: "84.00" }),
  fixedCosts,
  targetProfit,
});
const growingFigures = ["40.00", "30.00", "-36.00"] as const;
const flatFigures = ["40.00", "30.00", "-34.00"] as const;
const negativeC = { margins: "someNegative", negativeMarginProducts: [3] } as const;

export const ma22Contrasts = {
  // 2. Mix 5 : 3 : 2: W 320, S 840, Q = 459.375; revenue 147,000 × 840 / 320 = 385,875.00, where
  // the shown units would give 2,296.88 × 100 + 1,378.13 × 80 + 918.75 × 50 = 385,875.90.
  mix: {
    inputs: {
      ...ma22Inputs,
      products: [
        { price: "100.00", variableCost: "60.00", mix: "5" },
        { price: "80.00", variableCost: "50.00", mix: "3" },
        { price: "50.00", variableCost: "35.00", mix: "2" },
      ],
    },
    expected: expected({
      compositeMargin: "320.00",
      compositePrice: "840.00",
      ratio: "38.10",
      breakEven: {
        composite: "459.38",
        units: ["2296.88", "1378.13", "918.75"],
        revenue: "385875.00",
      },
      target: {
        composite: "612.50",
        units: ["3062.50", "1837.50", "1225.00"],
        revenue: "514500.00",
      },
    }),
  },
  // 3. C sells at 30.00: cm −5.00, W 145, S 590.
  negativeMargin: {
    inputs: withMa22Product(3, { price: "30.00" }),
    expected: expected(
      {
        margins: ["40.00", "30.00", "-5.00"],
        compositeMargin: "145.00",
        compositePrice: "590.00",
        ratio: "24.58",
        breakEven: {
          composite: "1013.79",
          units: ["2027.59", "3041.38", "5068.97"],
          revenue: "598137.93",
        },
        target: {
          composite: "1351.72",
          units: ["2703.45", "4055.17", "6758.62"],
          revenue: "797517.24",
        },
      },
      negativeC,
    ),
  },
  // 4. C costs 50.00: cm 0, W 170.
  zeroMargin: {
    inputs: withMa22Product(3, { variableCost: "50.00" }),
    expected: expected(
      {
        margins: ["40.00", "30.00", "0.00"],
        compositeMargin: "170.00",
        ratio: "24.64",
        breakEven: {
          composite: "864.71",
          units: ["1729.41", "2594.12", "4323.53"],
          revenue: "596647.06",
        },
        target: {
          composite: "1152.94",
          units: ["2305.88", "3458.82", "5764.71"],
          revenue: "795529.41",
        },
      },
      { margins: "someZero", zeroMarginProducts: [3] },
    ),
  },
  // 5. W = 80 + 90 − 180 = −10.00: the more is sold, the bigger the loss.
  growingLoss: {
    inputs: growing("147000.00", "49000.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...negativeC,
      breakEven: "growingLoss",
      target: "unreachable",
    }),
  },
  // 6. W = 80 + 90 − 170 = 0.00: the loss is F at any volume.
  flatLoss: {
    inputs: flat("147000.00", "49000.00"),
    expected: noBreakEven(flatFigures, "0.00", "690.00", {
      ...negativeC,
      breakEven: "flatLoss",
      target: "unreachable",
    }),
  },
  // 7. No fixed costs: break-even at 0; the target needs 49,000 / 245 = 200 mix units.
  zeroFixed: {
    inputs: { ...ma22Inputs, fixedCosts: "0.00" },
    expected: expected(
      {
        breakEven: { composite: "0.00", units: ["0.00", "0.00", "0.00"], revenue: "0.00" },
        target: {
          composite: "200.00",
          units: ["400.00", "600.00", "1000.00"],
          revenue: "138000.00",
        },
      },
      { breakEven: "zeroFixed" },
    ),
  },
  // 8. No target profit.
  notEntered: {
    inputs: { ...ma22Inputs, targetProfit: null },
    expected: expected({ target: null }, { target: "notEntered" }),
  },
  // 9. A target of 0 is entered, and equals break-even.
  zeroTarget: {
    inputs: { ...ma22Inputs, targetProfit: "0.00" },
    expected: expected({ target: sample.breakEven }),
  },
  // 11. The widest result: W = 0.01 and S = 5,992,999,930.09, so the ratio shows 0.00%.
  widest: {
    inputs: {
      products: [
        { price: MAX_UNIT, variableCost: "999999.98", mix: "999" },
        { price: "999999.98", variableCost: MAX_UNIT, mix: "998" },
        ...Array.from({ length: 4 }, () => ({
          price: MAX_UNIT,
          variableCost: MAX_UNIT,
          mix: "999",
        })),
      ],
      fixedCosts: MAX_AMOUNT,
      targetProfit: MAX_AMOUNT,
    },
    expected: expected(
      {
        margins: ["0.01", "-0.01", "0.00", "0.00", "0.00", "0.00"],
        compositeMargin: "0.01",
        compositePrice: "5992999930.09",
        ratio: "0.00",
        breakEven: {
          composite: "99999999999.00",
          units: ["99899999999001.00", "99799999999002.00", ...Array(4).fill("99899999999001.00")],
          revenue: "599299993003007000069.91",
        },
        target: {
          composite: "199999999998.00",
          units: [
            "199799999998002.00",
            "199599999998004.00",
            ...Array(4).fill("199799999998002.00"),
          ],
          revenue: "1198599986006014000139.82",
        },
      },
      {
        margins: "someNegative",
        ratio: "roundsToZero",
        zeroMarginProducts: [3, 4, 5, 6],
        negativeMarginProducts: [2],
      },
    ),
  },
  // 12. Case 6 without fixed costs: profit is 0 at any volume; a target of 49,000 is out of reach.
  everyVolume: {
    inputs: flat("0.00", "49000.00"),
    expected: noBreakEven(flatFigures, "0.00", "690.00", {
      ...negativeC,
      breakEven: "everyVolume",
      target: "unreachable",
    }),
  },
  // 13. Case 12 with a target of 0: met wherever break-even is.
  everyVolumeZeroTarget: {
    inputs: flat("0.00", "0.00"),
    expected: noBreakEven(flatFigures, "0.00", "690.00", {
      ...negativeC,
      breakEven: "everyVolume",
      target: "equalsBreakEven",
    }),
  },
  // 14. Case 5 without fixed costs: only selling nothing breaks even.
  onlyAtZero: {
    inputs: growing("0.00", "49000.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...negativeC,
      breakEven: "onlyAtZero",
      target: "unreachable",
    }),
  },
  // 15. Case 14 with a target of 0: met only by selling nothing.
  onlyAtZeroZeroTarget: {
    inputs: growing("0.00", "0.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...negativeC,
      breakEven: "onlyAtZero",
      target: "equalsBreakEven",
    }),
  },
  // 16. Case 5 with a target of 0: profit is at most −147,000.00, so 0 is out of reach.
  growingLossZeroTarget: {
    inputs: growing("147000.00", "0.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...negativeC,
      breakEven: "growingLoss",
      target: "unreachable",
    }),
  },
  // 17. The widest W ≤ 0: six products given away at a cost of 999,999.99 × 999 each.
  widestLoss: {
    inputs: {
      products: Array.from({ length: 6 }, () => ({
        price: "0.00",
        variableCost: MAX_UNIT,
        mix: "999",
      })),
      fixedCosts: MAX_AMOUNT,
      targetProfit: MAX_AMOUNT,
    },
    expected: noBreakEven(Array(6).fill("-999999.99"), "-5993999940.06", "0.00", {
      breakEven: "growingLoss",
      margins: "someNegative",
      target: "unreachable",
      negativeMarginProducts: [1, 2, 3, 4, 5, 6],
    }),
  },
} as const satisfies Record<string, SalesMixContrast>;
