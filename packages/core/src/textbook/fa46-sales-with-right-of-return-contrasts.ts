// FA-46 (FAMA-94, D1352): the contrasts, each changing only the fields it names; every figure is a
// constant from design/tasks/FAMA-94-evidence/recompute-fama94.py.
import {
  type Fa46RefundTable,
  type Fa46RevenueTable,
  type Fa46Row,
  fa46AtSale,
  fa46Contrast,
  fa46LowerBalance,
  fa46RateDown,
  fa46RevenueAtSale,
} from "./fa46-sales-with-right-of-return.ts";
import type { SalesWithRightOfReturnContrast } from "./sales-with-right-of-return-types.ts";

type RefundHead = readonly [Fa46Row, Fa46Row, Fa46Row];
type RevenueHead = readonly [Fa46Row, Fa46Row];

const zero: Fa46Row = ["0.00", "0.00"];
const cent: Fa46Row = ["0.01", "0.01"];
const rateUp: Fa46Row = ["125000.00", "100000.00"];
const sold: Fa46Row = ["2500000.00", "2000000.00"];
const sampleTotal: Fa46Row = ["2200000.00", "1760000.00"];
/** Table 1's first three rows when r1 is below, at or above r0 = 20%. */
const lower: RefundHead = [fa46AtSale, fa46RateDown, fa46LowerBalance];
const same: RefundHead = [fa46AtSale, zero, fa46AtSale];
const higher: RefundHead = [fa46AtSale, rateUp, ["625000.00", "500000.00"]];
/** Table 2's first two rows likewise: an adjustment the other way round from table 1's. */
const lowerRevenue: RevenueHead = [fa46RevenueAtSale, rateUp];
const sameRevenue: RevenueHead = [fa46RevenueAtSale, zero];
const higherRevenue: RevenueHead = [fa46RevenueAtSale, fa46RateDown];
/** r0 = r1 = 0: no refund liability or return asset at all. */
const none: RefundHead = [zero, zero, zero];
/** One unit at 0.01 and none returned: the rounding witnesses r1, r2 and u. */
const oneCent = { quantitySold: "1", unitPrice: "0.01", unitCost: "0.01", unitsReturned: "0" };
const widest = "999989000.01";
const widestRow: Fa46Row = [widest, widest];
const widestBack: Fa46Row = [`-${widest}`, `-${widest}`];

const refund = (head: RefundHead, returned: Fa46Row, left: Fa46Row): Fa46RefundTable => [
  ...head,
  returned,
  left,
];
const revenue = (head: RevenueHead, total: Fa46Row): Fa46RevenueTable => [...head, total];

/** a–h with the sample witness the nine claim combinations; the rest are edges. */
export const fa46Contrasts: Readonly<Record<string, SalesWithRightOfReturnContrast>> = {
  // a, d and g: exactly as many come back as r1 expects, so nothing is left.
  a: fa46Contrast(
    { unitsReturned: "750" },
    refund(lower, fa46LowerBalance, zero),
    revenue(lowerRevenue, ["2125000.00", "1700000.00"]),
    ["lower", "asExpected"],
  ),
  b: fa46Contrast(
    { unitsReturned: "900" },
    refund(lower, ["450000.00", "360000.00"], ["-75000.00", "-60000.00"]),
    revenue(lowerRevenue, ["2050000.00", "1640000.00"]),
    ["lower", "more"],
  ),
  c: fa46Contrast(
    { revisedReturnRate: "20" },
    refund(same, ["300000.00", "240000.00"], ["200000.00", "160000.00"]),
    revenue(sameRevenue, sampleTotal),
    ["unchanged", "fewer"],
  ),
  d: fa46Contrast(
    { revisedReturnRate: "20", unitsReturned: "1000" },
    refund(same, fa46AtSale, zero),
    revenue(sameRevenue, fa46RevenueAtSale),
    ["unchanged", "asExpected"],
  ),
  e: fa46Contrast(
    { revisedReturnRate: "20", unitsReturned: "1200" },
    refund(same, ["600000.00", "480000.00"], ["-100000.00", "-80000.00"]),
    revenue(sameRevenue, ["1900000.00", "1520000.00"]),
    ["unchanged", "more"],
  ),
  f: fa46Contrast(
    { revisedReturnRate: "25" },
    refund(higher, ["300000.00", "240000.00"], ["325000.00", "260000.00"]),
    revenue(higherRevenue, sampleTotal),
    ["higher", "fewer"],
  ),
  g: fa46Contrast(
    { revisedReturnRate: "25", unitsReturned: "1250" },
    refund(higher, ["625000.00", "500000.00"], zero),
    revenue(higherRevenue, ["1875000.00", "1500000.00"]),
    ["higher", "asExpected"],
  ),
  h: fa46Contrast(
    { revisedReturnRate: "25", unitsReturned: "1400" },
    refund(higher, ["700000.00", "560000.00"], ["-75000.00", "-60000.00"]),
    revenue(higherRevenue, ["1800000.00", "1440000.00"]),
    ["higher", "more"],
  ),
  z: fa46Contrast(
    { expectedReturnRate: "0", revisedReturnRate: "0", unitsReturned: "0" },
    refund(none, zero, zero),
    revenue([sold, zero], sold),
    ["unchanged", "asExpected"],
  ),
  // Rates of 0 yet 600 come back: all of it is taken off revenue and cost.
  z2: fa46Contrast(
    { expectedReturnRate: "0", revisedReturnRate: "0" },
    refund(none, ["300000.00", "240000.00"], ["-300000.00", "-240000.00"]),
    revenue([sold, zero], sampleTotal),
    ["unchanged", "more"],
  ),
  // Everything comes back: no revenue or cost at all.
  all: fa46Contrast(
    { expectedReturnRate: "100", revisedReturnRate: "100", unitsReturned: "5000" },
    refund([sold, zero, sold], sold, zero),
    revenue([zero, zero], zero),
    ["unchanged", "asExpected"],
  ),
  // k = n is allowed.
  "x1′": fa46Contrast(
    { unitsReturned: "5000" },
    refund(lower, sold, ["-2125000.00", "-1700000.00"]),
    revenue(lowerRevenue, zero),
    ["lower", "more"],
  ),
  // F0 and revenue at sale are exactly 0.005 each and show 0.01, yet the total is 0.01, not 0.02.
  r1: fa46Contrast(
    { ...oneCent, expectedReturnRate: "50", revisedReturnRate: "50" },
    refund([cent, zero, cent], zero, cent),
    revenue([cent, zero], cent),
    ["unchanged", "fewer"],
  ),
  // F0 0.004 and the adjustment 0.002 show 0.00, the balance 0.006 shows 0.01.
  r2: fa46Contrast(
    { ...oneCent, expectedReturnRate: "40", revisedReturnRate: "60" },
    refund([zero, zero, cent], zero, cent),
    revenue([cent, zero], cent),
    ["higher", "fewer"],
  ),
  // The balance 0.015 shows 0.02, refunds 0.02, and what is left −0.005 shows −0.01.
  r3: fa46Contrast(
    {
      ...oneCent,
      quantitySold: "2",
      unitsReturned: "2",
      expectedReturnRate: "75",
      revisedReturnRate: "75",
    },
    refund([["0.02", "0.02"], zero, ["0.02", "0.02"]], ["0.02", "0.02"], ["-0.01", "-0.01"]),
    revenue([cent, zero], zero),
    ["unchanged", "more"],
  ),
  u: fa46Contrast(
    { ...oneCent, expectedReturnRate: "0", revisedReturnRate: "0" },
    refund(none, zero, zero),
    revenue([cent, zero], cent),
    ["unchanged", "asExpected"],
  ),
  // The widest figures: −999,989,000.01 is 15 characters grouped.
  w: fa46Contrast(
    {
      quantitySold: "99999",
      unitPrice: "9999.99",
      unitCost: "9999.99",
      expectedReturnRate: "100",
      revisedReturnRate: "0",
      unitsReturned: "99999",
    },
    refund([widestRow, widestBack, zero], widestRow, widestBack),
    revenue([zero, widestRow], zero),
    ["lower", "more"],
  ),
};
