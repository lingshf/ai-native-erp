// FAMA-77 (D1311): the sample MA-34 and the task book's contrast cases as literals, kept apart
// from the textbook module so the core tests check it independently.
import type { LeaseOrBuyInput } from "@erp/core/contracts/lease-or-buy";

/** The sample MA-34 as typed. */
export const sampleInput: LeaseOrBuyInput = {
  purchaseCost: "1200000",
  taxLife: "8",
  leaseTerm: "6",
  annualRent: "230000",
  residualProceeds: "200000",
  taxRate: "25",
  borrowingRate: "8",
  residualRate: "12",
};

/** The sample with some fields changed. */
export const withSample = (changes: Partial<LeaseOrBuyInput>): LeaseOrBuyInput => ({
  ...sampleInput,
  ...changes,
});

/**
 * One row of the task book's tables: the changes, r / AF / DF / D / S / PVS / BV / G / TG / RC /
 * PVR / PC / LA / PVL / NAL as the book prints them (amounts grouped, "-" for "−") and the claims
 * "decision residualTax".
 */
export interface LeaseOrBuyCase {
  readonly changes: Partial<LeaseOrBuyInput>;
  readonly rows: readonly string[];
  readonly cell: string;
}

const noRates = { taxRate: "0", borrowingRate: "0", residualRate: "0" };
const fifty = { taxLife: "50", leaseTerm: "50" };
const buyingAsSample = ["150,000.00", "37,500.00", "184,398.75", "300,000.00"];
const sampleFactors = ["6.00", "4.9173", "0.5066"];

/** 样例 MA-34 and 对照用例 a–h, t1 and w1–w3, values exactly as the book's tables. */
export const leaseOrBuyCases = {
  sample: {
    changes: {},
    rows: [
      ...sampleFactors,
      ...buyingAsSample,
      ...["-100,000.00", "-25,000.00", "225,000.00", "113,985.00", "901,616.25"],
      ...["172,500.00", "848,234.25", "53,382.00"],
    ],
    cell: "leaseBetter noGainTax",
  },
  a: {
    changes: { annualRent: "245000" },
    rows: [
      ...sampleFactors,
      ...buyingAsSample,
      ...["-100,000.00", "-25,000.00", "225,000.00", "113,985.00", "901,616.25"],
      ...["183,750.00", "903,553.88", "-1,937.63"],
    ],
    cell: "leaseNotBetter noGainTax",
  },
  b: {
    changes: { residualProceeds: "300000" },
    rows: [
      ...sampleFactors,
      ...buyingAsSample,
      ...["0.00", "0.00", "300,000.00", "151,980.00", "863,621.25"],
      ...["172,500.00", "848,234.25", "15,387.00"],
    ],
    cell: "leaseBetter noGainTax",
  },
  c: {
    changes: { residualProceeds: "400000", annualRent: "220000" },
    rows: [
      ...sampleFactors,
      ...buyingAsSample,
      ...["100,000.00", "25,000.00", "375,000.00", "189,975.00", "825,626.25"],
      ...["165,000.00", "811,354.50", "14,271.75"],
    ],
    cell: "leaseBetter gainTaxed",
  },
  d: {
    changes: { residualProceeds: "400000" },
    rows: [
      ...sampleFactors,
      ...buyingAsSample,
      ...["100,000.00", "25,000.00", "375,000.00", "189,975.00", "825,626.25"],
      ...["172,500.00", "848,234.25", "-22,608.00"],
    ],
    cell: "leaseNotBetter gainTaxed",
  },
  e: {
    changes: { leaseTerm: "8" },
    rows: [
      ...["6.00", "6.2098", "0.4039"],
      ...["150,000.00", "37,500.00", "232,867.50", "0.00"],
      ...["200,000.00", "50,000.00", "150,000.00", "60,585.00", "906,547.50"],
      ...["172,500.00", "1,071,190.50", "-164,643.00"],
    ],
    cell: "leaseNotBetter gainTaxed",
  },
  f: {
    changes: { taxRate: "0" },
    rows: [
      ...["8.00", "4.6229", "0.5066"],
      ...["150,000.00", "0.00", "0.00", "300,000.00"],
      ...["-100,000.00", "0.00", "200,000.00", "101,320.00", "1,098,680.00"],
      ...["230,000.00", "1,063,267.00", "35,413.00"],
    ],
    cell: "leaseBetter noGainTax",
  },
  g: {
    changes: { borrowingRate: "0" },
    rows: [
      ...["0.00", "6.0000", "0.5066"],
      ...["150,000.00", "37,500.00", "225,000.00", "300,000.00"],
      ...["-100,000.00", "-25,000.00", "225,000.00", "113,985.00", "861,015.00"],
      ...["172,500.00", "1,035,000.00", "-173,985.00"],
    ],
    cell: "leaseNotBetter noGainTax",
  },
  h: {
    changes: { ...noRates, residualProceeds: "0", annualRent: "200000" },
    rows: [
      ...["0.00", "6.0000", "1.0000"],
      ...["150,000.00", "0.00", "0.00", "300,000.00"],
      ...["-300,000.00", "0.00", "0.00", "0.00", "1,200,000.00"],
      ...["200,000.00", "1,200,000.00", "0.00"],
    ],
    cell: "leaseNotBetter noGainTax",
  },
  t1: {
    changes: {
      purchaseCost: "0.03",
      taxLife: "2",
      leaseTerm: "1",
      residualProceeds: "0",
      annualRent: "0.01",
    },
    rows: [
      ...["6.00", "0.9434", "0.8929"],
      ...["0.02", "0.01", "0.01", "0.02", "-0.02", "-0.01", "0.01", "0.01", "0.01"],
      ...["0.01", "0.01", "0.00"],
    ],
    cell: "leaseNotBetter noGainTax",
  },
  w1: {
    changes: {
      ...noRates,
      ...fifty,
      purchaseCost: "0.01",
      annualRent: "9999999.99",
      residualProceeds: "99999999.99",
    },
    rows: [
      ...["0.00", "50.0000", "1.0000"],
      ...["0.00", "0.00", "0.00", "0.00"],
      ...["99,999,999.99", "0.00", "99,999,999.99", "99,999,999.99", "-99,999,999.98"],
      ...["9,999,999.99", "499,999,999.50", "-599,999,999.48"],
    ],
    cell: "leaseNotBetter gainTaxed",
  },
  w2: {
    changes: {
      ...noRates,
      ...fifty,
      purchaseCost: "99999999.99",
      annualRent: "0.01",
      residualProceeds: "0",
    },
    rows: [
      ...["0.00", "50.0000", "1.0000"],
      ...["2,000,000.00", "0.00", "0.00", "0.00"],
      ...["0.00", "0.00", "0.00", "0.00", "99,999,999.99"],
      ...["0.01", "0.50", "99,999,999.49"],
    ],
    cell: "leaseBetter noGainTax",
  },
  w3: {
    changes: { ...fifty, borrowingRate: "100", residualRate: "100" },
    rows: [
      ...["75.00", "1.3333", "0.0000"],
      ...["24,000.00", "6,000.00", "7,999.80", "0.00"],
      ...["200,000.00", "50,000.00", "150,000.00", "0.00", "1,192,000.20"],
      ...["172,500.00", "229,994.25", "962,005.95"],
    ],
    cell: "leaseBetter gainTaxed",
  },
} as const satisfies Record<string, LeaseOrBuyCase>;

export type LeaseOrBuyCaseName = keyof typeof leaseOrBuyCases;
