// FA-42 (FAMA-86, D1331): the task book's contrasts a–k, k2, r1′, r2′, r4′ and w1–w3 (r1–r4 and
// n1–n6 are in fa42-equity-method-transition.ts), every figure copied from the integer-cent
// script design/tasks/FAMA-86-evidence/recompute-fama86.py's output (D841, rule 34). Each
// contrast gives P1, then [DC, G], [RC, RS, RC − RS, BA], [SP, SC, SO, AC] and [RE, SR, UP, IY],
// then the two claims; the sample and a–h witness all nine claim combinations.
import type { EquityMethodTransitionContrast } from "./equity-method-transition-types.ts";
import {
  type Fa42Adjustment,
  type Fa42Disposal,
  type Fa42Earnings,
  type Fa42InitialCost,
  fa42Contrast,
  fa42Expectation as expect,
} from "./fa42-equity-method-transition.ts";

/** The sample's disposed portion with P at 2,600,000, 2,000,000 and 1,800,000. */
const gain: Fa42Disposal = ["2000000.00", "600000.00"];
const breakEven: Fa42Disposal = ["2000000.00", "0.00"];
const loss: Fa42Disposal = ["2000000.00", "-200000.00"];
/** The initial cost with FV0 at 9,000,000, 10,000,000 and 11,000,000. */
const goodwill: Fa42InitialCost = ["4000000.00", "3600000.00", "400000.00", "0.00"];
const noDifference: Fa42InitialCost = ["4000000.00", "4000000.00", "0.00", "0.00"];
const bargain: Fa42InitialCost = ["4000000.00", "4400000.00", "-400000.00", "400000.00"];
/** The sample's adjustment, and with the 400,000 bargain added to cost. */
const adjustment: Fa42Adjustment = ["480000.00", "200000.00", "80000.00", "4760000.00"];
const bargainAdjustment: Fa42Adjustment = ["480000.00", "200000.00", "80000.00", "5160000.00"];
/** The sample's retained earnings, and with the bargain, followed by this year's income IY. */
const earnings = (income: string): Fa42Earnings => ["480000.00", "48000.00", "432000.00", income];
const bargainEarnings = (income: string): Fa42Earnings => [
  "880000.00",
  "88000.00",
  "792000.00",
  income,
];

export const fa42Contrasts = {
  // a. FV0 10,000,000: the remaining cost equals the retained share.
  noDifference: fa42Contrast(
    { acquisitionFairNetAssets: "10000000.00" },
    expect("40.00", gain, noDifference, adjustment, earnings("800000.00"), ["none", "gain"]),
  ),
  // b. FV0 11,000,000: the remaining cost is below the share, raised through retained earnings.
  bargain: fa42Contrast(
    { acquisitionFairNetAssets: "11000000.00" },
    expect("40.00", gain, bargain, bargainAdjustment, bargainEarnings("800000.00"), [
      "bargain",
      "gain",
    ]),
  ),
  // c. P 2,000,000: proceeds equal the carrying amount sold.
  noDisposalGain: fa42Contrast(
    { disposalProceeds: "2000000.00" },
    expect("40.00", breakEven, goodwill, adjustment, earnings("200000.00"), ["goodwill", "none"]),
  ),
  // d. P 1,800,000: proceeds below the carrying amount sold.
  disposalLoss: fa42Contrast(
    { disposalProceeds: "1800000.00" },
    expect("40.00", loss, goodwill, adjustment, earnings("0.00"), ["goodwill", "loss"]),
  ),
  // e. FV0 10,000,000 and P 2,000,000.
  noDifferenceNoGain: fa42Contrast(
    { acquisitionFairNetAssets: "10000000.00", disposalProceeds: "2000000.00" },
    expect("40.00", breakEven, noDifference, adjustment, earnings("200000.00"), ["none", "none"]),
  ),
  // f. FV0 10,000,000 and P 1,800,000.
  noDifferenceLoss: fa42Contrast(
    { acquisitionFairNetAssets: "10000000.00", disposalProceeds: "1800000.00" },
    expect("40.00", loss, noDifference, adjustment, earnings("0.00"), ["none", "loss"]),
  ),
  // g. FV0 11,000,000 and P 2,000,000.
  bargainNoGain: fa42Contrast(
    { acquisitionFairNetAssets: "11000000.00", disposalProceeds: "2000000.00" },
    expect("40.00", breakEven, bargain, bargainAdjustment, bargainEarnings("200000.00"), [
      "bargain",
      "none",
    ]),
  ),
  // h. FV0 11,000,000 and P 1,800,000.
  bargainLoss: fa42Contrast(
    { acquisitionFairNetAssets: "11000000.00", disposalProceeds: "1800000.00" },
    expect("40.00", loss, bargain, bargainAdjustment, bargainEarnings("0.00"), ["bargain", "loss"]),
  ),
  // i. The investee's losses and an OCI decrease: negative shares and retained earnings.
  investeeLosses: fa42Contrast(
    { priorProfit: "-500000.00", currentProfit: "-800000.00", ociChange: "-100000.00" },
    expect(
      "40.00",
      gain,
      goodwill,
      ["-320000.00", "-320000.00", "-40000.00", "3320000.00"],
      ["-320000.00", "-32000.00", "-288000.00", "280000.00"],
      ["goodwill", "gain"],
    ),
  ),
  // j. A zero surplus reserve rate.
  noReserve: fa42Contrast(
    { reserveRate: "0.00" },
    expect(
      "40.00",
      gain,
      goodwill,
      adjustment,
      ["480000.00", "0.00", "480000.00", "800000.00"],
      ["goodwill", "gain"],
    ),
  ),
  // k. DC 3,000,000.005 rounds half away from zero to 3,000,000.01.
  halfCentUp: fa42Contrast(
    { originalCost: "6000000.01", originalPercent: "80.00", disposedPercent: "40.00" },
    expect(
      "40.00",
      ["3000000.01", "-400000.01"],
      ["3000000.00", "3600000.00", "-600000.00", "600000.00"],
      ["480000.00", "200000.00", "80000.00", "4360000.00"],
      ["1080000.00", "108000.00", "972000.00", "-200000.01"],
      ["bargain", "loss"],
    ),
  ),
  // k2. This year's share −0.005 rounds half away from zero to −0.01.
  negativeHalfCent: fa42Contrast(
    { disposedPercent: "35.00", currentProfit: "-0.02" },
    expect(
      "25.00",
      ["3500000.00", "-900000.00"],
      ["2500000.00", "2250000.00", "250000.00", "0.00"],
      ["300000.00", "-0.01", "50000.00", "2849999.99"],
      ["300000.00", "30000.00", "270000.00", "-900000.01"],
      ["goodwill", "loss"],
    ),
  ),
  // r1′. Exactly 20.00% retained: still significant influence.
  influenceEdge: fa42Contrast(
    { disposedPercent: "40.00" },
    expect(
      "20.00",
      ["4000000.00", "-1400000.00"],
      ["2000000.00", "1800000.00", "200000.00", "0.00"],
      ["240000.00", "100000.00", "40000.00", "2380000.00"],
      ["240000.00", "24000.00", "216000.00", "-1300000.00"],
      ["goodwill", "loss"],
    ),
  ),
  // r2′. Exactly 50.00% retained: no longer control.
  controlEdge: fa42Contrast(
    { originalPercent: "70.00" },
    expect(
      "50.00",
      ["1714285.71", "885714.29"],
      ["4285714.29", "4500000.00", "-214285.71", "214285.71"],
      ["600000.00", "250000.00", "100000.00", "5450000.00"],
      ["814285.71", "81428.57", "732857.14", "1135714.29"],
      ["bargain", "gain"],
    ),
  ),
  // r4′. The adjusted carrying amount is exactly zero.
  zeroCarryingAmount: fa42Contrast(
    { priorProfit: "-10400000.00" },
    expect(
      "40.00",
      gain,
      goodwill,
      ["-4280000.00", "200000.00", "80000.00", "0.00"],
      ["-4280000.00", "-428000.00", "-3852000.00", "800000.00"],
      ["goodwill", "gain"],
    ),
  ),
  // w1. The widest carrying amount.
  w1: fa42Contrast(
    {
      originalCost: "999999999.99",
      originalPercent: "50.01",
      acquisitionFairNetAssets: "0.00",
      disposedPercent: "0.01",
      disposalProceeds: "0.00",
      priorProfit: "999999999.99",
      priorDividends: "0.00",
      currentProfit: "999999999.99",
      ociChange: "999999999.99",
      reserveRate: "0.00",
    },
    expect(
      "50.00",
      ["199960.01", "-199960.01"],
      ["999800039.98", "0.00", "999800039.98", "0.00"],
      ["500000000.00", "500000000.00", "500000000.00", "2499800039.98"],
      ["500000000.00", "0.00", "500000000.00", "499800039.99"],
      ["goodwill", "loss"],
    ),
  ),
  // w2. The widest investment income.
  w2: fa42Contrast(
    {
      originalCost: "999999999.99",
      originalPercent: "100.00",
      acquisitionFairNetAssets: "0.00",
      disposedPercent: "50.00",
      disposalProceeds: "999999999.99",
      priorProfit: "-999999999.99",
      priorDividends: "0.00",
      currentProfit: "999999999.99",
      ociChange: "0.00",
      reserveRate: "0.00",
    },
    expect(
      "50.00",
      ["500000000.00", "499999999.99"],
      ["499999999.99", "0.00", "499999999.99", "0.00"],
      ["-500000000.00", "500000000.00", "0.00", "499999999.99"],
      ["-500000000.00", "0.00", "-500000000.00", "999999999.99"],
      ["goodwill", "gain"],
    ),
  ),
  // w3. The widest negative investment income.
  w3: fa42Contrast(
    {
      originalCost: "999999999.99",
      originalPercent: "100.00",
      acquisitionFairNetAssets: "0.00",
      disposedPercent: "50.00",
      disposalProceeds: "0.00",
      priorProfit: "999999999.99",
      priorDividends: "0.00",
      currentProfit: "-999999999.99",
      ociChange: "0.00",
      reserveRate: "0.00",
    },
    expect(
      "50.00",
      ["500000000.00", "-500000000.00"],
      ["499999999.99", "0.00", "499999999.99", "0.00"],
      ["500000000.00", "-500000000.00", "0.00", "499999999.99"],
      ["500000000.00", "0.00", "500000000.00", "-1000000000.00"],
      ["goodwill", "loss"],
    ),
  ),
} as const satisfies Record<string, EquityMethodTransitionContrast>;
