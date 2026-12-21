// MA-34 (FAMA-77, D1311): the task book's contrasts a–h, t1 and w1–w3 (n1–n3, x and x′ are in
// ma34-lease-or-buy.ts), every figure by hand and checked by the exact-fraction script
// design/tasks/FAMA-77-evidence/recompute-fama77.py (D841, rule 34). Each row is [r, AF, DF],
// then [D, S, PVS, BV, G, TG, RC, PVR, PC, LA, PVL, NAL], then the claims. The sample, c, d and a
// witness all four claim cells; b (G = 0) and h (NAL = 0) are the boundaries.
import { ma34Contrast, ma34Factors } from "./ma34-lease-or-buy.ts";
import type { LeaseOrBuyContrast } from "./lease-or-buy-types.ts";

/** The sample's D, S, PVS and BV, which every change of rent or residual keeps. */
const sampleDepreciation = ["150000.00", "37500.00", "184398.75", "300000.00"] as const;
/** The sample's LA and PVL. */
const sampleRent = ["172500.00", "848234.25"] as const;
/** No tax, no interest and no residual discount, as g, h and w1–w2 partly have. */
const noRates = { taxRate: "0", borrowingRate: "0", residualRate: "0" } as const;
const MAX_AMOUNT = "99999999.99";

export const ma34Contrasts = {
  // a. A higher rent: leasing is no longer better.
  higherRent: ma34Contrast(
    { annualRent: "245000" },
    ma34Factors,
    [
      ...sampleDepreciation,
      ...(["-100000.00", "-25000.00", "225000.00", "113985.00", "901616.25"] as const),
      ...(["183750.00", "903553.88", "-1937.63"] as const),
    ],
    ["leaseNotBetter", "noGainTax"],
  ),
  // b. Residual proceeds exactly at book value: no gain, so nothing is taxed.
  residualAtBookValue: ma34Contrast(
    { residualProceeds: "300000" },
    ma34Factors,
    [
      ...sampleDepreciation,
      ...([
        "0.00",
        "0.00",
        "300000.00",
        "151980.00",
        "863621.25",
        ...sampleRent,
        "15387.00",
      ] as const),
    ],
    ["leaseBetter", "noGainTax"],
  ),
  // c. A taxed gain and a lower rent: leasing still better.
  gainLowerRent: ma34Contrast(
    { residualProceeds: "400000", annualRent: "220000" },
    ma34Factors,
    [
      ...sampleDepreciation,
      ...(["100000.00", "25000.00", "375000.00", "189975.00", "825626.25"] as const),
      ...(["165000.00", "811354.50", "14271.75"] as const),
    ],
    ["leaseBetter", "gainTaxed"],
  ),
  // d. A taxed gain at the sample's rent: buying is cheaper.
  gain: ma34Contrast(
    { residualProceeds: "400000" },
    ma34Factors,
    [
      ...sampleDepreciation,
      ...(["100000.00", "25000.00", "375000.00", "189975.00", "825626.25", ...sampleRent] as const),
      "-22608.00",
    ],
    ["leaseNotBetter", "gainTaxed"],
  ),
  // e. The lease runs the whole tax life: book value 0 at its end.
  termAtTaxLife: ma34Contrast(
    { leaseTerm: "8" },
    ["6.00", "6.2098", "0.4039"],
    [
      ...([
        "150000.00",
        "37500.00",
        "232867.50",
        "0.00",
        "200000.00",
        "50000.00",
        "150000.00",
      ] as const),
      ...(["60585.00", "906547.50", "172500.00", "1071190.50", "-164643.00"] as const),
    ],
    ["leaseNotBetter", "gainTaxed"],
  ),
  // f. No tax: no shields, and rent and the loan are discounted at the pre-tax rate.
  noTax: ma34Contrast(
    { taxRate: "0" },
    ["8.00", "4.6229", "0.5066"],
    [
      ...(["150000.00", "0.00", "0.00", "300000.00", "-100000.00", "0.00", "200000.00"] as const),
      ...(["101320.00", "1098680.00", "230000.00", "1063267.00", "35413.00"] as const),
    ],
    ["leaseBetter", "noGainTax"],
  ),
  // g. Interest-free borrowing: the annuity factor is the lease term.
  noInterest: ma34Contrast(
    { borrowingRate: "0" },
    ["0.00", "6.0000", "0.5066"],
    [
      ...([
        "150000.00",
        "37500.00",
        "225000.00",
        "300000.00",
        "-100000.00",
        "-25000.00",
        "225000.00",
        "113985.00",
      ] as const),
      ...(["861015.00", "172500.00", "1035000.00", "-173985.00"] as const),
    ],
    ["leaseNotBetter", "noGainTax"],
  ),
  // h. No rates and no residual: NAL is exactly 0, which is not better.
  nalZero: ma34Contrast(
    { ...noRates, residualProceeds: "0", annualRent: "200000" },
    ["0.00", "6.0000", "1.0000"],
    [
      ...([
        "150000.00",
        "0.00",
        "0.00",
        "300000.00",
        "-300000.00",
        "0.00",
        "0.00",
        "0.00",
      ] as const),
      ...(["1200000.00", "200000.00", "1200000.00", "0.00"] as const),
    ],
    ["leaseNotBetter", "noGainTax"],
  ),
  // t1. The depreciation 0.015 rounds half a cent away from zero to 0.02.
  t1: ma34Contrast(
    {
      purchaseCost: "0.03",
      taxLife: "2",
      leaseTerm: "1",
      residualProceeds: "0",
      annualRent: "0.01",
    },
    ["6.00", "0.9434", "0.8929"],
    [
      ...([
        "0.02",
        "0.01",
        "0.01",
        "0.02",
        "-0.02",
        "-0.01",
        "0.01",
        "0.01",
        "0.01",
        "0.01",
      ] as const),
      ...(["0.01", "0.00"] as const),
    ],
    ["leaseNotBetter", "noGainTax"],
  ),
  // w1. The widest value: NAL −599,999,999.48, 15 characters.
  w1: ma34Contrast(
    {
      ...noRates,
      purchaseCost: "0.01",
      taxLife: "50",
      leaseTerm: "50",
      annualRent: "9999999.99",
      residualProceeds: MAX_AMOUNT,
    },
    ["0.00", "50.0000", "1.0000"],
    [
      ...(["0.00", "0.00", "0.00", "0.00", MAX_AMOUNT, "0.00", MAX_AMOUNT, MAX_AMOUNT] as const),
      ...(["-99999999.98", "9999999.99", "499999999.50", "-599999999.48"] as const),
    ],
    ["leaseNotBetter", "gainTaxed"],
  ),
  // w2. The largest positive NAL.
  w2: ma34Contrast(
    {
      ...noRates,
      purchaseCost: MAX_AMOUNT,
      taxLife: "50",
      leaseTerm: "50",
      annualRent: "0.01",
      residualProceeds: "0",
    },
    ["0.00", "50.0000", "1.0000"],
    [
      ...([
        "2000000.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        "0.00",
        MAX_AMOUNT,
      ] as const),
      ...(["0.01", "0.50", "99999999.49"] as const),
    ],
    ["leaseBetter", "noGainTax"],
  ),
  // w3. Both rates at 100%: DF shows 0.0000, so the residual is worth 0.
  w3: ma34Contrast(
    { borrowingRate: "100", residualRate: "100", leaseTerm: "50", taxLife: "50" },
    ["75.00", "1.3333", "0.0000"],
    [
      ...([
        "24000.00",
        "6000.00",
        "7999.80",
        "0.00",
        "200000.00",
        "50000.00",
        "150000.00",
      ] as const),
      ...(["0.00", "1192000.20", "172500.00", "229994.25", "962005.95"] as const),
    ],
    ["leaseBetter", "gainTaxed"],
  ),
} as const satisfies Record<string, LeaseOrBuyContrast>;
