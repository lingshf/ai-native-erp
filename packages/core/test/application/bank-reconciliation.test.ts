// FAMA-16 (D935) AC1, AC2: FA-6's hand-calculated statement, the unbalanced variant and the edges
// of the calculation (empty tables, overdraft, repeats, ten items at the limit, the sign).
import { describe, expect, it } from "vitest";
import {
  calculateBankReconciliation,
  type BankReconciliationInputs,
} from "@erp/core/contracts/bank-reconciliation";
import { fa6BankReconciliation as fa6, fa6Unbalanced } from "@erp/core/textbook";

const empty = {
  bankCreditsNotBooked: [],
  bankDebitsNotBooked: [],
  depositsInTransit: [],
  outstandingPayments: [],
};
const balances = (bookBalance: string, bankBalance: string): BankReconciliationInputs => ({
  bookBalance,
  bankBalance,
  ...empty,
});
const LIMIT = "1000000000000.00";
const tenAtLimit = Array.from({ length: 10 }, (_, at) => ({
  memo: `第 ${at + 1} 笔`,
  amount: LIMIT,
}));

describe("calculateBankReconciliation", () => {
  it("adjusts FA-6 to 62,000.00 on both sides: balanced, difference 0.00", () => {
    expect(calculateBankReconciliation(fa6.inputs)).toEqual(fa6.expected);
  });

  it("finds the unbalanced variant 50.00 short on the bank side", () => {
    expect(calculateBankReconciliation(fa6Unbalanced.inputs)).toEqual(fa6Unbalanced.expected);
  });

  it("decides on the balances alone when all four tables are empty", () => {
    expect(calculateBankReconciliation(balances("100", "100"))).toMatchObject({
      verdict: "balanced",
      difference: "0.00",
    });
    expect(calculateBankReconciliation(balances("100", "150"))).toMatchObject({
      book: { balance: "100.00", add: "0.00", less: "0.00", adjusted: "100.00" },
      bank: { balance: "150.00", add: "0.00", less: "0.00", adjusted: "150.00" },
      verdict: "unbalanced",
      difference: "50.00",
    });
  });

  it("reconciles an overdrawn book balance and gives a negative difference when the book is higher", () => {
    const inputs = {
      ...balances("-300.50", "-500"),
      bankCreditsNotBooked: [{ memo: "利息", amount: "0.50" }],
    };
    expect(calculateBankReconciliation(inputs)).toMatchObject({
      book: { balance: "-300.50", adjusted: "-300.00" },
      bank: { balance: "-500.00", adjusted: "-500.00" },
      verdict: "unbalanced",
      difference: "-200.00",
    });
  });

  it("accepts repeated memos and amounts in one table (two equal cheques)", () => {
    const cheque = { memo: "开出支票", amount: "100" };
    const inputs = { ...balances("0", "200"), outstandingPayments: [cheque, cheque] };
    expect(calculateBankReconciliation(inputs)).toMatchObject({
      bank: { less: "200.00", adjusted: "0.00" },
      verdict: "balanced",
    });
  });

  it("keeps every cent with ten items at the limit in each table and both balances at the limit", () => {
    const inputs = {
      bookBalance: LIMIT,
      bankBalance: `-${LIMIT}`,
      bankCreditsNotBooked: tenAtLimit,
      bankDebitsNotBooked: tenAtLimit.slice(0, 1),
      depositsInTransit: tenAtLimit,
      outstandingPayments: [{ memo: "x", amount: "0.01" }],
    };
    expect(calculateBankReconciliation(inputs)).toEqual({
      status: "value",
      // 10^12 + 10 × 10^12 − 10^12; −10^12 + 10 × 10^12 − 0.01
      book: {
        balance: LIMIT,
        add: "10000000000000.00",
        less: LIMIT,
        adjusted: "10000000000000.00",
      },
      bank: {
        balance: `-${LIMIT}`,
        add: "10000000000000.00",
        less: "0.01",
        adjusted: "8999999999999.99",
      },
      verdict: "unbalanced",
      difference: "-1000000000000.01",
    });
  });

  it("names each table holding 11 items as items_out_of_range", () => {
    const eleven = [...tenAtLimit, { memo: "x", amount: "1" }];
    const inputs = {
      ...balances("0", "0"),
      depositsInTransit: eleven,
      outstandingPayments: eleven,
    };
    expect(calculateBankReconciliation(inputs)).toEqual({
      status: "invalid",
      issues: [
        { table: "depositsInTransit", code: "items_out_of_range" },
        { table: "outstandingPayments", code: "items_out_of_range" },
      ],
    });
  });
});
