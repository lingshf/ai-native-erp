// MA-14 (FAMA-27, D1017): two profit centres, one selling a part to the other. The price set
// between them divides the profit, but the company's gain from the transfer does not depend on it;
// a full-cost-plus price above the buyer's outside price makes the buyer refuse a transfer that is
// good for the company. Own data in the style of textbook examples; every expected value is a
// hand-calculated constant, never computed by the system under test (D841).
import type {
  TransferMethodExpectation,
  TransferPricingContrast,
  TransferPricingExpectation,
  TransferPricingSampleInputs,
  TransferPricingScenario,
} from "./transfer-pricing-types.ts";

const divisions: TransferPricingSampleInputs = {
  quantity: "10000",
  idleCapacity: "6000",
  marketPrice: "50.00",
  variableCost: "30.00",
  fixedCostPerUnit: "12.00",
  markupRate: "25.00",
  buyerOutsidePrice: "50.00",
};

type Effect = TransferMethodExpectation["sellerEffect"];
type Change = readonly [string, Effect];
const gain = (value: string): Change => [value, "gain"];
const loss = (value: string): Change => [value, "loss"];
const zero: Change = ["0.00", "zero"];
/** One price's row: the price, each side's change, who accepts, and goal incongruence. */
const method = (
  price: string,
  [sellerGain, sellerEffect]: Change,
  [buyerGain, buyerEffect]: Change,
  [sellerAccepts, buyerAccepts]: readonly [boolean, boolean],
  goalConflict = false,
): TransferMethodExpectation => ({
  price,
  sellerGain,
  sellerEffect,
  buyerGain,
  buyerEffect,
  sellerAccepts,
  buyerAccepts,
  transfers: sellerAccepts && buyerAccepts,
  goalConflict,
});
const both = [true, true] as const;
const sellerOnly = [true, false] as const;
/** Units given up, the opportunity cost per unit, lowest and highest price, the company's gain. */
const range = (
  [displacedUnits, opportunityCostPerUnit]: readonly [string, string],
  [minimumPrice, maximumPrice, exists]: readonly [string, string, boolean],
  [companyGain, companyEffect]: Change,
): TransferPricingExpectation["range"] => ({
  displacedUnits,
  opportunityCostPerUnit,
  minimumPrice,
  maximumPrice,
  exists,
  companyGain,
  companyEffect,
});

// 10,000 − 6,000 = 4,000 outside sales given up at 50 − 30 = 20 each: 80,000 / 10,000 = 8.00 a
// unit. Lowest 30 + 8 = 38.00, highest 50.00; the company gains 10,000 × (50 − 38) = 120,000.
const sampleRange = range(["4000", "8.00"], ["38.00", "50.00", true], gain("120000.00"));
// Market 50: seller 500,000 − 300,000 − 80,000 = +120,000; buyer 10,000 × (50 − 50) = 0.
const sampleMarket = method("50.00", gain("120000.00"), zero, both);
// Middle (38 + 50) / 2 = 44: seller 440,000 − 380,000 = +60,000; buyer 10,000 × 6 = +60,000.
const sampleNegotiated = method("44.00", gain("60000.00"), gain("60000.00"), both);

export const ma14TransferPricing: TransferPricingScenario = {
  id: "MA-14",
  title: "两个利润中心之间的转移定价 / Transfer pricing between two profit centres",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-ma", chapters: ["9 Responsibility Accounting and Decentralization"] },
    { book: "renda-guanli", chapters: ["责任会计"] },
    { book: "cpa-caiwu-chengben", chapters: ["责任会计", "业绩评价"] },
  ],
  inputs: divisions,
  // Cost-plus (30 + 12) × 1.25 = 52.50 > 50.00: seller 525,000 − 380,000 = +145,000, buyer
  // 10,000 × (50 − 52.50) = −25,000. The buyer refuses a transfer worth 120,000 to the company.
  expected: {
    range: sampleRange,
    market: sampleMarket,
    costPlus: method("52.50", gain("145000.00"), loss("-25000.00"), sellerOnly, true),
    negotiated: sampleNegotiated,
  },
};

/** One unit, all within idle capacity, at market 50, variable cost 30 and outside price 50. */
const oneUnit: TransferPricingSampleInputs = {
  ...divisions,
  quantity: "1",
  idleCapacity: "1",
  fixedCostPerUnit: "10.00",
};
const oneUnitRange = range(["0", "0.00"], ["30.00", "50.00", true], gain("20.00"));
const oneUnitMarket = method("50.00", gain("20.00"), zero, both);
const oneUnitNegotiated = method("40.00", gain("10.00"), gain("10.00"), both);

/** The task book's contrast cases 1–8 with 7b (D1017). */
export const ma14Contrasts = {
  // 1. Idle capacity 10,000: nothing given up, lowest 30.00, company 10,000 × 20 = +200,000.
  // Market +200,000 / 0; cost-plus 525,000 − 300,000 = +225,000 / −25,000; middle 40: +100,000 each.
  idleEnough: {
    inputs: { ...divisions, idleCapacity: "10000" },
    expected: {
      range: range(["0", "0.00"], ["30.00", "50.00", true], gain("200000.00")),
      market: method("50.00", gain("200000.00"), zero, both),
      costPlus: method("52.50", gain("225000.00"), loss("-25000.00"), sellerOnly, true),
      negotiated: method("40.00", gain("100000.00"), gain("100000.00"), both),
    },
  },
  // 2. No idle capacity: 10,000 given up at 20, lowest 50.00 = highest; the company gains 0.
  // Cost-plus +25,000 / −25,000 is refused, but with nothing to gain that is no conflict.
  noIdle: {
    inputs: { ...divisions, idleCapacity: "0" },
    expected: {
      range: range(["10000", "20.00"], ["50.00", "50.00", true], zero),
      market: method("50.00", zero, zero, both),
      costPlus: method("52.50", gain("25000.00"), loss("-25000.00"), sellerOnly),
      negotiated: method("50.00", zero, zero, both),
    },
  },
  // 3. As 2 with an outside price of 45: lowest 50.00 > highest 45.00, company 10,000 × −5.
  // Market: seller 0, buyer 10,000 × (45 − 50) = −50,000; cost-plus +25,000 / −75,000. No middle.
  noRange: {
    inputs: { ...divisions, idleCapacity: "0", buyerOutsidePrice: "45.00" },
    expected: {
      range: range(["10000", "20.00"], ["50.00", "45.00", false], loss("-50000.00")),
      market: method("50.00", zero, loss("-50000.00"), sellerOnly),
      costPlus: method("52.50", gain("25000.00"), loss("-75000.00"), sellerOnly),
      negotiated: null,
    },
  },
  // 4. Markup 10 %: 42 × 1.10 = 46.20, inside the range: seller 462,000 − 380,000 = +82,000,
  // buyer 10,000 × 3.80 = +38,000; both accept.
  lowMarkup: {
    inputs: { ...divisions, markupRate: "10.00" },
    expected: {
      range: sampleRange,
      market: sampleMarket,
      costPlus: method("46.20", gain("82000.00"), gain("38000.00"), both),
      negotiated: sampleNegotiated,
    },
  },
  // 5. Variable cost 55 above the market price, no idle capacity: nothing is lost on outside sales
  // (opportunity cost 0, not negative), lowest 55.00 > 50.00, company 10,000 × −5 = −50,000.
  // Market: seller 500,000 − 550,000 = −50,000 refuses. Cost-plus 67 × 1.25 = 83.75: +287,500 /
  // 10,000 × (50 − 83.75) = −337,500.
  sellerLoss: {
    inputs: { ...divisions, variableCost: "55.00", idleCapacity: "0" },
    expected: {
      range: range(["10000", "0.00"], ["55.00", "50.00", false], loss("-50000.00")),
      market: method("50.00", loss("-50000.00"), zero, [false, true]),
      costPlus: method("83.75", gain("287500.00"), loss("-337500.00"), sellerOnly),
      negotiated: null,
    },
  },
  // 6. Three units, two idle: one given up at 20, so 20/3 = 6.666… → 6.67 a unit; lowest 110/3 =
  // 36.666… → 36.67; middle 130/3 = 43.333… → 43.33; company 150 − 110 = 40. Middle: seller
  // 130 − 110 = 20, buyer 150 − 130 = 20 exactly (43.33 × 3 = 129.99 would give 19.99).
  // Market: 150 − 90 − 20 = +40 / 0; cost-plus 157.50 − 110 = +47.50 / 3 × −2.50 = −7.50.
  oneThird: {
    inputs: { ...divisions, quantity: "3", idleCapacity: "2" },
    expected: {
      range: range(["1", "6.67"], ["36.67", "50.00", true], gain("40.00")),
      market: method("50.00", gain("40.00"), zero, both),
      costPlus: method("52.50", gain("47.50"), loss("-7.50"), sellerOnly, true),
      negotiated: method("43.33", gain("20.00"), gain("20.00"), both),
    },
  },
  // 7. One unit, markup 25.01 %: 40 × 1.2501 = 50.004 → 50.00; buyer 50 − 50.004 = −0.004 shows
  // "0.00" yet is a loss, so the buyer refuses; seller 20.004 → 20.00. A conflict.
  hiddenLoss: {
    inputs: { ...oneUnit, markupRate: "25.01" },
    expected: {
      range: oneUnitRange,
      market: oneUnitMarket,
      costPlus: method("50.00", gain("20.00"), loss("0.00"), sellerOnly, true),
      negotiated: oneUnitNegotiated,
    },
  },
  // 7b. Markup 24.99 %: 40 × 1.2499 = 49.996 → 50.00; buyer +0.004 shows "0.00" yet gains, so
  // accepts; seller 19.996 → 20.00. The transfer goes ahead.
  hiddenGain: {
    inputs: { ...oneUnit, markupRate: "24.99" },
    expected: {
      range: oneUnitRange,
      market: oneUnitMarket,
      costPlus: method("50.00", gain("20.00"), gain("0.00"), both),
      negotiated: oneUnitNegotiated,
    },
  },
  // 8. One unit at variable cost 10.01, market 20, outside price 15, markup 50 %: lowest 10.01,
  // company +4.99. Market: +9.99 / −5.00, refused. Cost-plus 15.015 → 15.02: seller 5.005 → 5.01,
  // buyer −0.015 → −0.02, refused. Middle 12.505 → 12.51: 2.495 → 2.50 each, 5.00 shown in all
  // against the shown company 4.99, by rounding alone.
  halfCent: {
    inputs: {
      quantity: "1",
      idleCapacity: "1",
      marketPrice: "20.00",
      variableCost: "10.01",
      fixedCostPerUnit: "0.00",
      markupRate: "50.00",
      buyerOutsidePrice: "15.00",
    },
    expected: {
      range: range(["0", "0.00"], ["10.01", "15.00", true], gain("4.99")),
      market: method("20.00", gain("9.99"), loss("-5.00"), sellerOnly, true),
      costPlus: method("15.02", gain("5.01"), loss("-0.02"), sellerOnly, true),
      negotiated: method("12.51", gain("2.50"), gain("2.50"), both),
    },
  },
} as const satisfies Record<string, TransferPricingContrast>;
