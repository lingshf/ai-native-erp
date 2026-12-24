import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.52.0 scenes 133-137: MA-34 lease or buy (FAMA-77), MA-35 option valuation (FAMA-78), MA-36 sustainable growth (FAMA-80), FA-39 business combination (FAMA-79) and MA-37 short-term financing (FAMA-81). Ids, labels and classes come from packages/web/src/{lease-or-buy,option-valuation,sustainable-growth,business-combination,short-term-financing}; proven only by the gate-2 real-browser run (D1036 ①). ----
const LB_ROUTE = /^#\/management\/lease-or-buy(\?|$)/u;
const OV_ROUTE = /^#\/management\/option-valuation(\?|$)/u;
const SG_ROUTE = /^#\/management\/sustainable-growth(\?|$)/u;
const BCM_ROUTE = /^#\/business-combination(\?|$)/u;
const STF_ROUTE = /^#\/management\/short-term-financing(\?|$)/u;
const EXPLAIN_LB = both("解读租赁或购买决策", "Interpret the lease-or-buy decision");
const EXPLAIN_OV = both("解读期权价值评估", "Interpret the option valuation");
const EXPLAIN_SG = both("解读可持续增长率", "Interpret the sustainable growth rate");
const EXPLAIN_BCM = both("解读企业合并", "Interpret the business combination");
const EXPLAIN_STF = both("解读短期筹资决策", "Interpret the short-term financing choice");

const lbResults = (page) => page.locator(".lb-results-body");
const ovResults = (page) => page.locator(".ov-results-body");
const sgResults = (page) => page.locator(".sg-results-body");
const bcmResults = (page) => page.locator(".bcm-results-body");
const stfResults = (page) => page.locator(".stf-results-body");

// Scene 133 (MA-34): cost 1,200,000, tax life 8, lease 6 years, rent 230,000, residual 200,000, tax 25 %, borrowing 8 %, residual rate 12 %: net advantage of leasing 53,382.00, PV of after-tax rent 848,234.25, net cost of buying 901,616.25. 133b: a lease term of 9 years outlasts the 8-year tax life, so ✦ is blocked.
export async function ma34LeaseOrBuy(args) {
  await calculatorInterpret(args, {
    id: "MA-34",
    figure: money("53,382.00"),
    explain: EXPLAIN_LB,
    name: "133-ma34-lease-or-buy",
    route: LB_ROUTE,
    answerFigure: [plain("53382.00"), plain("848234.25"), plain("901616.25")],
    anchor: () => lbResults(args.page),
    also: resultFigures(lbResults, "MA-34 result", ["53,382.00", "848,234.25", "901,616.25"]),
    still: true,
  });
}

export const ma34Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-34",
    route: LB_ROUTE,
    field: "#lb-leaseTerm",
    value: "9",
    explain: EXPLAIN_LB,
    noteSelector: "section.lb-results > p.lb-note:first-of-type",
    name: "133b-ma34-lease-beyond-tax-life-blocked",
  });

// Scene 134 (MA-35): stock 60, up 25 %, down 20 %, strike 62, r 3 %: up/down price 75.00 / 48.00, hedge ratio 0.4815, borrowing 22.44, call 6.45, put 6.65. 134b: a risk-free rate of 30 % is not below the up move, so ✦ is blocked.
export async function ma35OptionValuation(args) {
  await calculatorInterpret(args, {
    id: "MA-35",
    figure: money("6.45"),
    explain: EXPLAIN_OV,
    name: "134-ma35-option-valuation",
    route: OV_ROUTE,
    answerFigure: [plain("75.00"), plain("48.00"), plain("6.45"), plain("6.65")],
    anchor: () => ovResults(args.page),
    also: resultFigures(ovResults, "MA-35 result", ["75.00", "48.00", "0.4815", "22.44", "6.45", "6.65"]),
    still: true,
  });
}

export const ma35Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-35",
    route: OV_ROUTE,
    field: "#ov-riskFreeRate",
    value: "30",
    explain: EXPLAIN_OV,
    noteSelector: "section.ov-results > p.ov-note:first-of-type",
    name: "134b-ma35-rate-not-below-up-move-blocked",
  });

// Scene 135 (MA-36): margin 10 %, turnover 1, multiplier 2, retention 40 %: return on equity 20.00 %, sustainable growth 8.70 %. 135b: profit margin emptied names the field and blocks ✦.
export async function ma36SustainableGrowth(args) {
  await calculatorInterpret(args, {
    id: "MA-36",
    figure: money("8.70"),
    explain: EXPLAIN_SG,
    name: "135-ma36-sustainable-growth",
    route: SG_ROUTE,
    answerFigure: [plain("20.00"), plain("8.70")],
    anchor: () => sgResults(args.page),
    also: resultFigures(sgResults, "MA-36 result", ["20.00", "8.70"]),
    still: true,
  });
}

export const ma36Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-36",
    route: SG_ROUTE,
    field: "#sg-profitMargin",
    explain: EXPLAIN_SG,
    noteSelector: "section.sg-results > p.sg-note:first-of-type",
    name: "135b-ma36-missing-field-blocked",
  });

// Scene 136 (FA-39): 9,000,000 for 80 % of an acquiree with book net assets 8,000,000 and fair value 10,000,000, not under common control: share of fair value 8,000,000.00, non-controlling interest 2,000,000.00, goodwill 1,000,000.00. 136b: an empty consideration names the field and blocks ✦.
export async function fa39BusinessCombination(args) {
  await calculatorInterpret(args, {
    id: "FA-39",
    figure: money("9,000,000.00"),
    explain: EXPLAIN_BCM,
    name: "136-fa39-business-combination",
    route: BCM_ROUTE,
    answerFigure: [plain("9000000.00"), plain("8000000.00"), plain("1000000.00"), plain("2000000.00")],
    anchor: () => bcmResults(args.page),
    also: resultFigures(bcmResults, "FA-39 result", ["9,000,000.00", "8,000,000.00", "1,000,000.00", "2,000,000.00"]),
    still: true,
  });
}

export const fa39Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-39",
    route: BCM_ROUTE,
    field: "#bcm-consideration",
    explain: EXPLAIN_BCM,
    noteSelector: "section.bcm-results > p.bcm-note:first-of-type",
    name: "136b-fa39-missing-field-blocked",
  });

// Scene 137 (MA-37): discount 2 % within 10 days, credit 30 days, loan 12 %, compensating balance 20 %: cost of giving up the discount 36.73 %, effective loan rate 15.00 %. 137b: a credit period of 10 days is not later than the discount period, so ✦ is blocked.
export async function ma37ShortTermFinancing(args) {
  await calculatorInterpret(args, {
    id: "MA-37",
    figure: money("36.73"),
    explain: EXPLAIN_STF,
    name: "137-ma37-short-term-financing",
    route: STF_ROUTE,
    answerFigure: [plain("36.73"), plain("15.00")],
    anchor: () => stfResults(args.page),
    also: resultFigures(stfResults, "MA-37 result", ["36.73", "15.00"]),
    still: true,
  });
}

export const ma37Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-37",
    route: STF_ROUTE,
    field: "#stf-creditDays",
    value: "10",
    explain: EXPLAIN_STF,
    noteSelector: "section.stf-results > p.stf-note:first-of-type",
    name: "137b-ma37-credit-not-after-discount-blocked",
  });
