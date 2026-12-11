// MA-20 (FAMA-49, D1142): the economic order quantity and reorder point. A demand of 3,600 units a
// year, 200 per order and 4 per unit a year to hold give Q* = √(2 × 3,600 × 200 / 4) = 600 exactly,
// so ordering and holding both cost 1,200; 30 units of safety stock add 120, a total of 2,520. Over
// 360 working days with a 5-day lead time the reorder point is 3,600 × 5 / 360 + 30 = 80. A custom
// order of 400 costs 1,800 + 800 + 120 = 2,720, 200 more. Own data in the style of textbook
// examples; every expected value is a hand-calculated constant checked by an exact-fraction
// script, never computed by the system under test (D841).
import type {
  EconomicOrderQuantitySampleInputs,
  EconomicOrderQuantityScenario,
} from "./economic-order-quantity-types.ts";

export const ma20Inputs: EconomicOrderQuantitySampleInputs = {
  demand: "3600",
  orderCost: "200.00",
  holdingCost: "4.00",
  workingDays: "360",
  leadDays: "5",
  safetyStock: "30",
  customQuantity: "400",
};

/** The sample with some inputs changed; the contrasts are written this way. */
export const withMa20 = (
  changes: Partial<EconomicOrderQuantitySampleInputs>,
): EconomicOrderQuantitySampleInputs => ({ ...ma20Inputs, ...changes });

export const ma20EconomicOrderQuantity: EconomicOrderQuantityScenario = {
  id: "MA-20",
  title: "经济订货量与再订货点 / Economic order quantity and reorder point",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["7 Budgeting"] },
    { book: "cpa-caiwu-chengben", chapters: ["营运资本管理"] },
  ],
  inputs: ma20Inputs,
  expected: {
    status: "ok",
    star: "600.00",
    candidates: ["600"],
    quantity: "600",
    orders: "6.00",
    // 3,600 × 200 / 600 and 600 × 4 / 2.
    orderingCost: "1200.00",
    holdingCost: "1200.00",
    safetyStockCost: "120.00",
    total: "2520.00",
    leadDemand: "50.00",
    reorderPoint: "80",
    // 3,600 × 200 / 400 = 1,800 and 400 × 4 / 2 = 800, plus 120.
    custom: { orderingCost: "1800.00", holdingCost: "800.00", total: "2720.00", extra: "200.00" },
  },
};

/** Case 12: D, K and Qu out of range, H left empty. */
export const ma20FieldErrors = withMa20({
  demand: "0",
  orderCost: "0",
  holdingCost: "",
  customQuantity: "0",
});
/** Case 12′: a lead time longer than the working year. */
export const ma20LeadTooLong = withMa20({ workingDays: "5", leadDays: "6" });
