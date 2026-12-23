// FA-43 (FAMA-88, D1336): the task book's contrasts a–k, r1′, r2′, r3″, r3s and w (r1, r1s, r2,
// r3, r3′, r13 and n1–n8 are in fa43-sale-leaseback.ts), every figure copied from the integer-cent
// script design/tasks/FAMA-88-evidence/recompute-fama88.py's output (D841, rule 34). Each sale
// gives [A, L, E, M], [ROU, K, G, RT] and [LL, LP, total], then the two claims; the sample, a–h
// and i witness all ten reachable claim combinations.
import {
  type Fa43Gain,
  type Fa43LeaseValue,
  fa43Contrast,
  fa43Expectation as expect,
  fa43NotSale,
} from "./fa43-sale-leaseback.ts";
import type { SaleLeasebackContrast } from "./sale-leaseback-types.ts";

/** The lease value with R 200,000 (L 1,544,346.99), with E and M. */
const smallRent = (offMarket: string, market: string): Fa43LeaseValue => [
  "7.7217",
  "1544346.99",
  offMarket,
  market,
];
/** M is exactly half of FV 5,000,000: ROU 1,500,000, G and RT 1,000,000 each. */
const even: Fa43Gain = ["1500000.00", "2000000.00", "1000000.00", "1000000.00"];
/** The sample's lease value 3,706,432.77, with E and M. */
const sampleRent = (offMarket: string, market: string): Fa43LeaseValue => [
  "7.7217",
  "3706432.77",
  offMarket,
  market,
];

export const fa43Contrasts = {
  // a. R 200,000: the leaseback is under half of fair value.
  aboveMostRecognized: fa43Contrast(
    { annualRent: "200000.00" },
    expect(
      smallRent("400000.00", "1144346.99"),
      ["686608.19", "2000000.00", "1542261.20", "457738.80"],
      ["1144346.99", "400000.00", "6086608.19"],
      ["aboveFair", "mostRecognized"],
    ),
  ),
  // b. n 1, R 3,045,000: M exactly half of fair value.
  aboveEven: fa43Contrast(
    { term: "1", annualRent: "3045000.00" },
    expect(
      ["0.9524", "2900000.00", "400000.00", "2500000.00"],
      even,
      ["2500000.00", "400000.00", "6900000.00"],
      ["aboveFair", "even"],
    ),
  ),
  // c. P 4,600,000: 400,000 below fair value is prepaid rent, added to the right-of-use asset.
  belowFair: fa43Contrast(
    { price: "4600000.00" },
    expect(
      sampleRent("400000.00", "4106432.77"),
      ["2463859.66", "2000000.00", "357426.89", "1642573.11"],
      ["3706432.77", "0.00", "7063859.66"],
      ["belowFair", "mostDeferred"],
    ),
  ),
  // d. P 4,600,000, R 200,000.
  belowMostRecognized: fa43Contrast(
    { price: "4600000.00", annualRent: "200000.00" },
    expect(
      smallRent("400000.00", "1944346.99"),
      ["1166608.19", "2000000.00", "1222261.20", "777738.80"],
      ["1544346.99", "0.00", "5766608.19"],
      ["belowFair", "mostRecognized"],
    ),
  ),
  // e. P 4,600,000, n 1, R 2,205,000.
  belowEven: fa43Contrast(
    { price: "4600000.00", term: "1", annualRent: "2205000.00" },
    expect(
      ["0.9524", "2100000.00", "400000.00", "2500000.00"],
      even,
      ["2100000.00", "0.00", "6100000.00"],
      ["belowFair", "even"],
    ),
  ),
  // f. P 5,000,000: the price equals fair value, M = L.
  atFair: fa43Contrast(
    { price: "5000000.00" },
    expect(
      sampleRent("0.00", "3706432.77"),
      ["2223859.66", "2000000.00", "517426.89", "1482573.11"],
      ["3706432.77", "0.00", "7223859.66"],
      ["atFair", "mostDeferred"],
    ),
  ),
  // g. P 5,000,000, R 200,000.
  atMostRecognized: fa43Contrast(
    { price: "5000000.00", annualRent: "200000.00" },
    expect(
      smallRent("0.00", "1544346.99"),
      ["926608.19", "2000000.00", "1382261.20", "617738.80"],
      ["1544346.99", "0.00", "5926608.19"],
      ["atFair", "mostRecognized"],
    ),
  ),
  // h. P 5,000,000, n 1, R 2,625,000.
  atEven: fa43Contrast(
    { price: "5000000.00", term: "1", annualRent: "2625000.00" },
    expect(
      ["0.9524", "2500000.00", "0.00", "2500000.00"],
      even,
      ["2500000.00", "0.00", "6500000.00"],
      ["atFair", "even"],
    ),
  ),
  // i. Not a sale: the asset stays at 3,000,000 and the 5,400,000 received is a liability.
  notSale: fa43Contrast({ transfer: "notSale" }, fa43NotSale("5400000.00")),
  // j. CA 0: a fully depreciated asset, no right-of-use asset.
  zeroCarrying: fa43Contrast(
    { carryingAmount: "0.00" },
    expect(
      sampleRent("400000.00", "3306432.77"),
      ["0.00", "5000000.00", "1693567.23", "3306432.77"],
      ["3306432.77", "400000.00", "5400000.00"],
      ["aboveFair", "mostDeferred"],
    ),
  ),
  // k. ROU 0.005 rounds half away from zero to 0.01.
  halfCentUp: fa43Contrast(
    {
      carryingAmount: "0.01",
      fairValue: "1000000.00",
      price: "1000000.00",
      term: "1",
      annualRent: "525000.00",
    },
    expect(
      ["0.9524", "500000.00", "0.00", "500000.00"],
      ["0.01", "999999.99", "500000.00", "499999.99"],
      ["500000.00", "0.00", "1000000.01"],
      ["atFair", "even"],
    ),
  ),
  // r1′. FV exactly CA: a zero gain is legal.
  fairEqualsCarrying: fa43Contrast(
    { fairValue: "3000000.00" },
    expect(
      sampleRent("2400000.00", "1306432.77"),
      ["1306432.77", "0.00", "0.00", "0.00"],
      ["1306432.77", "2400000.00", "6706432.77"],
      ["aboveFair", "mostRecognized"],
    ),
  ),
  // r2′. M exactly 0.01.
  smallestLeaseback: fa43Contrast(
    { term: "1", annualRent: "1050000.00", price: "5999999.99" },
    expect(
      ["0.9524", "1000000.00", "999999.99", "0.01"],
      ["0.01", "2000000.00", "2000000.00", "0.00"],
      ["0.01", "999999.99", "6000000.00"],
      ["aboveFair", "mostRecognized"],
    ),
  ),
  // r3″. M 0.01 below fair value.
  largestLeaseback: fa43Contrast(
    { term: "1", annualRent: "5669999.99" },
    expect(
      ["0.9524", "5399999.99", "400000.00", "4999999.99"],
      ["2999999.99", "2000000.00", "0.00", "2000000.00"],
      ["4999999.99", "400000.00", "8399999.99"],
      ["aboveFair", "mostDeferred"],
    ),
  ),
  // r3s. r3's rent is legal when the transfer is not a sale.
  notSaleHighRent: fa43Contrast(
    { transfer: "notSale", annualRent: "750000.00" },
    fa43NotSale("5400000.00"),
  ),
  // w. The widest legal values: the entry's total is 16 characters.
  widest: fa43Contrast(
    {
      carryingAmount: "999999999.99",
      fairValue: "999999999.99",
      price: "999999999.99",
      annualRent: "999999999.99",
      term: "1",
      discountRate: "0.01",
    },
    expect(
      ["0.9999", "999900009.99", "0.00", "999900009.99"],
      ["999900009.99", "0.00", "0.00", "0.00"],
      ["999900009.99", "0.00", "1999900009.98"],
      ["atFair", "mostDeferred"],
    ),
  ),
} as const satisfies Record<string, SaleLeasebackContrast>;
