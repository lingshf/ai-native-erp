// FA-21 (FAMA-41, D1103): the task book's contrasts 2–8 (case 1 is the sample), each with every
// key by hand (D841). Each one is the counterexample to some sentence of the claim list: no
// discount (2), ties in input order (3), nothing recognised (4), a premium (5), all recognised (6),
// 50% progress recognising all of an allocation (7) and equal amounts that hide a due receivable (8).
import { atPoint, fa21With, overTime, row } from "./fa21-revenue-recognition.ts";
import type { RevenueRecognitionContrast } from "./revenue-recognition-types.ts";

const nothingDone = [
  atPoint("80000.00", false),
  overTime("10000.00", "0"),
  overTime("30000.00", "0"),
];
const assumption = "noDueUnpaidConsideration" as const;
/** The sample's allocation with nothing recognised. */
const unrecognised = [
  row(1, "80000.00", false, "66666.67", "0.00"),
  row(2, "10000.00", 0, "8333.33", "0.00"),
  row(3, "30000.00", 0, "25000.00", "0.00"),
];
const sampleTotals = { transactionPrice: "100000.00", sspTotal: "120000.00", discount: "20000.00" };

export const fa21Contrasts: Record<
  "noDiscount" | "tiedRemainders" | "prepaid" | "premium" | "allDone" | "halfIsAll" | "dueUnpaid",
  RevenueRecognitionContrast
> = {
  // 2. T = SSP total: 80,000 + 5,000 + 7,500 = 92,500; 90,000 − 92,500.
  noDiscount: {
    inputs: fa21With({ transactionPrice: "120000.00" }),
    expected: {
      status: "ok",
      transactionPrice: "120000.00",
      sspTotal: "120000.00",
      discount: "0.00",
      obligations: [
        row(1, "80000.00", true, "80000.00", "80000.00"),
        row(2, "10000.00", 5000, "10000.00", "5000.00"),
        row(3, "30000.00", 2500, "30000.00", "7500.00"),
      ],
      recognisedTotal: "92500.00",
      received: "90000.00",
      gap: "-2500.00",
      gapSide: "recognisedExceeds",
      assumption,
    },
  },
  // 3. 100.00 over three equal SSPs: 33.33 each, remainders tie, the cent goes to the first.
  tiedRemainders: {
    inputs: {
      transactionPrice: "100.00",
      obligations: [atPoint("50.00", true), atPoint("50.00", true), atPoint("50.00", true)],
      received: "100.00",
    },
    expected: {
      status: "ok",
      transactionPrice: "100.00",
      sspTotal: "150.00",
      discount: "50.00",
      obligations: [
        row(1, "50.00", true, "33.34", "33.34"),
        row(2, "50.00", true, "33.33", "33.33"),
        row(3, "50.00", true, "33.33", "33.33"),
      ],
      recognisedTotal: "100.00",
      received: "100.00",
      gap: "0.00",
      gapSide: "equal",
      assumption,
    },
  },
  // 4. Paid 10,000 in advance, nothing done.
  prepaid: {
    inputs: fa21With({ obligations: nothingDone, received: "10000.00" }),
    expected: {
      status: "ok",
      ...sampleTotals,
      obligations: unrecognised,
      recognisedTotal: "0.00",
      received: "10000.00",
      gap: "10000.00",
      gapSide: "receivedExceeds",
      assumption,
    },
  },
  // 5. T = 130,000: floor 86,666.66 / 10,833.33 / 32,500.00, the cent to equipment;
  // 10,833.33 × 50% = 5,416.665 → 5,416.67; 32,500 × 25% = 8,125.
  premium: {
    inputs: fa21With({ transactionPrice: "130000.00", received: "0.00" }),
    expected: {
      status: "ok",
      transactionPrice: "130000.00",
      sspTotal: "120000.00",
      discount: "-10000.00",
      obligations: [
        row(1, "80000.00", true, "86666.67", "86666.67"),
        row(2, "10000.00", 5000, "10833.33", "5416.67"),
        row(3, "30000.00", 2500, "32500.00", "8125.00"),
      ],
      recognisedTotal: "100208.34",
      received: "0.00",
      gap: "-100208.34",
      gapSide: "recognisedExceeds",
      assumption,
    },
  },
  // 6. Everything done and paid.
  allDone: {
    inputs: fa21With({
      obligations: [
        atPoint("80000.00", true),
        overTime("10000.00", "100"),
        overTime("30000.00", "100"),
      ],
      received: "100000.00",
    }),
    expected: {
      status: "ok",
      ...sampleTotals,
      obligations: [
        row(1, "80000.00", true, "66666.67", "66666.67"),
        row(2, "10000.00", 10000, "8333.33", "8333.33"),
        row(3, "30000.00", 10000, "25000.00", "25000.00"),
      ],
      recognisedTotal: "100000.00",
      received: "100000.00",
      gap: "0.00",
      gapSide: "equal",
      assumption,
    },
  },
  // 7. One cent over two SSPs of 1.00: it goes to the first; 0.01 × 50% = 0.005 → 0.01.
  halfIsAll: {
    inputs: {
      transactionPrice: "0.01",
      obligations: [overTime("1.00", "50"), atPoint("1.00", false)],
      received: "0.00",
    },
    expected: {
      status: "ok",
      transactionPrice: "0.01",
      sspTotal: "2.00",
      discount: "1.99",
      obligations: [row(1, "1.00", 5000, "0.01", "0.01"), row(2, "1.00", false, "0.00", "0.00")],
      recognisedTotal: "0.01",
      received: "0.00",
      gap: "-0.01",
      gapSide: "recognisedExceeds",
      assumption,
    },
  },
  // 8. Nothing done, nothing paid, though 10,000 was due: the counterexample to assumption S.
  dueUnpaid: {
    inputs: fa21With({ obligations: nothingDone, received: "0.00" }),
    expected: {
      status: "ok",
      ...sampleTotals,
      obligations: unrecognised,
      recognisedTotal: "0.00",
      received: "0.00",
      gap: "0.00",
      gapSide: "equal",
      assumption,
    },
  },
};
