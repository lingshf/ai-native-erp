// FA-10 (FAMA-25, D994): the task book's six contrasts, beside fa10-profit-appropriation.ts so that
// file stays within 250 lines. Every expected value is a hand-calculated constant (D841).
import {
  closeProfit,
  cr,
  discretionary,
  dividends,
  dr,
  type Fa10Entry,
  type Fa10EntryLine,
  fa10ProfitAppropriation,
  type ProfitAppropriationExpectation,
  type ProfitAppropriationSampleInputs,
  statutory,
} from "./fa10-profit-appropriation.ts";

const base = fa10ProfitAppropriation;
type Contrast = {
  inputs: ProfitAppropriationSampleInputs;
  expected: ProfitAppropriationExpectation | { status: "invalid"; issues: readonly unknown[] };
};
const transfer = (total: string, ...lines: Fa10EntryLine[]): Fa10Entry => ({
  kind: "transferToUndistributed",
  lines: [dr("undistributedProfit", total), ...lines],
});

/** The task book's six contrasts, each with the inputs it changes (shown layer). */
export const fa10Contrasts = {
  // 1. Balance 195,000: room 200,000 − 195,000 = 5,000 caps the statutory reserve.
  capped: {
    inputs: { ...base.inputs, statutoryReserveBalance: "195000.00" },
    expected: {
      ...base.expected,
      statutoryRoom: "5000.00",
      statutoryReserve: "5000.00",
      statutoryCapped: true,
      availableToInvestors: "118500.00", // 130,000 − 5,000 − 6,500
      endingRetained: "58500.00", // 118,500 − 60,000
      entries: [
        closeProfit("150000.00"),
        statutory("5000.00"),
        discretionary("6500.00"),
        dividends("60000.00"),
        transfer(
          "71500.00", // 5,000 + 6,500 + 60,000
          cr("statutoryAppropriation", "5000.00"),
          cr("discretionaryAppropriation", "6500.00"),
          cr("dividendAppropriation", "60000.00"),
        ),
      ],
    },
  },
  // 2. A loss of 200,000 brought forward: the profit only makes good 150,000 of it.
  lossForwardDividends: {
    inputs: { ...base.inputs, openingRetained: "-200000.00" },
    expected: {
      status: "invalid",
      issues: [{ field: "dividends", code: "dividends_exceed_distributable" }],
    },
  },
  lossForward: {
    inputs: { ...base.inputs, openingRetained: "-200000.00", dividends: "0.00" },
    expected: {
      ...base.expected,
      lossRecovered: "150000.00", // min(150,000, 200,000)
      appropriationBase: "0.00", // max(0, 150,000 − 200,000)
      statutoryReserve: "0.00",
      discretionaryReserve: "0.00",
      distributable: "-50000.00", // −200,000 + 150,000
      availableToInvestors: "-50000.00",
      dividends: "0.00",
      endingRetained: "-50000.00",
      entries: [closeProfit("150000.00")],
    },
  },
  // 3. Retained profit of 30,000 brought forward: nothing to make good.
  profitForward: {
    inputs: { ...base.inputs, openingRetained: "30000.00" },
    expected: {
      ...base.expected,
      lossRecovered: "0.00",
      appropriationBase: "150000.00",
      statutoryReserve: "15000.00", // 10% × 150,000
      discretionaryReserve: "7500.00", // 5% × 150,000
      distributable: "180000.00", // 30,000 + 150,000
      availableToInvestors: "157500.00", // 180,000 − 15,000 − 7,500
      endingRetained: "97500.00", // 157,500 − 60,000
      entries: [
        closeProfit("150000.00"),
        statutory("15000.00"),
        discretionary("7500.00"),
        dividends("60000.00"),
        transfer(
          "82500.00", // 15,000 + 7,500 + 60,000
          cr("statutoryAppropriation", "15000.00"),
          cr("discretionaryAppropriation", "7500.00"),
          cr("dividendAppropriation", "60000.00"),
        ),
      ],
    },
  },
  // 4. A loss year: the closing entry runs the other way and nothing is appropriated.
  lossYear: {
    inputs: {
      ...base.inputs,
      netProfit: "-10000.00",
      openingRetained: "30000.00",
      dividends: "0.00",
    },
    expected: {
      ...base.expected,
      lossRecovered: "0.00",
      appropriationBase: "0.00", // max(0, −10,000 + 0)
      statutoryReserve: "0.00",
      discretionaryReserve: "0.00",
      distributable: "20000.00", // 30,000 − 10,000
      availableToInvestors: "20000.00",
      dividends: "0.00",
      endingRetained: "20000.00",
      entries: [
        {
          kind: "closeProfit",
          lines: [dr("undistributedProfit", "10000.00"), cr("currentYearProfit", "10000.00")],
        },
      ],
    },
  },
  // 5. Rates of 100% and 100%: the discretionary reserve is limited to what is left, 0.00.
  overRates: {
    inputs: {
      openingRetained: "0.00",
      netProfit: "100.00",
      statutoryRate: "100",
      statutoryCapRatio: "100",
      statutoryReserveBalance: "0.00",
      registeredCapital: "1000.00",
      discretionaryRate: "100",
      dividends: "0.00",
    },
    expected: {
      status: "value",
      lossRecovered: "0.00",
      appropriationBase: "100.00",
      statutoryRoom: "1000.00", // 100% × 1,000 − 0
      statutoryReserve: "100.00",
      statutoryCapped: false,
      discretionaryReserve: "0.00", // min(100.00, 100.00 − 100.00)
      discretionaryLimited: true,
      distributable: "100.00",
      availableToInvestors: "0.00",
      dividends: "0.00",
      endingRetained: "0.00",
      entries: [
        closeProfit("100.00"),
        statutory("100.00"),
        transfer("100.00", cr("statutoryAppropriation", "100.00")),
      ],
    },
  },
  // 6. One cent at 50% and 50%: each rounds to 0.01, but the second has only 0.00 left.
  roundingPerStep: {
    inputs: {
      openingRetained: "0.00",
      netProfit: "0.01",
      statutoryRate: "50",
      statutoryCapRatio: "50",
      statutoryReserveBalance: "0.00",
      registeredCapital: "400000.00",
      discretionaryRate: "50",
      dividends: "0.00",
    },
    expected: {
      status: "value",
      lossRecovered: "0.00",
      appropriationBase: "0.01",
      statutoryRoom: "200000.00", // 50% × 400,000 − 0
      statutoryReserve: "0.01", // round(0.005), half a cent up
      statutoryCapped: false,
      discretionaryReserve: "0.00", // min(round(0.005) = 0.01, 0.01 − 0.01)
      discretionaryLimited: true,
      distributable: "0.01",
      availableToInvestors: "0.00",
      dividends: "0.00",
      endingRetained: "0.00",
      entries: [
        closeProfit("0.01"),
        statutory("0.01"),
        transfer("0.01", cr("statutoryAppropriation", "0.01")),
      ],
    },
  },
} as const satisfies Record<string, Contrast>;
