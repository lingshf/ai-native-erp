// FA-6 (FAMA-16, D935): a month-end bank reconciliation. Own data in the style of textbook
// examples; every expected value is a hand-calculated constant, never computed by the system under
// test (D841). The textbook layer cannot import contracts, so the shapes below mirror
// contracts/bank-reconciliation.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

interface ReconcilingItem {
  readonly memo: string;
  readonly amount: string;
}
export interface BankReconciliationSampleInputs {
  readonly bookBalance: string;
  readonly bankBalance: string;
  readonly bankCreditsNotBooked: readonly ReconcilingItem[];
  readonly bankDebitsNotBooked: readonly ReconcilingItem[];
  readonly depositsInTransit: readonly ReconcilingItem[];
  readonly outstandingPayments: readonly ReconcilingItem[];
}
interface SideExpectation {
  readonly balance: string;
  readonly add: string;
  readonly less: string;
  readonly adjusted: string;
}
/** Keys as the scope's `result`; whole cents, so the exact and the shown layer are the same. */
export interface BankReconciliationExpectation {
  readonly status: "value";
  readonly book: SideExpectation;
  readonly bank: SideExpectation;
  readonly verdict: "balanced" | "unbalanced";
  readonly difference: string;
}
export interface BankReconciliationScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `bankReconciliation` scope's inputs, as decimal strings. */
  readonly inputs: BankReconciliationSampleInputs;
  readonly expected: BankReconciliationExpectation;
}

export const fa6BankReconciliation: BankReconciliationScenario = {
  id: "FA-6",
  title: "月末银行对账 / Month-end bank reconciliation",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["8 Fraud, Internal Controls, and Cash"] },
    { book: "chuji-shiwu", chapters: ["流动资产（货币资金）"] },
    { book: "cpa-kuaiji", chapters: ["金融资产（货币资金）"] },
  ],
  inputs: {
    bookBalance: "52000.00",
    bankBalance: "60300.00",
    bankCreditsNotBooked: [
      { memo: "银行代收货款", amount: "12000.00" },
      { memo: "存款利息", amount: "300.00" },
    ],
    bankDebitsNotBooked: [
      { memo: "代扣水电费", amount: "2100.00" },
      { memo: "手续费", amount: "200.00" },
    ],
    depositsInTransit: [{ memo: "送存转账支票", amount: "8000.00" }],
    outstandingPayments: [
      { memo: "开出支票 No.101", amount: "4500.00" },
      { memo: "开出支票 No.102", amount: "1800.00" },
    ],
  },
  expected: {
    status: "value",
    // 52,000 + (12,000 + 300) − (2,100 + 200)
    book: { balance: "52000.00", add: "12300.00", less: "2300.00", adjusted: "62000.00" },
    // 60,300 + 8,000 − (4,500 + 1,800)
    bank: { balance: "60300.00", add: "8000.00", less: "6300.00", adjusted: "62000.00" },
    verdict: "balanced",
    difference: "0.00",
  },
};

/** Everything as FA-6 but the bank statement at 60,250.00: 61,950.00 − 62,000.00 = −50.00. */
export const fa6Unbalanced = {
  inputs: { ...fa6BankReconciliation.inputs, bankBalance: "60250.00" },
  expected: {
    ...fa6BankReconciliation.expected,
    bank: { balance: "60250.00", add: "8000.00", less: "6300.00", adjusted: "61950.00" },
    verdict: "unbalanced",
    difference: "-50.00",
  },
} as const satisfies {
  inputs: BankReconciliationSampleInputs;
  expected: BankReconciliationExpectation;
};
