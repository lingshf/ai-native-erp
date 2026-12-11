// MA-20 (FAMA-49, D1142): the task book's contrasts 2–11 (case 1 is the sample) with every key by
// hand (D841). Each contrast is the counterexample to some sentence of the claim list or a
// boundary of the rules; the field errors of cases 12 and 12′ live with the sample. Where the task
// book's key results say nothing of the custom quantity, the contrast leaves it out (also the
// `none` comparison).
import type {
  EconomicOrderQuantityContrast,
  EconomicOrderQuantitySampleInputs,
} from "./economic-order-quantity-types.ts";
import { withMa20 } from "./ma20-economic-order-quantity.ts";

/** The sample with some inputs changed and no custom quantity. */
function withoutCustom(changes: Partial<EconomicOrderQuantitySampleInputs>) {
  const { customQuantity: _, ...inputs } = withMa20(changes);
  return inputs;
}

const ZERO = "0.00";
/** Case 6's inputs: Q* = √110, and 10 and 11 cost exactly 21.00 each. */
const tieInputs = { demand: "110", orderCost: "1.00", holdingCost: "2.00", safetyStock: "0" };
/** Case 6's figures, shared by case 10 which only adds a custom quantity of 11. */
const tieShown = {
  status: "ok",
  star: "10.49",
  candidates: ["10", "11"],
  quantity: "10",
  orders: "11.00",
  orderingCost: "11.00",
  holdingCost: "10.00",
  safetyStockCost: ZERO,
  total: "21.00",
  // 110 × 5 / 360 = 1.527…, rounded up to 2.
  leadDemand: "1.53",
  reorderPoint: "2",
} as const;
/** Case 9's inputs: Q 5, whose ordering 0.026 and holding 0.025 both show 0.03. */
const centsInputs = {
  demand: "1",
  orderCost: "0.13",
  holdingCost: "0.01",
  leadDays: "0",
  safetyStock: "0",
} as const;
const centsShown = {
  status: "ok",
  star: "5.10",
  candidates: ["5", "6"],
  quantity: "5",
  orders: "0.20",
  orderingCost: "0.03",
  holdingCost: "0.03",
  safetyStockCost: ZERO,
  // 0.026 + 0.025 = 0.051 rounds once to 0.05; the parts shown add to 0.06.
  total: "0.05",
  leadDemand: ZERO,
  reorderPoint: "0",
} as const;
/** The sample's figures, for the contrasts that change only the custom quantity. */
const sampleShown = {
  status: "ok",
  star: "600.00",
  candidates: ["600"],
  quantity: "600",
  orders: "6.00",
  orderingCost: "1200.00",
  holdingCost: "1200.00",
  safetyStockCost: "120.00",
  total: "2520.00",
  leadDemand: "50.00",
  reorderPoint: "80",
} as const;

export const ma20Contrasts: Record<
  | "neighbours"
  | "belowOne"
  | "noLeadNoSafety"
  | "roundedUp"
  | "tie"
  | "customAtQ"
  | "largest"
  | "largestHolding"
  | "splitCents"
  | "splitCentsAbove"
  | "tieOther"
  | "orderMore",
  EconomicOrderQuantityContrast
> = {
  // 2. Q* = √110.1 = 10.49…, but tc(10) = 21.01 > tc(11) = 21.0090…: Q is 11, not Q* rounded.
  neighbours: {
    inputs: withoutCustom({ demand: "1101", orderCost: "0.10", holdingCost: "2.00" }),
    expected: {
      status: "ok",
      star: "10.49",
      candidates: ["10", "11"],
      quantity: "11",
      orders: "100.09",
      orderingCost: "10.01",
      holdingCost: "11.00",
      safetyStockCost: "60.00",
      total: "81.01",
      // 1,101 × 5 / 360 = 15.29…, rounded up to 16, plus 30.
      leadDemand: "15.29",
      reorderPoint: "46",
    },
  },
  // 3. 2DK = 0.02 < H = 999: less than one unit, so one is ordered.
  belowOne: {
    inputs: withoutCustom({
      demand: "1",
      orderCost: "0.01",
      holdingCost: "999.00",
      leadDays: "0",
      safetyStock: "0",
    }),
    expected: {
      status: "ok",
      star: ZERO,
      candidates: ["1"],
      quantity: "1",
      orders: "1.00",
      orderingCost: "0.01",
      holdingCost: "499.50",
      safetyStockCost: ZERO,
      total: "499.51",
      leadDemand: ZERO,
      reorderPoint: "0",
    },
  },
  // 4. No lead time and no safety stock: the reorder point is zero.
  noLeadNoSafety: {
    inputs: withoutCustom({ leadDays: "0", safetyStock: "0" }),
    expected: {
      ...sampleShown,
      safetyStockCost: ZERO,
      total: "2400.00",
      leadDemand: ZERO,
      reorderPoint: "0",
    },
  },
  // 5. Q* = √100,000 = 316.22…: tc(316) = 1,264.911… < tc(317) = 1,264.914…; 7,000 / 365 = 19.17….
  roundedUp: {
    inputs: withoutCustom({ demand: "1000", workingDays: "365", leadDays: "7", safetyStock: "0" }),
    expected: {
      status: "ok",
      star: "316.23",
      candidates: ["316", "317"],
      quantity: "316",
      orders: "3.16",
      orderingCost: "632.91",
      holdingCost: "632.00",
      safetyStockCost: ZERO,
      total: "1264.91",
      leadDemand: "19.18",
      reorderPoint: "20",
    },
  },
  // 6. 2DK = 220 = 10 × 11 × 2: the neighbours tie and the smaller is taken.
  tie: { inputs: withoutCustom(tieInputs), expected: tieShown },
  // 7. The custom quantity is Q itself.
  customAtQ: {
    inputs: withMa20({ customQuantity: "600" }),
    expected: {
      ...sampleShown,
      custom: { orderingCost: "1200.00", holdingCost: "1200.00", total: "2520.00", extra: ZERO },
    },
  },
  // 8. Every count and cost at its limit: 2DK passes 2⁵³ cents; the longest figures at 390 px.
  largest: {
    inputs: withoutCustom({
      demand: "999999999",
      orderCost: "999999999.99",
      holdingCost: "0.01",
      workingDays: "366",
      leadDays: "365",
      safetyStock: "999999999",
    }),
    expected: {
      status: "ok",
      star: "14142135616.59",
      candidates: ["14142135616", "14142135617"],
      quantity: "14142135617",
      orders: "0.07",
      orderingCost: "70710678.08",
      holdingCost: "70710678.09",
      safetyStockCost: "9999999.99",
      total: "151421356.16",
      // 999,999,999 × 365 / 366 = 997,267,758.57…, rounded up, plus 999,999,999.
      leadDemand: "997267758.57",
      reorderPoint: "1997267758",
    },
  },
  // 8b. The other end: the largest holding cost and the smallest order cost.
  largestHolding: {
    inputs: withoutCustom({
      demand: "999999999",
      orderCost: "0.01",
      holdingCost: "999999999.99",
      workingDays: "366",
      leadDays: "0",
      safetyStock: "0",
    }),
    expected: {
      status: "ok",
      star: "0.14",
      candidates: ["1"],
      quantity: "1",
      orders: "999999999.00",
      orderingCost: "9999999.99",
      holdingCost: "500000000.00",
      safetyStockCost: ZERO,
      total: "509999999.99",
      leadDemand: ZERO,
      reorderPoint: "0",
    },
  },
  // 9. Qu 4: 0.0325 + 0.02 = 0.0525 also rounds to 0.05, so it costs the same to the cent.
  splitCents: {
    inputs: withMa20({ ...centsInputs, customQuantity: "4" }),
    expected: {
      ...centsShown,
      custom: { orderingCost: "0.03", holdingCost: "0.02", total: "0.05", extra: ZERO },
    },
  },
  // 9b. Qu 6, the other side: 0.0216… + 0.03 = 0.0516… rounds to 0.05.
  splitCentsAbove: {
    inputs: withMa20({ ...centsInputs, customQuantity: "6" }),
    expected: {
      ...centsShown,
      custom: { orderingCost: "0.02", holdingCost: "0.03", total: "0.05", extra: ZERO },
    },
  },
  // 10. Case 6 with Qu 11, the other tied neighbour: exactly the same cost.
  tieOther: {
    inputs: withMa20({ ...tieInputs, customQuantity: "11" }),
    expected: {
      ...tieShown,
      custom: { orderingCost: "10.00", holdingCost: "11.00", total: "21.00", extra: ZERO },
    },
  },
  // 11. Qu 900 costs 800 + 1,800 + 120 = 2,720, as much more as ordering 400.
  orderMore: {
    inputs: withMa20({ customQuantity: "900" }),
    expected: {
      ...sampleShown,
      custom: { orderingCost: "800.00", holdingCost: "1800.00", total: "2720.00", extra: "200.00" },
    },
  },
};
