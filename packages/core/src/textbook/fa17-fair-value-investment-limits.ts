// FA-17 (FAMA-35, D1068): contrast 5, a fair value and a sale price of zero, and contrast 6, every
// field at its limit, the widest context for the D990 length table. Every expected value is a
// hand-calculated constant (D841).
import {
  credit,
  debit,
  dividendEntry,
  entry,
  fa17Inputs,
  initialEntries,
  ociTransfer,
  row,
} from "./fa17-fair-value-investment.ts";
import type { FairValueInvestmentContrast } from "./fair-value-investment-types.ts";

/** 5. A closing fair value of zero and nothing received: no bank line on disposal. */
const worthless: FairValueInvestmentContrast = {
  inputs: { ...fa17Inputs, fairValues: ["0.00"], dividends: "0.00", disposalPrice: "0.00" },
  expected: {
    fairValueRows: 1,
    schedule: [row(1, "0.00", "-500000.00", "-502000.00", "-502000.00")],
    fvtpl: {
      initialAmount: "500000.00",
      transactionCostExpense: "2000.00",
      fairValueChangeTotal: "-500000.00",
      dividendIncome: "0.00",
      disposalGain: "0.00",
      investmentIncomeTotal: "-2000.00",
      profitOrLoss: "-502000.00",
    },
    fvoci: {
      initialAmount: "502000.00",
      ociTotal: "-502000.00",
      dividendIncome: "0.00",
      disposalDifference: "0.00",
      ociTransferred: "-502000.00",
      retainedEarnings: "-502000.00",
      profitOrLoss: "0.00",
    },
    profitOrLossDifference: "-502000.00",
    fvtplEntries: [
      initialEntries("500000.00", "2000.00", "502000.00").fvtpl,
      entry(
        "firstFairValueChange",
        debit("fairValueChangeGain", "500000.00"),
        credit("tradingAssetFairValueChange", "500000.00"),
      ),
      entry(
        "disposal",
        debit("tradingAssetFairValueChange", "500000.00"),
        credit("tradingAssetCost", "500000.00"),
      ),
    ],
    fvociEntries: [
      initialEntries("500000.00", "2000.00", "502000.00").fvoci,
      entry(
        "firstFairValueChange",
        debit("otherComprehensiveIncome", "502000.00"),
        credit("fvociEquityFairValueChange", "502000.00"),
      ),
      entry(
        "disposal",
        debit("fvociEquityFairValueChange", "502000.00"),
        credit("fvociEquityCost", "502000.00"),
      ),
      ociTransfer("502000.00", false),
    ],
  },
};

const MAX = "999999999.99";
const TWICE = "1999999999.98"; // 999,999,999.99 × 2
/** 6. Every amount MAX and 59 fair values: FVTPL nets to zero, FVOCI loses the costs in equity. */
const widest: FairValueInvestmentContrast = {
  inputs: {
    purchasePrice: MAX,
    transactionCosts: MAX,
    fairValues: Array.from({ length: 59 }, () => MAX),
    dividends: MAX,
    disposalPrice: MAX,
  },
  expected: {
    fairValueRows: 59,
    schedule: Array.from({ length: 59 }, (_, index) =>
      row(index + 1, MAX, "0.00", index ? "0.00" : `-${MAX}`, `-${MAX}`),
    ),
    fvtpl: {
      initialAmount: MAX,
      transactionCostExpense: MAX,
      fairValueChangeTotal: "0.00",
      dividendIncome: MAX,
      disposalGain: "0.00",
      investmentIncomeTotal: "0.00", // −MAX + MAX + 0
      profitOrLoss: "0.00",
    },
    fvoci: {
      initialAmount: TWICE,
      ociTotal: `-${MAX}`, // MAX − 2 × MAX
      dividendIncome: MAX,
      disposalDifference: "0.00",
      ociTransferred: `-${MAX}`,
      retainedEarnings: `-${MAX}`,
      profitOrLoss: MAX,
    },
    profitOrLossDifference: `-${MAX}`, // 0 − MAX
    fvtplEntries: [
      initialEntries(MAX, MAX, TWICE).fvtpl,
      dividendEntry(MAX),
      entry("disposal", debit("bank", MAX), credit("tradingAssetCost", MAX)),
    ],
    fvociEntries: [
      initialEntries(MAX, MAX, TWICE).fvoci,
      entry(
        "firstFairValueChange",
        debit("otherComprehensiveIncome", MAX),
        credit("fvociEquityFairValueChange", MAX),
      ),
      dividendEntry(MAX),
      entry(
        "disposal",
        debit("bank", MAX),
        debit("fvociEquityFairValueChange", MAX),
        credit("fvociEquityCost", TWICE),
      ),
      ociTransfer(MAX, false),
    ],
  },
};

export const fa17Limits = { worthless, widest };
