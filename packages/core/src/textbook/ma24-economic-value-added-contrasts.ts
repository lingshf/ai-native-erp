// MA-24 (FAMA-57, D1213): the task book's contrasts a–m3 and p–r (case n is the field errors in
// ma24-economic-value-added.ts), every key by hand (D841). With the sample they witness all six
// claim combinations: created × profitable (sample), created × notProfitable (d), breakEven ×
// profitable (b), breakEven × notProfitable (e, h), destroyed × profitable (a, i) and destroyed ×
// notProfitable (c).
import type {
  EconomicValueAddedContrast,
  EconomicValueAddedExpectation,
  EconomicValueAddedSampleInputs,
} from "./economic-value-added-types.ts";
import { withMa24Expected as expect, withMa24 } from "./ma24-economic-value-added.ts";

const MAX_AMOUNT = "99999999999.99";
/** Cases h, j, j2, k, m1–m3 and q replace every capital and profit input. */
const bare = (change: Partial<EconomicValueAddedSampleInputs>) =>
  withMa24({
    interest: "0",
    rdAdjust: "0",
    debt: "0",
    construction: "0",
    costRate: "0",
    ...change,
  });
const notProfitable = { profit: "notProfitable" } as const;

export const ma24Contrasts = {
  // a. W 15.00: a profit but value lost, the page's core teaching point.
  profitWithoutValue: {
    inputs: withMa24({ costRate: "15.00" }),
    expected: expect({ charge: "13500000.00", eva: "-1000000.00" }, { value: "destroyed" }),
  },
  // b. C 0, W 12.50: NOPAT exactly covers the charge.
  breakEven: {
    inputs: withMa24({ construction: "0.00", costRate: "12.50" }),
    expected: expect(
      { capital: "100000000.00", charge: "12500000.00", eva: "0.00", roic: "12.50" },
      { value: "breakEven" },
    ),
  },
  // c. NI −1,000,000.00: no profit and value lost.
  loss: {
    inputs: withMa24({ netProfit: "-1000000.00" }),
    expected: expect(
      { nopat: "3500000.00", eva: "-1450000.00", roic: "3.89" },
      { value: "destroyed", ...notProfitable },
    ),
  },
  // d. NI −1,000,000.00, R 20,000,000.00: the add-backs create value without a profit.
  valueWithoutProfit: {
    inputs: withMa24({ netProfit: "-1000000.00", rdAdjust: "20000000.00" }),
    expected: expect(
      { adjustment: "16500000.00", nopat: "15500000.00", eva: "10550000.00", roic: "17.22" },
      notProfitable,
    ),
  },
  // e. NI 0, W 5.00: break even, and NI = 0 is not a profit.
  zeroProfitBreakEven: {
    inputs: withMa24({ netProfit: "0.00", costRate: "5.00" }),
    expected: expect(
      { nopat: "4500000.00", charge: "4500000.00", eva: "0.00", roic: "5.00" },
      { value: "breakEven", ...notProfitable },
    ),
  },
  // f. R 0: only interest is added back.
  noResearch: {
    inputs: withMa24({ rdAdjust: "0.00" }),
    expected: expect({
      adjustment: "1500000.00",
      nopat: "9500000.00",
      eva: "4550000.00",
      roic: "10.56",
    }),
  },
  // g. T 0: the add-backs are whole.
  noTax: {
    inputs: withMa24({ taxRate: "0.00" }),
    expected: expect({
      adjustment: "6000000.00",
      nopat: "14000000.00",
      eva: "9050000.00",
      roic: "15.56",
    }),
  },
  // h. 0.005 → 0.01 twice (half away from zero); ROIC 10.00 ≠ W 5.00 yet EVA is 0.
  halfCents: {
    inputs: bare({
      netProfit: "0",
      interest: "0.01",
      taxRate: "50",
      equity: "0.10",
      costRate: "5",
    }),
    expected: {
      status: "calculated",
      adjustment: "0.01",
      nopat: "0.01",
      capital: "0.10",
      charge: "0.01",
      eva: "0.00",
      roic: "10.00",
      claims: { value: "breakEven", ...notProfitable },
    },
  },
  // i. W 13.89: ROIC shows 13.89 too, yet value is lost.
  shownRoicEqualsRate: {
    inputs: withMa24({ costRate: "13.89" }),
    expected: expect({ charge: "12501000.00", eva: "-1000.00" }, { value: "destroyed" }),
  },
  // j. The widest negative EVA; capital × W needs BigInt.
  widestNegative: {
    inputs: bare({
      netProfit: `-${MAX_AMOUNT}`,
      taxRate: "0",
      equity: MAX_AMOUNT,
      debt: MAX_AMOUNT,
      costRate: "30",
    }),
    expected: {
      status: "calculated",
      adjustment: "0.00",
      nopat: "-99999999999.99",
      capital: "199999999999.98",
      charge: "59999999999.99",
      eva: "-159999999999.98",
      roic: "-50.00",
      claims: { value: "destroyed", ...notProfitable },
    },
  },
  // j2. The widest positive EVA; ROIC is beyond the display range.
  widestPositive: {
    inputs: bare({
      netProfit: MAX_AMOUNT,
      interest: MAX_AMOUNT,
      rdAdjust: MAX_AMOUNT,
      taxRate: "0",
      equity: "0.01",
    }),
    expected: {
      status: "calculated",
      adjustment: "199999999999.98",
      nopat: "299999999999.97",
      capital: "0.01",
      charge: "0.00",
      eva: "299999999999.97",
      roic: null,
      claims: { value: "created", profit: "profitable" },
    },
  },
  // k. ROIC −0.125 → −0.13 (banker's rounding would give −0.12).
  roicHalfAway: {
    inputs: bare({ netProfit: "-1.25", equity: "1000" }),
    expected: smallCapital("-1.25", "1000.00", "-0.13"),
  },
  // m1. ROIC 9,999.99, the widest shown.
  roicWidest: {
    inputs: bare({ netProfit: "9999.99", equity: "100" }),
    expected: smallCapital("9999.99", "100.00", "9999.99"),
  },
  // m2. ROIC 10,000.00 is beyond the display range.
  roicTooHigh: {
    inputs: bare({ netProfit: "10000.00", equity: "100" }),
    expected: smallCapital("10000.00", "100.00", null),
  },
  // m3. ROIC −10,000.00 is beyond the display range.
  roicTooLow: {
    inputs: bare({ netProfit: "-10000.00", equity: "100" }),
    expected: smallCapital("-10000.00", "100.00", null),
  },
  // p. 0.015 → 0.02; ROIC 0.00.
  halfCentUp: {
    inputs: withMa24({ netProfit: "0", interest: "0.03", rdAdjust: "0", taxRate: "50" }),
    expected: expect(
      { adjustment: "0.02", nopat: "0.02", eva: "-4949999.98", roic: "0.00" },
      { value: "destroyed", ...notProfitable },
    ),
  },
  // q. The charge 0.00005 → 0.00 is rounded on its own.
  chargeRoundedAlone: {
    inputs: bare({ netProfit: "0.01", equity: "0.01", costRate: "0.50" }),
    expected: smallCapital("0.01", "0.01", "100.00"),
  },
  // r. ROIC shows 0.00 while NOPAT is positive.
  roicShowsZero: {
    inputs: withMa24({ netProfit: "100", interest: "0.08", rdAdjust: "0", taxRate: "12.50" }),
    expected: expect(
      { adjustment: "0.07", nopat: "100.07", eva: "-4949899.93", roic: "0.00" },
      { value: "destroyed" },
    ),
  },
} as const satisfies Record<string, EconomicValueAddedContrast>;

/** Cases k, m1–m3 and q: no add-backs and a charge of 0.00, so NOPAT = EVA = NI. */
function smallCapital(
  netProfit: string,
  capital: string,
  roic: string | null,
): EconomicValueAddedExpectation {
  const sign = netProfit.startsWith("-") ? -1 : netProfit === "0.00" ? 0 : 1;
  return {
    status: "calculated",
    adjustment: "0.00",
    nopat: netProfit,
    capital,
    charge: "0.00",
    eva: netProfit,
    roic,
    claims:
      sign > 0
        ? { value: "created", profit: "profitable" }
        : { value: "destroyed", profit: "notProfitable" },
  } as const;
}
