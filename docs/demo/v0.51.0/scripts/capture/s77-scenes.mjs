import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.51.0 scenes 130-132: MA-32 enterprise valuation (FAMA-73), MA-33 product pricing (FAMA-76) and FA-38 lessor lease (FAMA-75). Ids, labels and classes come from packages/web/src/{enterprise-valuation,product-pricing,lessor-lease}; proven only by the gate-2 real-browser run (D1036 ①). FA-37 needs no scene of its own: its host company is generated with the other three (scenes 01 and 110 count the rows, 110 reads the section totals). ----
const EV_ROUTE = /^#\/management\/enterprise-valuation(\?|$)/u;
const PP_ROUTE = /^#\/management\/product-pricing(\?|$)/u;
const LL_ROUTE = /^#\/lessor-lease(\?|$)/u;
const EXPLAIN_EV = both("解读企业价值评估", "Interpret the enterprise valuation");
const EXPLAIN_PP = both("解读产品定价", "Interpret the product pricing");
const EXPLAIN_LL = both("解读出租人租赁", "Interpret the lessor lease");

const evResults = (page) => page.locator(".ev-results-body");
const ppResults = (page) => page.locator(".pp-results-body");
const llResults = (page) => page.locator(".ll-results-body");

// Scene 130 (MA-32): free cash flows 600 / 700 / 800, WACC 10 %, g 5 %, net debt 3,000: present value of the forecast 1,725.01, terminal value 16,800.00, its present value 12,622.09, enterprise value 14,347.10, equity value 11,347.10. 130b: g 12 % is not below WACC, the model does not apply and ✦ is blocked.
export async function ma32EnterpriseValuation(args) {
  await calculatorInterpret(args, {
    id: "MA-32",
    figure: money("14,347.10"),
    explain: EXPLAIN_EV,
    name: "130-ma32-enterprise-valuation",
    route: EV_ROUTE,
    answerFigure: [plain("14347.10"), plain("11347.10"), plain("16800.00")],
    anchor: () => evResults(args.page),
    also: resultFigures(evResults, "MA-32 result", ["1,725.01", "16,800.00", "12,622.09", "14,347.10", "11,347.10"]),
    still: true,
  });
}

export const ma32Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-32",
    route: EV_ROUTE,
    field: "#ev-growthRate",
    value: "12",
    explain: EXPLAIN_EV,
    noteSelector: "section.ev-results > p.ev-note:first-of-type",
    name: "130b-ma32-out-of-scope-blocked",
  });

// Scene 131 (MA-33): direct materials 60, labour 30, variable overhead 10, fixed overhead 400,000, 10,000 units: full cost 140.00, full-cost price 182.00 at 30 %, variable cost 100.00, variable-cost price 170.00 at 70 %, target price 175.00 and cost-plus margin 40.00. 131b: direct materials emptied names the field and blocks ✦.
export async function ma33ProductPricing(args) {
  await calculatorInterpret(args, {
    id: "MA-33",
    figure: money("182.00"),
    explain: EXPLAIN_PP,
    name: "131-ma33-product-pricing",
    route: PP_ROUTE,
    answerFigure: [plain("182.00"), plain("170.00"), plain("140.00")],
    anchor: () => ppResults(args.page),
    also: resultFigures(ppResults, "MA-33 result", ["140.00", "131.25", "8.75", "182.00", "170.00", "43.75", "100.00", "40.00"]),
    still: true,
  });
}

export const ma33Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-33",
    route: PP_ROUTE,
    field: "#pp-directMaterials",
    explain: EXPLAIN_PP,
    noteSelector: "section.pp-results > p.pp-note:first-of-type",
    name: "131b-ma33-missing-field-blocked",
  });

// Scene 132 (FA-38): rent 100,000 for 5 years at 6 %, unguaranteed residual 20,000, life 6 years: minimum payments' present value 421,236.38, net investment 436,181.54, gross 520,000.00, unearned finance income 83,818.46. 132b: 7 periods outlast the 6-year life, which is out of scope, and ✦ is blocked.
export async function fa38LessorLease(args) {
  await calculatorInterpret(args, {
    id: "FA-38",
    figure: money("436,181.54"),
    explain: EXPLAIN_LL,
    name: "132-fa38-lessor-lease",
    route: LL_ROUTE,
    answerFigure: [plain("436181.54"), plain("83818.46"), plain("421236.38")],
    anchor: () => llResults(args.page),
    also: resultFigures(llResults, "FA-38 result", ["421,236.38", "436,181.54", "520,000.00", "83,818.46", "26,170.89", "362,352.43"]),
    still: true,
  });
}

export const fa38Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-38",
    route: LL_ROUTE,
    field: "#ll-periods",
    value: "7",
    explain: EXPLAIN_LL,
    noteSelector: "section.ll-results > p.ll-note:first-of-type",
    name: "132b-fa38-out-of-scope-blocked",
  });
