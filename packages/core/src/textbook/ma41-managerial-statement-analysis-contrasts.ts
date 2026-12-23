// MA-41 (FAMA-89, D1337): the task book's contrasts a–k, z′, u, o, r, x2′, x3′ and w (the rule
// breaks x1–x3″ and the field errors n1–n8 are in ma41-managerial-statement-analysis.ts), every
// figure from the exact-fraction script design/tasks/FAMA-89-evidence/recompute-fama89.py (D841,
// rule 34). Each row is this year's [E, N, PM, AT, RNOA, i, s, L, c, ROE], then F1 and F2, then
// e1, e2, e3 and the change, then the claims; only this year changes unless noted. The sample,
// a, b, c, d, e, f, g, h, j and k witness the eleven reachable claim pairs; c, g and k tie
// exactly; h's spread is exactly 0 while z′'s shows 0.00 yet is positive; r shows effects that
// sum to 0.10 beside a change of 0.11.
import {
  ma41Claims as claims,
  ma41Contrast as contrast,
} from "./ma41-managerial-statement-analysis.ts";
import type { ManagerialStatementAnalysisContrast } from "./managerial-statement-analysis-types.ts";

const equity = "1500000.00";

export const ma41Contrasts = {
  // a. P1 270,000: RNOA falls to 10%, operations lead.
  operatingDown: contrast(
    { currentOperatingProfit: "270000" },
    [equity, "186000.00", "3.57", "2.80", "10.00", "7.00", "3.00", "0.80", "2.40", "12.40"],
    ["12.00", "11.50"],
    ["-7.50", "-0.50", "0.90", "-7.10"],
    claims("positive", "operating"),
  ),
  // b. P1 405,000, I1 144,000: RNOA unchanged, the interest rate leads.
  interestRateLeads: contrast(
    { currentOperatingProfit: "405000", currentInterest: "144000" },
    [equity, "261000.00", "5.36", "2.80", "15.00", "12.00", "3.00", "0.80", "2.40", "17.40"],
    ["19.50", "16.50"],
    ["0.00", "-3.00", "0.90", "-2.10"],
    claims("positive", "interestRate"),
  ),
  // c. I1 108,000: the three effects are exactly equal in size.
  tied: contrast(
    { currentInterest: "108000" },
    [equity, "270000.00", "5.00", "2.80", "14.00", "9.00", "5.00", "0.80", "4.00", "18.00"],
    ["18.00", "16.50"],
    ["-1.50", "-1.50", "1.50", "-1.50"],
    claims("positive", "tie"),
  ),
  // d. P1 135,000: RNOA 5% is below the interest rate 7%.
  negativeOperating: contrast(
    { currentOperatingProfit: "135000" },
    [equity, "51000.00", "1.79", "2.80", "5.00", "7.00", "-2.00", "0.80", "-1.60", "3.40"],
    ["4.50", "4.00"],
    ["-15.00", "-0.50", "-0.60", "-16.10"],
    claims("negative", "operating"),
  ),
  // e. P1 405,000, I1 192,000: a negative spread, the interest rate leads.
  negativeInterestRate: contrast(
    { currentOperatingProfit: "405000", currentInterest: "192000" },
    [equity, "213000.00", "5.36", "2.80", "15.00", "16.00", "-1.00", "0.80", "-0.80", "14.20"],
    ["19.50", "14.50"],
    ["0.00", "-5.00", "-0.30", "-5.30"],
    claims("negative", "interestRate"),
  ),
  // f. Net profit -5,000 and leverage 20: ROE -5%, leverage leads.
  negativeProfit: contrast(
    {
      currentOperatingProfit: "315000",
      currentInterest: "320000",
      currentNetOperatingAssets: "2100000",
      currentNetDebt: "2000000",
    },
    [
      "100000.00",
      "-5000.00",
      "4.17",
      "3.60",
      "15.00",
      "16.00",
      "-1.00",
      "20.00",
      "-20.00",
      "-5.00",
    ],
    ["19.50", "14.50"],
    ["0.00", "-5.00", "-19.50", "-24.50"],
    claims("negative", "leverage"),
  ),
  // g. Leverage 5.50: the interest rate and leverage tie exactly.
  negativeTied: contrast(
    {
      currentOperatingProfit: "390000",
      currentInterest: "352000",
      currentNetOperatingAssets: "2600000",
      currentNetDebt: "2200000",
    },
    ["400000.00", "38000.00", "5.16", "2.91", "15.00", "16.00", "-1.00", "5.50", "-5.50", "9.50"],
    ["19.50", "14.50"],
    ["0.00", "-5.00", "-5.00", "-10.00"],
    claims("negative", "tie"),
  ),
  // h. P1 189,000: the spread is exactly 0, operations lead.
  zeroSpread: contrast(
    { currentOperatingProfit: "189000" },
    [equity, "105000.00", "2.50", "2.80", "7.00", "7.00", "0.00", "0.80", "0.00", "7.00"],
    ["7.50", "7.00"],
    ["-12.00", "-0.50", "0.00", "-12.50"],
    claims("zero", "operating"),
  ),
  // j. P1 405,000, I1 180,000: R = i = 15%, the interest rate leads.
  zeroInterestRate: contrast(
    { currentOperatingProfit: "405000", currentInterest: "180000" },
    [equity, "225000.00", "5.36", "2.80", "15.00", "15.00", "0.00", "0.80", "0.00", "15.00"],
    ["19.50", "15.00"],
    ["0.00", "-4.50", "0.00", "-4.50"],
    claims("zero", "interestRate"),
  ),
  // k. P1 526,500, I1 234,000: R = i = 19.5%, operations and the interest rate tie exactly.
  zeroTied: contrast(
    { currentOperatingProfit: "526500", currentInterest: "234000" },
    [equity, "292500.00", "6.96", "2.80", "19.50", "19.50", "0.00", "0.80", "0.00", "19.50"],
    ["26.25", "19.50"],
    ["6.75", "-6.75", "0.00", "0.00"],
    claims("zero", "tie"),
  ),
  // z′. P1 189,000.01: the spread shows 0.00 but is exactly positive; shown as h.
  spreadJustPositive: contrast(
    { currentOperatingProfit: "189000.01" },
    [equity, "105000.01", "2.50", "2.80", "7.00", "7.00", "0.00", "0.80", "0.00", "7.00"],
    ["7.50", "7.00"],
    ["-12.00", "-0.50", "0.00", "-12.50"],
    claims("positive", "operating"),
  ),
  // u. This year the same as the prior: all three effects are 0, a tie.
  unchanged: contrast(
    {
      currentRevenue: "6000000",
      currentOperatingProfit: "360000",
      currentInterest: "48000",
      currentNetOperatingAssets: "2400000",
      currentNetDebt: "800000",
    },
    ["1600000.00", "312000.00", "6.00", "2.50", "15.00", "6.00", "9.00", "0.50", "4.50", "19.50"],
    ["19.50", "19.50"],
    ["0.00", "0.00", "0.00", "0.00"],
    claims("positive", "tie"),
  ),
  // o. P1 0 and I1 0, the lower bounds: net profit 0.
  zeroAtFloor: contrast(
    { currentOperatingProfit: "0", currentInterest: "0" },
    [equity, "0.00", "0.00", "2.80", "0.00", "0.00", "0.00", "0.80", "0.00", "0.00"],
    ["-3.00", "0.00"],
    ["-22.50", "3.00", "0.00", "-19.50"],
    claims("zero", "operating"),
  ),
  // r. P1 378,075: the shown effects sum to 0.10 but the change shows 0.11; 14.00 + 5.60 ≠ 19.61.
  roundingGap: contrast(
    { currentOperatingProfit: "378075" },
    [equity, "294075.00", "5.00", "2.80", "14.00", "7.00", "7.00", "0.80", "5.60", "19.61"],
    ["18.00", "17.50"],
    ["-1.50", "-0.50", "2.10", "0.11"],
    claims("positive", "leverage"),
  ),
  // x2′. I1 1,200,000, an interest rate of exactly 100%, is allowed. The book's table says
  // leverage leads; the exact effects make the interest rate lead (reported to the TL).
  interestAtHundred: contrast(
    { currentInterest: "1200000" },
    [equity, "-822000.00", "5.00", "2.80", "14.00", "100.00", "-86.00", "0.80", "-68.80", "-54.80"],
    ["18.00", "-29.00"],
    ["-1.50", "-47.00", "-25.80", "-74.30"],
    claims("negative", "interestRate"),
  ),
  // x3′. D1 2,673,267.32: leverage shows 100.00 yet is exactly below 100, so rule 3 allows it.
  leverageBelowHundred: contrast(
    { currentNetDebt: "2673267.32" },
    [
      "26732.68",
      "294000.00",
      "5.00",
      "2.80",
      "14.00",
      "3.14",
      "10.86",
      "100.00",
      "1085.78",
      "1099.78",
    ],
    ["18.00", "19.43"],
    ["-1.50", "1.43", "1080.35", "1080.28"],
    claims("positive", "leverage"),
  ),
  // w. The widest tables, on the bounds of rules 2 and 3: 15, 12 and 13 characters; both years change.
  widest: contrast(
    {
      priorRevenue: "101000000",
      priorOperatingProfit: "101000000",
      priorInterest: "0",
      priorNetOperatingAssets: "1010000",
      priorNetDebt: "1000000",
      currentRevenue: "0.01",
      currentOperatingProfit: "0",
      currentInterest: "990099009",
      currentNetOperatingAssets: "999999999.09",
      currentNetDebt: "990099009",
    },
    [
      "9900990.09",
      "-990099009.00",
      "0.00",
      "0.00",
      "0.00",
      "100.00",
      "-100.00",
      "100.00",
      "-10000.00",
      "-10000.00",
    ],
    ["0.00", "-10000.00"],
    ["-1010000.00", "-10000.00", "0.00", "-1020000.00"],
    claims("negative", "operating"),
    [
      "10000.00",
      "101000000.00",
      "100.00",
      "100.00",
      "10000.00",
      "0.00",
      "10000.00",
      "100.00",
      "1000000.00",
      "1010000.00",
    ],
  ),
} as const satisfies Record<string, ManagerialStatementAnalysisContrast>;
