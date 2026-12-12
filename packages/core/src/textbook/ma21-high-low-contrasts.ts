// MA-21 (FAMA-51, D1166): the task book's contrasts 2–19 but 11 (case 1 is the sample, case 11
// the tie beside it), every key by hand (D841). Each is the counterexample to some claim value:
// the cost extremes (2, 5, 6), the forecast's range (3, 4, 12), b's sign (5, 6, 17, 18), a's sign
// (7, 8, 10, 19), rounding once (9, 13), the widest results (14, 15) and all costs zero (16).
import type {
  HighLowContrast,
  HighLowExpectation,
  HighLowSampleClaims,
  HighLowSampleInputs,
} from "./high-low-types.ts";
import { ma21HighLow, ma21Inputs, withMa21Cell } from "./ma21-high-low.ts";

const sample = ma21HighLow.expected;
const MAX = "999999999";

/** A result with the sample's points unless given; claims default to the sample's. */
function expected(
  figures: Partial<Omit<HighLowExpectation, "claims">>,
  claims: Partial<HighLowSampleClaims> = {},
): HighLowExpectation {
  return { ...sample, ...figures, claims: { ...sample.claims, ...claims } };
}

/** Only two periods and no forecast unless given. */
function twoPeriods(
  low: readonly [string, string],
  high: readonly [string, string],
  forecast: string | null = null,
): HighLowSampleInputs {
  const rows = [low, high].map(([activity, cost]) => ({ activity, cost }));
  return { rows, forecast };
}

/** The two points of `twoPeriods`, rows 1 and 2. */
function points(low: readonly [string, string], high: readonly [string, string]) {
  return {
    low: { row: 1, activity: low[0], cost: low[1] },
    high: { row: 2, activity: high[0], cost: high[1] },
  };
}

const withSampleLow = (cost: string) => ({ ...sample.low, cost });

export const ma21Contrasts = {
  // 2. Period 5 now costs most, but period 4 is still the highest activity.
  costPeak: {
    inputs: withMa21Cell(5, { cost: "21500.00" }),
    expected: expected({}, { extremes: "different" }),
  },
  // 3. 6,300 + 2.1 × 8,000 = 23,100.00, above 7,000 hours.
  outsideRange: {
    inputs: { ...ma21Inputs, forecast: "8000" },
    expected: expected({ forecastCost: "23100.00" }, { prediction: "outsideRange" }),
  },
  // 4. No forecast activity.
  notEntered: {
    inputs: { ...ma21Inputs, forecast: null },
    expected: expected({ forecastCost: null }, { prediction: "notEntered" }),
  },
  // 5. Both points cost 21,000: b = 0 and a = 21,000; period 1 now costs least.
  flat: {
    inputs: withMa21Cell(3, { cost: "21000.00" }),
    expected: expected(
      {
        low: withSampleLow("21000.00"),
        variableRate: "0.0000",
        fixedCost: "21000.00",
        forecastCost: "21000.00",
      },
      { variable: "zero", extremes: "different" },
    ),
  },
  // 6. b = −1,000 / 4,000; a = 21,000 + 1,750; y0 = 22,750 − 1,625.
  negativeRate: {
    inputs: withMa21Cell(3, { cost: "22000.00" }),
    expected: expected(
      {
        low: withSampleLow("22000.00"),
        variableRate: "-0.2500",
        fixedCost: "22750.00",
        forecastCost: "21125.00",
      },
      { variable: "negative", extremes: "different" },
    ),
  },
  // 7. b = 18,000 / 4,000 = 4.5; a = 21,000 − 31,500; y0 = −10,500 + 29,250.
  negativeFixed: {
    inputs: withMa21Cell(3, { cost: "3000.00" }),
    expected: expected(
      {
        low: withSampleLow("3000.00"),
        variableRate: "4.5000",
        fixedCost: "-10500.00",
        forecastCost: "18750.00",
      },
      { fixed: "negative" },
    ),
  },
  // 8. b = 12,000 / 4,000 = 3; a = 21,000 − 21,000; y0 = 3 × 6,500.
  zeroFixed: {
    inputs: withMa21Cell(3, { cost: "9000.00" }),
    expected: expected(
      {
        low: withSampleLow("9000.00"),
        variableRate: "3.0000",
        fixedCost: "0.00",
        forecastCost: "19500.00",
      },
      { fixed: "zero" },
    ),
  },
  // 9. b = 8,400 / 3,999 = 2.10052…; a = 21,000 − 7,000b = 6,296.32…; y0 = a + 6,500b =
  // 19,949.737… → 19,949.74, where the shown 6,296.32 + 2.1005 × 6,500 would give 19,949.57.
  roundsOnce: {
    inputs: withMa21Cell(3, { activity: "3001" }),
    expected: expected({
      low: { ...sample.low, activity: "3001" },
      variableRate: "2.1005",
      fixedCost: "6296.32",
      forecastCost: "19949.74",
    }),
  },
  // 10. b = 998.99 / 999 = 0.99998…; a = 1 − b = 0.00001001… yuan, shown 0.00.
  tinyPositiveFixed: {
    inputs: twoPeriods(["1", "1.00"], ["1000", "999.99"]),
    expected: expected(
      {
        ...points(["1", "1.00"], ["1000", "999.99"]),
        variableRate: "1.0000",
        fixedCost: "0.00",
        forecastCost: null,
      },
      { fixed: "positiveRoundsToZero", prediction: "notEntered" },
    ),
  },
  // 12. Exactly the lowest activity: 6,300 + 6,300 = 12,600.00, still within the range.
  atLowest: {
    inputs: { ...ma21Inputs, forecast: "3000" },
    expected: expected({ forecastCost: "12600.00" }),
  },
  // 13. b = 999,999,999.99 / 999,999,999 = 1.00000000001; a = 0; y0 = 999,999,999.99, where the
  // shown 1.0000 would give 999,999,999.00.
  widestInput: {
    inputs: twoPeriods(["0", "0.00"], [MAX, `${MAX}.99`], MAX),
    expected: expected(
      {
        ...points(["0", "0.00"], [MAX, `${MAX}.99`]),
        variableRate: "1.0000",
        fixedCost: "0.00",
        forecastCost: `${MAX}.99`,
      },
      { fixed: "zero" },
    ),
  },
  // 14. b = 999,999,999.99 / 1; a = 999,999,999.99 − 999,999,999 × b; y0 at 0 is a.
  widestNegative: {
    inputs: twoPeriods(["999999998", "0.00"], [MAX, `${MAX}.99`], "0"),
    expected: expected(
      {
        ...points(["999999998", "0.00"], [MAX, `${MAX}.99`]),
        variableRate: "999999999.9900",
        fixedCost: "-999999997990000000.02",
        forecastCost: "-999999997990000000.02",
      },
      { fixed: "negative", prediction: "outsideRange" },
    ),
  },
  // 15. The mirror image: b = −999,999,999.99; a = 999,999,999 × 999,999,999.99.
  widestPositive: {
    inputs: twoPeriods(["999999998", `${MAX}.99`], [MAX, "0.00"], "0"),
    expected: expected(
      {
        ...points(["999999998", `${MAX}.99`], [MAX, "0.00"]),
        variableRate: "-999999999.9900",
        fixedCost: "999999998990000000.01",
        forecastCost: "999999998990000000.01",
      },
      { variable: "negative", extremes: "different", prediction: "outsideRange" },
    ),
  },
  // 16. Both periods cost nothing.
  allZero: {
    inputs: twoPeriods(["0", "0.00"], ["1", "0.00"]),
    expected: expected(
      {
        ...points(["0", "0.00"], ["1", "0.00"]),
        variableRate: "0.0000",
        fixedCost: "0.00",
        forecastCost: null,
      },
      { variable: "zero", fixed: "zero", prediction: "notEntered" },
    ),
  },
  // 17. b = 0.01 / 1,000 = 0.00001 yuan, shown 0.0000; a = 0.
  tinyPositiveRate: {
    inputs: twoPeriods(["0", "0.00"], ["1000", "0.01"]),
    expected: expected(
      {
        ...points(["0", "0.00"], ["1000", "0.01"]),
        variableRate: "0.0000",
        fixedCost: "0.00",
        forecastCost: null,
      },
      { variable: "positiveRoundsToZero", fixed: "zero", prediction: "notEntered" },
    ),
  },
  // 18. b = −0.00001 yuan, shown 0.0000 without a sign; a = 0.01.
  tinyNegativeRate: {
    inputs: twoPeriods(["0", "0.01"], ["1000", "0.00"]),
    expected: expected(
      {
        ...points(["0", "0.01"], ["1000", "0.00"]),
        variableRate: "0.0000",
        fixedCost: "0.01",
        forecastCost: null,
      },
      {
        variable: "negativeRoundsToZero",
        extremes: "different",
        prediction: "notEntered",
      },
    ),
  },
  // 19. b = 0.01 / 999 yuan; a = 0.02 − 1,999b = −0.01 / 999 yuan, shown 0.00 without a sign.
  tinyNegativeFixed: {
    inputs: twoPeriods(["1000", "0.01"], ["1999", "0.02"]),
    expected: expected(
      {
        ...points(["1000", "0.01"], ["1999", "0.02"]),
        variableRate: "0.0000",
        fixedCost: "0.00",
        forecastCost: null,
      },
      { variable: "positiveRoundsToZero", fixed: "negativeRoundsToZero", prediction: "notEntered" },
    ),
  },
} as const satisfies Record<string, HighLowContrast>;
