// MA-19 (FAMA-47, D1136): the task book's contrasts 2–7 (case 1 is the sample) with every key by
// hand (D841). Each one is the counterexample to some sentence of the claim list or a boundary of
// the rules: a higher minimum (2), no borrowing at all (3), a loan still owed at year end (4), one
// repayment across two loans (5), B = M with no debt (6) and with debt (6′) and a unit of one
// cent (7). Cases 8–10 are in ma19-cash-budget-limits.ts.
import type { CashBudgetContrast } from "./cash-budget-types.ts";
import {
  ma19Q1,
  ma19Q2,
  noQuarters,
  owed,
  repay,
  sampleDisplay,
  sampleQuarter,
  withMa19,
  ZERO,
} from "./ma19-cash-budget.ts";

const sampleFlowsToYearEnd = {
  closingReceivables: "280000.00",
  closingPayables: "175000.00",
} as const;
const noFinancing = (ending: string) => [ZERO, ZERO, ZERO, ending] as const;
const noLoans = { borrowed: ZERO, repaid: ZERO, interest: ZERO } as const;
export const ma19Contrasts: Record<
  | "higherMinimum"
  | "noBorrowing"
  | "owedAtYearEnd"
  | "twoLoans"
  | "atMinimumNoDebt"
  | "atMinimumWithDebt"
  | "centUnit",
  CashBudgetContrast
> = {
  // 2. M = 60,000: borrow 170,000; repay 110,000 (2,200) then 60,000 (1,800).
  higherMinimum: {
    inputs: withMa19({ minimumCash: "60000.00" }),
    expected: {
      status: "ok",
      quarters: [
        ma19Q1,
        sampleQuarter(2, ["700000.00", "-110000.00"], ["170000.00", ZERO, ZERO, "60000.00"]),
        sampleQuarter(
          3,
          ["425000.00", "175000.00"],
          [ZERO, "110000.00", "2200.00", "62800.00"],
          [repay(2, "110000.00", "2200.00")],
        ),
        sampleQuarter(
          4,
          ["510000.00", "172800.00"],
          [ZERO, "60000.00", "1800.00", "111000.00"],
          [repay(2, "60000.00", "1800.00")],
        ),
      ],
      totals: {
        collections: "2040000.00",
        disbursements: "1975000.00",
        borrowed: "170000.00",
        repaid: "170000.00",
        interest: "4000.00",
      },
      ...sampleFlowsToYearEnd,
      outstanding: [],
      endingCash: "111000.00",
      display: sampleDisplay("600000.00", "300000.00", ZERO),
    },
  },
  // 3. No capital spending: every quarter stays above the minimum, nothing is borrowed.
  noBorrowing: {
    inputs: withMa19({ capitalSpending: noQuarters }),
    expected: {
      status: "ok",
      quarters: [
        ma19Q1,
        sampleQuarter(2, ["400000.00", "190000.00"], noFinancing("190000.00")),
        sampleQuarter(3, ["425000.00", "305000.00"], noFinancing("305000.00")),
        sampleQuarter(4, ["510000.00", "415000.00"], noFinancing("415000.00")),
      ],
      totals: { collections: "2040000.00", disbursements: "1675000.00", ...noLoans },
      ...sampleFlowsToYearEnd,
      outstanding: [],
      endingCash: "415000.00",
      display: sampleDisplay("600000.00", ZERO, ZERO),
    },
  },
  // 4. Capital spending of 600,000: borrow 450,000, repay 210,000; 240,000 is still owed with
  // 240,000 × 1% × 3 = 7,200 accrued, shown but not paid.
  owedAtYearEnd: {
    inputs: withMa19({ capitalSpending: [ZERO, "600000.00", ZERO, ZERO] }),
    expected: {
      status: "ok",
      quarters: [
        ma19Q1,
        sampleQuarter(2, ["1000000.00", "-410000.00"], ["450000.00", ZERO, ZERO, "40000.00"]),
        sampleQuarter(
          3,
          ["425000.00", "155000.00"],
          [ZERO, "110000.00", "2200.00", "42800.00"],
          [repay(2, "110000.00", "2200.00")],
        ),
        // 152,800 − P × 1.03 ≥ 40,000: P ≤ 109,514.56, so 100,000 with 3,000.
        sampleQuarter(
          4,
          ["510000.00", "152800.00"],
          [ZERO, "100000.00", "3000.00", "49800.00"],
          [repay(2, "100000.00", "3000.00")],
        ),
      ],
      totals: {
        collections: "2040000.00",
        disbursements: "2275000.00",
        borrowed: "450000.00",
        repaid: "210000.00",
        interest: "5200.00",
      },
      ...sampleFlowsToYearEnd,
      outstanding: [owed(2, "240000.00", "7200.00")],
      endingCash: "49800.00",
      display: sampleDisplay("600000.00", "600000.00", "7200.00"),
    },
  },
  // 5. No opening cash and 250,000 of other costs in quarter 1: loans in quarters 1 and 2;
  // quarter 4 repays the first loan's last 10,000 (4 quarters, 400) then 90,000 of the second
  // (3 quarters, 2,700).
  twoLoans: {
    inputs: withMa19({
      openingCash: ZERO,
      otherExpenses: ["250000.00", "150000.00", "150000.00", "150000.00"],
    }),
    expected: {
      status: "ok",
      quarters: [
        sampleQuarter(1, ["440000.00", "-80000.00"], ["120000.00", ZERO, ZERO, "40000.00"]),
        sampleQuarter(2, ["700000.00", "-140000.00"], ["180000.00", ZERO, ZERO, "40000.00"]),
        // 110,000 × 1% × 3 = 3,300.
        sampleQuarter(
          3,
          ["425000.00", "155000.00"],
          [ZERO, "110000.00", "3300.00", "41700.00"],
          [repay(1, "110000.00", "3300.00")],
        ),
        sampleQuarter(
          4,
          ["510000.00", "151700.00"],
          [ZERO, "100000.00", "3100.00", "48600.00"],
          [repay(1, "10000.00", "400.00"), repay(2, "90000.00", "2700.00")],
        ),
      ],
      totals: {
        collections: "2040000.00",
        disbursements: "2075000.00",
        borrowed: "300000.00",
        repaid: "210000.00",
        interest: "6400.00",
      },
      ...sampleFlowsToYearEnd,
      outstanding: [owed(2, "90000.00", "2700.00")],
      endingCash: "48600.00",
      display: sampleDisplay("700000.00", "300000.00", "2700.00", ZERO),
    },
  },
  // 6. Quarter 1 ends exactly at the minimum with nothing owed: neither borrow nor repay.
  atMinimumNoDebt: {
    inputs: withMa19({
      capitalSpending: noQuarters,
      otherExpenses: ["180000.00", "150000.00", "150000.00", "150000.00"],
    }),
    expected: {
      status: "ok",
      quarters: [
        sampleQuarter(1, ["370000.00", "40000.00"], noFinancing("40000.00")),
        sampleQuarter(2, ["400000.00", "160000.00"], noFinancing("160000.00")),
        sampleQuarter(3, ["425000.00", "275000.00"], noFinancing("275000.00")),
        sampleQuarter(4, ["510000.00", "385000.00"], noFinancing("385000.00")),
      ],
      totals: { collections: "2040000.00", disbursements: "1705000.00", ...noLoans },
      ...sampleFlowsToYearEnd,
      outstanding: [],
      endingCash: "385000.00",
      display: sampleDisplay("630000.00", ZERO, ZERO),
    },
  },
  // 6′. Quarter 3 ends exactly at the minimum while 150,000 is owed: still no repayment. Quarter
  // 4 repays 100,000 with 100,000 × 1% × 3 = 3,000; 50,000 accrues 1,500.
  atMinimumWithDebt: {
    inputs: withMa19({ otherExpenses: ["150000.00", "150000.00", "265000.00", "150000.00"] }),
    expected: {
      status: "ok",
      quarters: [
        ma19Q1,
        ma19Q2,
        sampleQuarter(3, ["540000.00", "40000.00"], noFinancing("40000.00")),
        sampleQuarter(
          4,
          ["510000.00", "150000.00"],
          [ZERO, "100000.00", "3000.00", "47000.00"],
          [repay(2, "100000.00", "3000.00")],
        ),
      ],
      totals: {
        collections: "2040000.00",
        disbursements: "2090000.00",
        borrowed: "150000.00",
        repaid: "100000.00",
        interest: "3000.00",
      },
      ...sampleFlowsToYearEnd,
      outstanding: [owed(2, "50000.00", "1500.00")],
      endingCash: "47000.00",
      display: sampleDisplay("715000.00", "300000.00", "1500.00"),
    },
  },
  // 7. A unit of one cent: quarter 3 repays 112,745.10 (2,254.90) and lands on 40,000.00; quarter
  // 4's 37,254.90 × 3% = 1,117.647 rounds to 1,117.65.
  centUnit: {
    inputs: withMa19({ borrowUnit: "0.01" }),
    expected: {
      status: "ok",
      quarters: [
        ma19Q1,
        ma19Q2,
        sampleQuarter(
          3,
          ["425000.00", "155000.00"],
          [ZERO, "112745.10", "2254.90", "40000.00"],
          [repay(2, "112745.10", "2254.90")],
        ),
        sampleQuarter(
          4,
          ["510000.00", "150000.00"],
          [ZERO, "37254.90", "1117.65", "111627.45"],
          [repay(2, "37254.90", "1117.65")],
        ),
      ],
      totals: {
        collections: "2040000.00",
        disbursements: "1975000.00",
        borrowed: "150000.00",
        repaid: "150000.00",
        interest: "3372.55",
      },
      ...sampleFlowsToYearEnd,
      outstanding: [],
      endingCash: "111627.45",
      display: sampleDisplay("600000.00", "300000.00", ZERO),
    },
  },
};
