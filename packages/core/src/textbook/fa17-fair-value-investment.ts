// FA-17 (FAMA-35, D1068): one share purchase of 500,000.00 plus 2,000.00 of transaction costs,
// closing fair values of 530,000.00 and 515,000.00, 12,000.00 of dividends and a sale in period 3
// for 560,000.00, classified at FVTPL and as FVOCI equity side by side. Every expected value is a
// hand-calculated constant, never computed by the system under test (D841). Own data in the style
// of textbook examples.
import type {
  FairValueInvestmentEntryExpectation as Entry,
  FairValueInvestmentLineExpectation as Line,
  FairValueInvestmentSampleStep as Step,
  FairValueInvestmentScenario,
  FairValueRowExpectation,
} from "./fair-value-investment-types.ts";

/** A debit line and a credit line. */
export const debit = (account: Line["account"], amount: string): Line => ({
  side: "debit",
  account,
  amount,
});
export const credit = (account: Line["account"], amount: string): Line => ({
  side: "credit",
  account,
  amount,
});
/** One preview entry: its step and its lines, debits first. */
export const entry = (step: Step, ...lines: Line[]): Entry => ({ step, lines });
/** One period of the fair-value table. */
export const row = (
  period: number,
  fairValue: string,
  fvtplChange: string,
  fvociChange: string,
  accumulatedOci: string,
): FairValueRowExpectation => ({ period, fairValue, fvtplChange, fvociChange, accumulatedOci });

/** Both columns' initial recognition: FVTPL expenses the costs, FVOCI equity capitalises them. */
export const initialEntries = (price: string, costs: string, total: string) => ({
  fvtpl:
    costs === "0.00"
      ? entry("initialRecognition", debit("tradingAssetCost", price), credit("bank", price))
      : entry(
          "initialRecognition",
          debit("tradingAssetCost", price),
          debit("investmentIncome", costs),
          credit("bank", total),
        ),
  fvoci: entry("initialRecognition", debit("fvociEquityCost", total), credit("bank", total)),
});
/** The dividends received, investment income in both columns. */
export const dividendEntry = (amount: string) =>
  entry("dividends", debit("bank", amount), credit("investmentIncome", amount));
/** FVOCI's accumulated OCI moved to retained earnings: a gain debits OCI, a loss the reverse. */
export const ociTransfer = (amount: string, gain: boolean) =>
  gain
    ? entry(
        "ociTransfer",
        debit("otherComprehensiveIncome", amount),
        credit("retainedEarnings", amount),
      )
    : entry(
        "ociTransfer",
        debit("retainedEarnings", amount),
        credit("otherComprehensiveIncome", amount),
      );

/** FA-17's five inputs, shared by contrasts 1–4. */
export const fa17Inputs = {
  purchasePrice: "500000.00",
  transactionCosts: "2000.00",
  fairValues: ["530000.00", "515000.00"],
  dividends: "12000.00",
  disposalPrice: "560000.00",
};
const initial = initialEntries("500000.00", "2000.00", "502000.00");
/** FA-17's first fair-value change: a rise in both columns, 2,000.00 apart. */
export const fa17FirstChanges = {
  fvtpl: entry(
    "firstFairValueChange",
    debit("tradingAssetFairValueChange", "30000.00"),
    credit("fairValueChangeGain", "30000.00"),
  ),
  fvoci: entry(
    "firstFairValueChange",
    debit("fvociEquityFairValueChange", "28000.00"),
    credit("otherComprehensiveIncome", "28000.00"),
  ),
};
/** FA-17's table: period 1's columns differ by the transaction costs, period 2's are equal. */
export const fa17Rows = [
  row(1, "530000.00", "30000.00", "28000.00", "28000.00"),
  row(2, "515000.00", "-15000.00", "-15000.00", "13000.00"),
];

export const fa17FairValueInvestment: FairValueInvestmentScenario = {
  id: "FA-17",
  title: "交易性金融资产与 FVOCI 权益 / Equity investments: FVTPL vs FVOCI",
  source: "自编，仿教材例题风格",
  references: [{ book: "cpa-kuaiji", chapters: ["金融工具"] }],
  inputs: fa17Inputs,
  expected: {
    fairValueRows: 2,
    schedule: fa17Rows,
    fvtpl: {
      initialAmount: "500000.00",
      transactionCostExpense: "2000.00",
      fairValueChangeTotal: "15000.00", // 515,000 − 500,000
      dividendIncome: "12000.00",
      disposalGain: "45000.00", // 560,000 − 515,000
      investmentIncomeTotal: "55000.00", // −2,000 + 12,000 + 45,000
      profitOrLoss: "70000.00", // 15,000 + 55,000 = 560,000 − 500,000 − 2,000 + 12,000
    },
    fvoci: {
      initialAmount: "502000.00", // 500,000 + 2,000
      ociTotal: "13000.00", // 515,000 − 502,000
      dividendIncome: "12000.00",
      disposalDifference: "45000.00", // 560,000 − 515,000
      ociTransferred: "13000.00",
      retainedEarnings: "58000.00", // 45,000 + 13,000 = 560,000 − 502,000
      profitOrLoss: "12000.00", // dividends only
    },
    profitOrLossDifference: "58000.00", // 70,000 − 12,000
    fvtplEntries: [
      initial.fvtpl,
      fa17FirstChanges.fvtpl,
      dividendEntry("12000.00"),
      entry(
        "disposal",
        debit("bank", "560000.00"),
        credit("tradingAssetCost", "500000.00"),
        credit("tradingAssetFairValueChange", "15000.00"),
        credit("investmentIncome", "45000.00"),
      ),
    ],
    fvociEntries: [
      initial.fvoci,
      fa17FirstChanges.fvoci,
      dividendEntry("12000.00"),
      entry(
        "disposal",
        debit("bank", "560000.00"),
        credit("fvociEquityCost", "502000.00"),
        credit("fvociEquityFairValueChange", "13000.00"),
        credit("retainedEarnings", "45000.00"),
      ),
      ociTransfer("13000.00", true),
    ],
  },
};
