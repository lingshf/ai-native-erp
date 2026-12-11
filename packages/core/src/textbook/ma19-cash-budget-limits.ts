// MA-19 (FAMA-47, D1136): the task book's cases 8–10, beside ma19-cash-budget-contrasts.ts so
// that file stays within 250 lines: rates that split a cent (8), every field at its limit (9),
// past 2⁵³ cents and shown at 390 px, and the field errors (10). Every key by hand (D841).
import type { CashBudgetContrast } from "./cash-budget-types.ts";
import { noQuarters, owed, quarter, withMa19, ZERO } from "./ma19-cash-budget.ts";

const noFinancing = (ending: string) => [ZERO, ZERO, ZERO, ending] as const;
const noLoans = { borrowed: ZERO, repaid: ZERO, interest: ZERO } as const;
const MAX = "999999999.99";
const maxQuarters = [MAX, MAX, MAX, MAX] as const;

/** Case 9's quarters 2–4: one more full loan each, ending at the minimum. */
const largestLater = (seq: number) =>
  quarter(seq, [MAX, MAX, "3999999999.96", "-1999999999.98"], ["2999999999.97", ZERO, ZERO, MAX]);

export const ma19Limits: Record<"splitCents" | "largest", CashBudgetContrast> = {
  // 8. Sales of 0.03 at 50%: 0.015 rounds away from zero to 0.02 collected, 0.01 carried;
  // purchases 0.02, half paid now and half in quarter 2. Every identity holds to the cent.
  splitCents: {
    inputs: {
      sales: ["0.03", ZERO, ZERO, ZERO],
      collectRate: "50",
      openingReceivables: ZERO,
      purchaseRate: "50",
      payRate: "50",
      openingPayables: ZERO,
      otherExpenses: noQuarters,
      capitalSpending: noQuarters,
      dividends: noQuarters,
      openingCash: ZERO,
      minimumCash: ZERO,
      borrowUnit: "0.01",
      interestRate: "0",
    },
    expected: {
      status: "ok",
      quarters: [
        quarter(1, ["0.02", "0.01", "0.01", "0.01"], noFinancing("0.01")),
        quarter(2, ["0.01", "0.01", "0.01", "0.01"], noFinancing("0.01")),
        quarter(3, [ZERO, ZERO, ZERO, "0.01"], noFinancing("0.01")),
        quarter(4, [ZERO, ZERO, ZERO, "0.01"], noFinancing("0.01")),
      ],
      totals: { collections: "0.03", disbursements: "0.02", ...noLoans },
      closingReceivables: ZERO,
      closingPayables: ZERO,
      outstanding: [],
      endingCash: "0.01",
      display: {
        opening: { receivables: ZERO, payables: ZERO, cash: ZERO },
        purchases: ["0.02", ZERO, ZERO, ZERO],
        totals: {
          sales: "0.03",
          purchases: "0.02",
          payments: "0.02",
          otherExpenses: ZERO,
          capitalSpending: ZERO,
          dividends: ZERO,
        },
        accruedInterest: ZERO,
      },
    },
  },
  // 9. Every amount at its limit, nothing collected in the quarter, everything paid: a loan each
  // quarter, all four owed at year end at 100% a quarter, accruing 41,999,999,999.58.
  largest: {
    inputs: {
      sales: maxQuarters,
      collectRate: "0",
      openingReceivables: ZERO,
      purchaseRate: "100",
      payRate: "100",
      openingPayables: MAX,
      otherExpenses: maxQuarters,
      capitalSpending: maxQuarters,
      dividends: maxQuarters,
      openingCash: ZERO,
      minimumCash: MAX,
      borrowUnit: "0.01",
      interestRate: "100",
    },
    expected: {
      status: "ok",
      quarters: [
        quarter(
          1,
          [ZERO, "1999999999.98", "4999999999.95", "-4999999999.95"],
          ["5999999999.94", ZERO, ZERO, MAX],
        ),
        largestLater(2),
        largestLater(3),
        largestLater(4),
      ],
      totals: {
        collections: "2999999999.97",
        disbursements: "16999999999.83",
        borrowed: "14999999999.85",
        repaid: ZERO,
        interest: ZERO,
      },
      closingReceivables: MAX,
      closingPayables: ZERO,
      // Each loan × 100% × the quarters from its own to quarter 4.
      outstanding: [
        owed(1, "5999999999.94", "23999999999.76"),
        owed(2, "2999999999.97", "8999999999.91"),
        owed(3, "2999999999.97", "5999999999.94"),
        owed(4, "2999999999.97", "2999999999.97"),
      ],
      endingCash: MAX,
      display: {
        opening: { receivables: ZERO, payables: MAX, cash: ZERO },
        purchases: maxQuarters,
        totals: {
          sales: "3999999999.96",
          purchases: "3999999999.96",
          payments: "4999999999.95",
          otherExpenses: "3999999999.96",
          capitalSpending: "3999999999.96",
          dividends: "3999999999.96",
        },
        accruedInterest: "41999999999.58",
      },
    },
  },
};

/** Case 10: a unit of zero, a rate past 100, no collection rate and a dividend too large. */
export const ma19FieldErrors = withMa19({
  collectRate: "",
  dividends: [ZERO, ZERO, "1000000000.00", ZERO],
  borrowUnit: "0",
  interestRate: "100.001",
});
