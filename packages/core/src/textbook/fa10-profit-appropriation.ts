// FA-10 (FAMA-25, D994): a year-end profit appropriation: make good the loss brought forward, then
// the statutory and discretionary surplus reserves, then the cash dividend. Own data in the style
// of textbook examples; every expected value is a hand-calculated constant, never computed by the
// system under test (D841). The textbook layer cannot import contracts, so the shapes below mirror
// contracts/profit-appropriation.ts instead of importing it.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface ProfitAppropriationSampleInputs {
  readonly openingRetained: string;
  readonly netProfit: string;
  readonly statutoryRate: string;
  readonly statutoryCapRatio: string;
  readonly statutoryReserveBalance: string;
  readonly registeredCapital: string;
  readonly discretionaryRate: string;
  readonly dividends: string;
}
export type Fa10Account =
  | "currentYearProfit"
  | "undistributedProfit"
  | "statutoryAppropriation"
  | "statutorySurplusReserve"
  | "discretionaryAppropriation"
  | "discretionarySurplusReserve"
  | "dividendAppropriation"
  | "dividendsPayable";
export interface Fa10EntryLine {
  readonly account: Fa10Account;
  readonly debit: string | null;
  readonly credit: string | null;
}
export interface Fa10Entry {
  readonly kind:
    | "closeProfit"
    | "statutoryReserve"
    | "discretionaryReserve"
    | "dividends"
    | "transferToUndistributed";
  readonly lines: readonly Fa10EntryLine[];
}
/** Keys and order as the scope's `result`; two-place strings without separators. */
export interface ProfitAppropriationExpectation {
  readonly status: "value";
  readonly lossRecovered: string;
  readonly appropriationBase: string;
  readonly statutoryRoom: string;
  readonly statutoryReserve: string;
  readonly statutoryCapped: boolean;
  readonly discretionaryReserve: string;
  readonly discretionaryLimited: boolean;
  readonly distributable: string;
  readonly availableToInvestors: string;
  readonly dividends: string;
  readonly endingRetained: string;
  readonly entries: readonly Fa10Entry[];
}
export interface ProfitAppropriationScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's fields and the `profitAppropriation` scope's inputs, as decimal strings. */
  readonly inputs: ProfitAppropriationSampleInputs;
  readonly expected: ProfitAppropriationExpectation;
}

export const dr = (account: Fa10Account, amount: string) => ({
  account,
  debit: amount,
  credit: null,
});
export const cr = (account: Fa10Account, amount: string) => ({
  account,
  debit: null,
  credit: amount,
});
export const closeProfit = (amount: string): Fa10Entry => ({
  kind: "closeProfit",
  lines: [dr("currentYearProfit", amount), cr("undistributedProfit", amount)],
});
export const statutory = (amount: string): Fa10Entry => ({
  kind: "statutoryReserve",
  lines: [dr("statutoryAppropriation", amount), cr("statutorySurplusReserve", amount)],
});
export const discretionary = (amount: string): Fa10Entry => ({
  kind: "discretionaryReserve",
  lines: [dr("discretionaryAppropriation", amount), cr("discretionarySurplusReserve", amount)],
});
export const dividends = (amount: string): Fa10Entry => ({
  kind: "dividends",
  lines: [dr("dividendAppropriation", amount), cr("dividendsPayable", amount)],
});

export const fa10ProfitAppropriation: ProfitAppropriationScenario = {
  id: "FA-10",
  title: "一家文具公司的年末利润分配 / A stationery company's year-end profit appropriation",
  source: "自编，仿教材例题风格",
  references: [
    { book: "openstax-fa", chapters: ["14 Corporation Accounting"] },
    { book: "chuji-shiwu", chapters: ["所有者权益"] },
    { book: "cpa-kuaiji", chapters: ["所有者权益"] },
  ],
  inputs: {
    openingRetained: "-20000.00",
    netProfit: "150000.00",
    statutoryRate: "10",
    statutoryCapRatio: "50",
    statutoryReserveBalance: "180000.00",
    registeredCapital: "400000.00",
    discretionaryRate: "5",
    dividends: "60000.00",
  },
  expected: {
    status: "value",
    lossRecovered: "20000.00", // min(150,000, 20,000)
    appropriationBase: "130000.00", // 150,000 − 20,000
    statutoryRoom: "20000.00", // 50% × 400,000 − 180,000
    statutoryReserve: "13000.00", // 10% × 130,000, below the room
    statutoryCapped: false,
    discretionaryReserve: "6500.00", // 5% × 130,000, below 130,000 − 13,000
    discretionaryLimited: false,
    distributable: "130000.00", // −20,000 + 150,000
    availableToInvestors: "110500.00", // 130,000 − 13,000 − 6,500
    dividends: "60000.00",
    endingRetained: "50500.00", // 110,500 − 60,000
    entries: [
      closeProfit("150000.00"),
      statutory("13000.00"),
      discretionary("6500.00"),
      dividends("60000.00"),
      {
        kind: "transferToUndistributed",
        lines: [
          dr("undistributedProfit", "79500.00"), // 13,000 + 6,500 + 60,000
          cr("statutoryAppropriation", "13000.00"),
          cr("discretionaryAppropriation", "6500.00"),
          cr("dividendAppropriation", "60000.00"),
        ],
      },
    ],
  },
};
