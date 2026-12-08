// FA-17 (FAMA-35, D1068): contrasts 1–5, inputs not named are the sample's. Every expected value is
// a hand-calculated constant (D841); the arithmetic behind each is in the comment beside it.
import {
  credit,
  debit,
  dividendEntry,
  entry,
  fa17FirstChanges,
  fa17Inputs,
  fa17Rows,
  initialEntries,
  ociTransfer,
  row,
} from "./fa17-fair-value-investment.ts";
import type { FairValueInvestmentContrast } from "./fair-value-investment-types.ts";

const initial = initialEntries("500000.00", "2000.00", "502000.00");
const noCosts = initialEntries("500000.00", "0.00", "500000.00");

/** 1. Falling all the way: a loss in both columns, in profit or loss or in retained earnings. */
const falling: FairValueInvestmentContrast = {
  inputs: {
    ...fa17Inputs,
    fairValues: ["480000.00", "470000.00"],
    dividends: "0.00",
    disposalPrice: "465000.00",
  },
  expected: {
    fairValueRows: 2,
    schedule: [
      row(1, "480000.00", "-20000.00", "-22000.00", "-22000.00"),
      row(2, "470000.00", "-10000.00", "-10000.00", "-32000.00"),
    ],
    fvtpl: {
      initialAmount: "500000.00",
      transactionCostExpense: "2000.00",
      fairValueChangeTotal: "-30000.00",
      dividendIncome: "0.00",
      disposalGain: "-5000.00", // 465,000 − 470,000
      investmentIncomeTotal: "-7000.00", // −2,000 − 5,000
      profitOrLoss: "-37000.00",
    },
    fvoci: {
      initialAmount: "502000.00",
      ociTotal: "-32000.00", // 470,000 − 502,000
      dividendIncome: "0.00",
      disposalDifference: "-5000.00",
      ociTransferred: "-32000.00",
      retainedEarnings: "-37000.00",
      profitOrLoss: "0.00",
    },
    profitOrLossDifference: "-37000.00",
    fvtplEntries: [
      initial.fvtpl,
      entry(
        "firstFairValueChange",
        debit("fairValueChangeGain", "20000.00"),
        credit("tradingAssetFairValueChange", "20000.00"),
      ),
      entry(
        "disposal",
        debit("bank", "465000.00"),
        debit("tradingAssetFairValueChange", "30000.00"),
        debit("investmentIncome", "5000.00"),
        credit("tradingAssetCost", "500000.00"),
      ),
    ],
    fvociEntries: [
      initial.fvoci,
      entry(
        "firstFairValueChange",
        debit("otherComprehensiveIncome", "22000.00"),
        credit("fvociEquityFairValueChange", "22000.00"),
      ),
      entry(
        "disposal",
        debit("bank", "465000.00"),
        debit("fvociEquityFairValueChange", "32000.00"),
        debit("retainedEarnings", "5000.00"),
        credit("fvociEquityCost", "502000.00"),
      ),
      ociTransfer("32000.00", false),
    ],
  },
};

/** 2. Sold in the period of purchase: the disposal differences differ by the transaction costs. */
const soldAtOnce: FairValueInvestmentContrast = {
  inputs: { ...fa17Inputs, fairValues: [], dividends: "0.00", disposalPrice: "510000.00" },
  expected: {
    fairValueRows: 0,
    schedule: [],
    fvtpl: {
      initialAmount: "500000.00",
      transactionCostExpense: "2000.00",
      fairValueChangeTotal: "0.00",
      dividendIncome: "0.00",
      disposalGain: "10000.00", // 510,000 − 500,000
      investmentIncomeTotal: "8000.00",
      profitOrLoss: "8000.00",
    },
    fvoci: {
      initialAmount: "502000.00",
      ociTotal: "0.00",
      dividendIncome: "0.00",
      disposalDifference: "8000.00", // 510,000 − 502,000
      ociTransferred: "0.00",
      retainedEarnings: "8000.00",
      profitOrLoss: "0.00",
    },
    profitOrLossDifference: "8000.00",
    fvtplEntries: [
      initial.fvtpl,
      entry(
        "disposal",
        debit("bank", "510000.00"),
        credit("tradingAssetCost", "500000.00"),
        credit("investmentIncome", "10000.00"),
      ),
    ],
    fvociEntries: [
      initial.fvoci,
      entry(
        "disposal",
        debit("bank", "510000.00"),
        credit("fvociEquityCost", "502000.00"),
        credit("retainedEarnings", "8000.00"),
      ),
    ],
  },
};

/** 3. No transaction costs and no dividends: both columns' changes are equal. */
const noCostsNoDividends: FairValueInvestmentContrast = {
  inputs: { ...fa17Inputs, transactionCosts: "0.00", dividends: "0.00" },
  expected: {
    fairValueRows: 2,
    schedule: [
      row(1, "530000.00", "30000.00", "30000.00", "30000.00"),
      row(2, "515000.00", "-15000.00", "-15000.00", "15000.00"),
    ],
    fvtpl: {
      initialAmount: "500000.00",
      transactionCostExpense: "0.00",
      fairValueChangeTotal: "15000.00",
      dividendIncome: "0.00",
      disposalGain: "45000.00",
      investmentIncomeTotal: "45000.00",
      profitOrLoss: "60000.00",
    },
    fvoci: {
      initialAmount: "500000.00",
      ociTotal: "15000.00",
      dividendIncome: "0.00",
      disposalDifference: "45000.00",
      ociTransferred: "15000.00",
      retainedEarnings: "60000.00",
      profitOrLoss: "0.00",
    },
    profitOrLossDifference: "60000.00",
    fvtplEntries: [
      noCosts.fvtpl,
      fa17FirstChanges.fvtpl,
      entry(
        "disposal",
        debit("bank", "560000.00"),
        credit("tradingAssetCost", "500000.00"),
        credit("tradingAssetFairValueChange", "15000.00"),
        credit("investmentIncome", "45000.00"),
      ),
    ],
    fvociEntries: [
      noCosts.fvoci,
      entry(
        "firstFairValueChange",
        debit("fvociEquityFairValueChange", "30000.00"),
        credit("otherComprehensiveIncome", "30000.00"),
      ),
      entry(
        "disposal",
        debit("bank", "560000.00"),
        credit("fvociEquityCost", "500000.00"),
        credit("fvociEquityFairValueChange", "15000.00"),
        credit("retainedEarnings", "45000.00"),
      ),
      ociTransfer("15000.00", true),
    ],
  },
};

/** 4. Sold at the carrying amount: no disposal gain line, no retained-earnings line. */
const atCarryingAmount: FairValueInvestmentContrast = {
  inputs: { ...fa17Inputs, disposalPrice: "515000.00" },
  expected: {
    fairValueRows: 2,
    schedule: fa17Rows,
    fvtpl: {
      initialAmount: "500000.00",
      transactionCostExpense: "2000.00",
      fairValueChangeTotal: "15000.00",
      dividendIncome: "12000.00",
      disposalGain: "0.00",
      investmentIncomeTotal: "10000.00", // −2,000 + 12,000
      profitOrLoss: "25000.00",
    },
    fvoci: {
      initialAmount: "502000.00",
      ociTotal: "13000.00",
      dividendIncome: "12000.00",
      disposalDifference: "0.00",
      ociTransferred: "13000.00",
      retainedEarnings: "13000.00",
      profitOrLoss: "12000.00",
    },
    profitOrLossDifference: "13000.00",
    fvtplEntries: [
      initial.fvtpl,
      fa17FirstChanges.fvtpl,
      dividendEntry("12000.00"),
      entry(
        "disposal",
        debit("bank", "515000.00"),
        credit("tradingAssetCost", "500000.00"),
        credit("tradingAssetFairValueChange", "15000.00"),
      ),
    ],
    fvociEntries: [
      initial.fvoci,
      fa17FirstChanges.fvoci,
      dividendEntry("12000.00"),
      entry(
        "disposal",
        debit("bank", "515000.00"),
        credit("fvociEquityCost", "502000.00"),
        credit("fvociEquityFairValueChange", "13000.00"),
      ),
      ociTransfer("13000.00", true),
    ],
  },
};

export const fa17Contrasts = { falling, soldAtOnce, noCostsNoDividends, atCarryingAmount };
