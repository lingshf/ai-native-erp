// MA-22 (FAMA-53, D1174): the task book's contrasts with W ≤ 0, so no break-even or target
// figures: break-even for each F and W sign (5, 6, 12, 14), the target out of reach or equal to
// break-even (13, 15, 16) and the widest W and highest profit (17). Every key by hand (D841);
// ma22Contrasts joins them to the other cases.
import type {
  SalesMixContrast,
  SalesMixExpectation,
  SalesMixSampleClaims,
  SalesMixSampleInputs,
} from "./sales-mix-types.ts";
import {
  withMa22Expected,
  withMa22Product,
  MA22_MAX_AMOUNT,
  MA22_MAX_UNIT,
  ma22NegativeC,
} from "./ma22-sales-mix.ts";

/** W ≤ 0: margins and W, S as given, and no ratio, break-even or target. */
function noBreakEven(
  margins: readonly string[],
  compositeMargin: string,
  compositePrice: string,
  claims: Partial<SalesMixSampleClaims>,
): SalesMixExpectation {
  return withMa22Expected(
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

export const ma22LossContrasts = {
  // 5. W = 80 + 90 − 180 = −10.00: the more is sold, the bigger the loss.
  growingLoss: {
    inputs: growing("147000.00", "49000.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "growingLoss",
      target: "unreachable",
    }),
  },
  // 6. W = 80 + 90 − 170 = 0.00: the loss is F at any volume.
  flatLoss: {
    inputs: flat("147000.00", "49000.00"),
    expected: noBreakEven(flatFigures, "0.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "flatLoss",
      target: "unreachable",
    }),
  },
  // 12. Case 6 without fixed costs: profit is 0 at any volume; a target of 49,000 is out of reach.
  everyVolume: {
    inputs: flat("0.00", "49000.00"),
    expected: noBreakEven(flatFigures, "0.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "everyVolume",
      target: "unreachable",
    }),
  },
  // 13. Case 12 with a target of 0: met wherever break-even is.
  everyVolumeZeroTarget: {
    inputs: flat("0.00", "0.00"),
    expected: noBreakEven(flatFigures, "0.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "everyVolume",
      target: "equalsBreakEven",
    }),
  },
  // 14. Case 5 without fixed costs: only selling nothing breaks even.
  onlyAtZero: {
    inputs: growing("0.00", "49000.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "onlyAtZero",
      target: "unreachable",
    }),
  },
  // 15. Case 14 with a target of 0: met only by selling nothing.
  onlyAtZeroZeroTarget: {
    inputs: growing("0.00", "0.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "onlyAtZero",
      target: "equalsBreakEven",
    }),
  },
  // 16. Case 5 with a target of 0: profit is at most −147,000.00, so 0 is out of reach.
  growingLossZeroTarget: {
    inputs: growing("147000.00", "0.00"),
    expected: noBreakEven(growingFigures, "-10.00", "690.00", {
      ...ma22NegativeC,
      breakEven: "growingLoss",
      target: "unreachable",
    }),
  },
  // 17. The widest W ≤ 0: six products given away at a cost of 999,999.99 × 999 each.
  widestLoss: {
    inputs: {
      products: Array.from({ length: 6 }, () => ({
        price: "0.00",
        variableCost: MA22_MAX_UNIT,
        mix: "999",
      })),
      fixedCosts: MA22_MAX_AMOUNT,
      targetProfit: MA22_MAX_AMOUNT,
    },
    expected: noBreakEven(Array(6).fill("-999999.99"), "-5993999940.06", "0.00", {
      breakEven: "growingLoss",
      margins: "someNegative",
      target: "unreachable",
      negativeMarginProducts: [1, 2, 3, 4, 5, 6],
    }),
  },
} as const satisfies Record<string, SalesMixContrast>;
