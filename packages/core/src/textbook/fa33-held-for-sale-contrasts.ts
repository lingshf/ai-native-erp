// FA-33 (FAMA-64, D1256): the task book's contrasts a–g, r=, r+, z0, rb=, k, n3′ and w1–w3 (n1–n3
// and the whole-set breaks are in fa33-held-for-sale.ts), every figure by hand and checked by the
// integer-cent script design/tasks/FAMA-64-evidence/recompute-fama64.py (D841, rule 34). Each row
// is [BV, NRV0, L0, CA0, NRV1, L1, R, U, CA1, allowance], then the two claims.
import { fa33Contrast } from "./fa33-held-for-sale.ts";
import type { HeldForSaleContrast } from "./held-for-sale-types.ts";

const MAX = "999999999.99";
const noWriteDown = { classificationFairValue: "600000.00" } as const;
const zeroed = {
  accumulatedDepreciation: "0",
  priorImpairment: "0",
  classificationFairValue: "0",
  classificationCostsToSell: "0",
  closingFairValue: "0",
  closingCostsToSell: "0",
} as const;

export const fa33Contrasts = {
  // a. The increase exceeds the impairment since classification: capped at the book value.
  capped: fa33Contrast(
    { closingFairValue: "600000.00" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "585000.00",
      "0.00",
      "50000.00",
      "35000.00",
      "550000.00",
      "0.00",
    ],
    ["impaired", "capped"],
  ),
  // b. A further write-down at the reporting date.
  impairment: fa33Contrast(
    { closingFairValue: "480000.00" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "465000.00",
      "35000.00",
      "0.00",
      "0.00",
      "465000.00",
      "85000.00",
    ],
    ["impaired", "impairment"],
  ),
  // c. The net amount is unchanged at the reporting date.
  unchanged: fa33Contrast(
    { closingFairValue: "520000.00", closingCostsToSell: "20000.00" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "500000.00",
      "0.00",
      "0.00",
      "0.00",
      "500000.00",
      "50000.00",
    ],
    ["impaired", "none"],
  ),
  // d. No write-down at classification, one at the reporting date.
  laterImpairment: fa33Contrast(
    noWriteDown,
    [
      "550000.00",
      "580000.00",
      "0.00",
      "550000.00",
      "525000.00",
      "25000.00",
      "0.00",
      "0.00",
      "525000.00",
      "25000.00",
    ],
    ["none", "impairment"],
  ),
  // e. No write-down at classification: an increase reverses nothing.
  cappedWithoutImpairment: fa33Contrast(
    { ...noWriteDown, closingFairValue: "600000.00" },
    [
      "550000.00",
      "580000.00",
      "0.00",
      "550000.00",
      "585000.00",
      "0.00",
      "0.00",
      "35000.00",
      "550000.00",
      "0.00",
    ],
    ["none", "capped"],
  ),
  // f. Neither date adjusts.
  neither: fa33Contrast(
    { ...noWriteDown, closingFairValue: "565000.00" },
    [
      "550000.00",
      "580000.00",
      "0.00",
      "550000.00",
      "550000.00",
      "0.00",
      "0.00",
      "0.00",
      "550000.00",
      "0.00",
    ],
    ["none", "none"],
  ),
  // g. The net amount at classification equals the book value: no write-down.
  equalAtClassification: fa33Contrast(
    { classificationFairValue: "570000.00" },
    [
      "550000.00",
      "550000.00",
      "0.00",
      "550000.00",
      "525000.00",
      "25000.00",
      "0.00",
      "0.00",
      "525000.00",
      "25000.00",
    ],
    ["none", "impairment"],
  ),
  // r=. The net amount returns exactly to the book value: the whole impairment is reversed.
  fullReversal: fa33Contrast(
    { closingFairValue: "565000.00" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "550000.00",
      "0.00",
      "50000.00",
      "0.00",
      "550000.00",
      "0.00",
    ],
    ["impaired", "reversal"],
  ),
  // r+. One cent more: capped.
  justCapped: fa33Contrast(
    { closingFairValue: "565000.01" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "550000.01",
      "0.00",
      "50000.00",
      "0.01",
      "550000.00",
      "0.00",
    ],
    ["impaired", "capped"],
  ),
  // z0. Fully depreciated: the book value is zero.
  zeroBookValue: fa33Contrast(
    { cost: "100000.00", accumulatedDepreciation: "100000.00", priorImpairment: "0" },
    ["0.00", "500000.00", "0.00", "0.00", "525000.00", "0.00", "0.00", "525000.00", "0.00", "0.00"],
    ["none", "capped"],
  ),
  // rb=. Depreciation and earlier impairment equal the cost: allowed.
  bookValueAtZero: fa33Contrast(
    { priorImpairment: "600000.00" },
    ["0.00", "500000.00", "0.00", "0.00", "525000.00", "0.00", "0.00", "525000.00", "0.00", "0.00"],
    ["none", "capped"],
  ),
  // k. Costs to sell equal the fair value at the reporting date: the net amount is zero.
  zeroClosingNet: fa33Contrast(
    { closingFairValue: "15000.00" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "0.00",
      "500000.00",
      "0.00",
      "0.00",
      "0.00",
      "550000.00",
    ],
    ["impaired", "impairment"],
  ),
  // n3′. A cost of exactly 20 characters is valid.
  twentyCharacters: fa33Contrast(
    { cost: "00000000001000000.00" },
    [
      "550000.00",
      "500000.00",
      "50000.00",
      "500000.00",
      "525000.00",
      "0.00",
      "25000.00",
      "0.00",
      "525000.00",
      "25000.00",
    ],
    ["impaired", "reversal"],
  ),
  // w1. The widest write-down at classification and reversal.
  widestReversal: fa33Contrast(
    { ...zeroed, cost: MAX, closingFairValue: MAX },
    [MAX, "0.00", MAX, "0.00", MAX, "0.00", MAX, "0.00", MAX, "0.00"],
    ["impaired", "reversal"],
  ),
  // w2. The widest write-down at the reporting date.
  widestImpairment: fa33Contrast(
    { ...zeroed, cost: MAX, classificationFairValue: MAX },
    [MAX, MAX, "0.00", MAX, "0.00", MAX, "0.00", "0.00", "0.00", MAX],
    ["none", "impairment"],
  ),
  // w3. The widest unrecognised increase.
  widestUnrecognised: fa33Contrast(
    { ...zeroed, cost: "0.01", accumulatedDepreciation: "0.01", closingFairValue: MAX },
    ["0.00", "0.00", "0.00", "0.00", MAX, "0.00", "0.00", MAX, "0.00", "0.00"],
    ["none", "capped"],
  ),
} satisfies Record<string, HeldForSaleContrast>;
