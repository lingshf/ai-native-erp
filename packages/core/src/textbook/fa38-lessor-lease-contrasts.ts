// FA-38 (FAMA-75, D1309): the task book's contrasts a–f, e′, n4′ and w1–w3 (n1–n4″ are in
// fa38-lessor-lease.ts), every figure by hand and checked by the integer-cent script
// design/tasks/FAMA-75-evidence/recompute-fama75.py (D841, rule 34). Each row is
// [PVp, FV, G, N, UF, I1, n × P] (G to I1 null for an operating lease), then the claims; together
// they witness all four claim cells.
import { fa38Contrast } from "./fa38-lessor-lease.ts";
import type { LessorLeaseContrast } from "./lessor-lease-types.ts";

const MAX = "999999999.99";
const PVP = "421236.38";
const FV = "436181.54";
const TOTAL = "500000.00";
const largeResidual = { unguaranteedResidual: "200000" } as const;
const evenRents = {
  rent: "18000",
  ratePercent: "0",
  unguaranteedResidual: "10000",
  usefulLife: "7",
};
const widest = { rent: MAX, periods: "60", unguaranteedResidual: MAX, usefulLife: "60" } as const;

export const fa38Contrasts = {
  // a. A longer useful life: only the present-value test is met, still a finance lease.
  longLife: fa38Contrast(
    { usefulLife: "7" },
    [PVP, FV, "520000.00", FV, "83818.46", "26170.89", TOTAL],
    ["notMet", "met"],
  ),
  // b. A large residual: only the term test is met, still a finance lease.
  largeResidual: fa38Contrast(
    largeResidual,
    [PVP, "570688.01", "700000.00", "570688.01", "129311.99", "34241.28", TOTAL],
    ["met", "notMet"],
  ),
  // c. Both: neither test is met, an operating lease.
  operating: fa38Contrast(
    { ...largeResidual, usefulLife: "7" },
    [PVP, "570688.01", null, null, null, null, TOTAL],
    ["notMet", "notMet"],
  ),
  // d. A term of exactly 75% of the useful life meets the term test.
  exactTerm: fa38Contrast(
    { periods: "3", usefulLife: "4" },
    ["267301.19", "284093.58", "320000.00", "284093.58", "35906.42", "17045.62", "300000.00"],
    ["met", "met"],
  ),
  // e. Receipts worth exactly 90% of the fair value meet the present-value test.
  exactPresentValue: fa38Contrast(
    evenRents,
    ["90000.00", "100000.00", "100000.00", "100000.00", "0.00", "0.00", "90000.00"],
    ["notMet", "met"],
  ),
  // e′. One cent more residual: just under 90%, an operating lease.
  belowPresentValue: fa38Contrast(
    { ...evenRents, unguaranteedResidual: "10000.01" },
    ["90000.00", "100000.01", null, null, null, null, "90000.00"],
    ["notMet", "notMet"],
  ),
  // f. No residual: the fair value is the receipts' present value.
  noResidual: fa38Contrast(
    { unguaranteedResidual: "0" },
    [PVP, PVP, TOTAL, PVP, "78763.62", "25274.18", TOTAL],
    ["met", "met"],
  ),
  // n4′. A term equal to the useful life is legal.
  termEqualsLife: fa38Contrast(
    { periods: "6" },
    ["491732.43", "505831.64", "620000.00", "505831.64", "114168.36", "30349.90", "600000.00"],
    ["met", "met"],
  ),
  // w1. The widest gross investment, 17 characters grouped.
  w1: fa38Contrast(
    { ...widest, ratePercent: "0.01" },
    [
      "59817377604.50",
      "60811395866.73",
      "60999999999.39",
      "60811395866.73",
      "188604132.66",
      "6081139.58",
      "59999999999.40",
    ],
    ["met", "met"],
  ),
  // w2. As w1 at the highest rate: the widest unearned income and first interest.
  w2: fa38Contrast(
    { ...widest, ratePercent: "20" },
    [
      "4999911264.89",
      "4999929011.90",
      "60999999999.39",
      "4999929011.90",
      "56000070987.49",
      "999985802.38",
      "59999999999.40",
    ],
    ["met", "met"],
  ),
  // w3. The smallest lease: one cent for one period.
  w3: fa38Contrast(
    { rent: "0.01", periods: "1", ratePercent: "0.01", unguaranteedResidual: "0", usefulLife: "1" },
    ["0.01", "0.01", "0.01", "0.01", "0.00", "0.00", "0.01"],
    ["met", "met"],
  ),
} as const satisfies Record<string, LessorLeaseContrast>;
