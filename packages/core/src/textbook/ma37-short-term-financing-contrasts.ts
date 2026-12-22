// MA-37 (FAMA-81, D1319): the task book's contrasts a–d, e′, w1 and w2 (e and n1–n4 are in
// ma37-short-term-financing.ts), every figure by hand and checked by the exact-fraction script
// design/tasks/FAMA-81-evidence/recompute-fama81.py (D841, rule 34). Each row is [C, U, E], then
// the claim; the sample, a and b witness the three values, b′ two rates that show equal yet
// differ, c a zero discount period, d no compensating balance and e′ the whole-set rule's edge.
import { ma37Contrast } from "./ma37-short-term-financing.ts";
import type { ShortTermFinancingContrast } from "./short-term-financing-types.ts";

export const ma37Contrasts = {
  // a. "1/10, n/60": forgoing costs less than the loan.
  forgo: ma37Contrast(
    { discountRate: "1", creditDays: "60" },
    ["7.27", "80.00", "15.00"],
    "forgoDiscount",
  ),
  // b. Both exactly 2/11.
  equal: ma37Contrast(
    { discountRate: "1", loanRate: "10", compensatingBalance: "45" },
    ["18.18", "55.00", "18.18"],
    "indifferent",
  ),
  // b′. Both show 18.18%, yet forgoing costs exactly 2/11 ≈ 18.1818%, above the loan.
  shownEqual: ma37Contrast(
    { discountRate: "1", loanRate: "18.18", compensatingBalance: "0" },
    ["18.18", "100.00", "18.18"],
    "borrowToTakeDiscount",
  ),
  // c. No discount period: "n/30" with a discount for paying at once.
  noDiscountDays: ma37Contrast(
    { discountDays: "0" },
    ["24.49", "80.00", "15.00"],
    "borrowToTakeDiscount",
  ),
  // d. No compensating balance: the effective rate is the nominal one.
  noBalance: ma37Contrast(
    { compensatingBalance: "0" },
    ["36.73", "100.00", "12.00"],
    "borrowToTakeDiscount",
  ),
  // e′. One day past the discount period: just inside the whole-set rule.
  oneDay: ma37Contrast({ creditDays: "11" }, ["734.69", "80.00", "15.00"], "borrowToTakeDiscount"),
  // w1. The widest C: 99.99% for one day.
  w1: ma37Contrast(
    {
      discountRate: "99.99",
      discountDays: "0",
      creditDays: "1",
      loanRate: "0.01",
      compensatingBalance: "0",
    },
    ["359964000.00", "100.00", "0.01"],
    "borrowToTakeDiscount",
  ),
  // w2. The widest E and the smallest U.
  w2: ma37Contrast(
    {
      discountRate: "0.01",
      discountDays: "0",
      creditDays: "365",
      loanRate: "100",
      compensatingBalance: "99.99",
    },
    ["0.01", "0.01", "1000000.00"],
    "forgoDiscount",
  ),
} as const satisfies Record<string, ShortTermFinancingContrast>;
