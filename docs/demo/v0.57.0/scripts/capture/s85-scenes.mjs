import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.55.0 scenes 146-149: FA-44 variable consideration (FAMA-90), MA-42 working capital financing strategy (FAMA-91), FA-45 customer loyalty points (FAMA-92) and MA-43 safety stock (FAMA-93). Ids, labels and classes come from packages/web/src/{variable-consideration,working-capital-financing,customer-loyalty-points,safety-stock} (prefixes vc-, wcf-, clp-, ss-); the figures from the textbook-walkthrough-{fa44,ma42,fa45,ma43}.ts comments. Proven only by the gate-2 real-browser run (D1036 ①). ----
const VC_ROUTE = /^#\/variable-consideration(\?|$)/u;
const WCF_ROUTE = /^#\/management\/working-capital-financing(\?|$)/u;
const CLP_ROUTE = /^#\/customer-loyalty-points(\?|$)/u;
const SS_ROUTE = /^#\/management\/safety-stock(\?|$)/u;
const EXPLAIN_VC = both("解读可变对价", "Interpret the variable consideration");
const EXPLAIN_WCF = both("解读营运资本筹资策略", "Interpret the working capital financing strategy");
const EXPLAIN_CLP = both("解读奖励积分", "Interpret the loyalty points");
const EXPLAIN_SS = both("解读保险储备", "Interpret the safety stock");

const body = (prefix) => (page) => page.locator(`.${prefix}-results-body`);
const noteOf = (prefix) => `section.${prefix}-results > p.${prefix}-note:first-of-type`;

// Scene 146 (FA-44): the sample's expected value 130,000.00, most likely amount 200,000.00, amount included 100,000.00 and transaction price 1,100,000.00. 146b: an emptied constraint amount blocks ✦.
export async function fa44VariableConsideration(args) {
  await calculatorInterpret(args, {
    id: "FA-44",
    figure: money("1,100,000.00"),
    explain: EXPLAIN_VC,
    name: "146-fa44-variable-consideration",
    route: VC_ROUTE,
    answerFigure: [plain("130000.00"), plain("100000.00"), plain("1100000.00")],
    anchor: () => body("vc")(args.page),
    also: resultFigures(body("vc"), "FA-44 result", ["130,000.00", "200,000.00", "100,000.00", "1,100,000.00"]),
    still: true,
  });
}

export const fa44Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-44",
    route: VC_ROUTE,
    field: "#vc-constraintAmount",
    explain: EXPLAIN_VC,
    noteSelector: noteOf("vc"),
    name: "146b-fa44-missing-field-blocked",
  });

// Scene 147 (MA-42): the sample's long-term sources 7,500,000.00, ratios 1.25 (trough) and 0.50 (peak), idle funds 500,000.00 and peak temporary debt 2,500,000.00. 147b: an emptied equity blocks ✦.
export async function ma42WorkingCapitalFinancing(args) {
  await calculatorInterpret(args, {
    id: "MA-42",
    figure: money("7,500,000.00"),
    explain: EXPLAIN_WCF,
    name: "147-ma42-working-capital-financing",
    route: WCF_ROUTE,
    answerFigure: [plain("7500000.00"), plain("500000.00"), plain("2500000.00")],
    anchor: () => body("wcf")(args.page),
    also: resultFigures(body("wcf"), "MA-42 result", ["7,500,000.00", "1.25", "0.50", "500,000.00", "2,500,000.00"]),
    still: true,
  });
}

export const ma42Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-42",
    route: WCF_ROUTE,
    field: "#wcf-equity",
    explain: EXPLAIN_WCF,
    noteSelector: noteOf("wcf"),
    name: "147b-ma42-missing-field-blocked",
  });

// Scene 148 (FA-45): the sample's points revenue: 9,500.00 redeemed, 91,324.20 allocated to the goods and 8,675.80 to the points, 4,109.59 this period and a contract liability of 4,566.21. 148b: an emptied contract price blocks ✦.
export async function fa45CustomerLoyaltyPoints(args) {
  await calculatorInterpret(args, {
    id: "FA-45",
    figure: money("4,566.21"),
    explain: EXPLAIN_CLP,
    name: "148-fa45-customer-loyalty-points",
    route: CLP_ROUTE,
    answerFigure: [plain("91324.20"), plain("8675.80"), plain("4109.59"), plain("4566.21")],
    anchor: () => body("clp")(args.page),
    also: resultFigures(body("clp"), "FA-45 result", ["91,324.20", "8,675.80", "4,109.59", "4,566.21"]),
    still: true,
  });
}

export const fa45Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-45",
    route: CLP_ROUTE,
    field: "#clp-contractPrice",
    explain: EXPLAIN_CLP,
    noteSelector: noteOf("clp"),
    name: "148b-fa45-missing-field-blocked",
  });

// Scene 149 (MA-43): the sample's mean demand 100.00, lowest-cost option with reorder point 110.00, stockout cost 24.00, carrying cost 30.00, total cost 54.00 and safety stock 10.00. 149b: emptied orders per year block ✦.
export async function ma43SafetyStock(args) {
  await calculatorInterpret(args, {
    id: "MA-43",
    figure: money("54.00"),
    explain: EXPLAIN_SS,
    name: "149-ma43-safety-stock",
    route: SS_ROUTE,
    answerFigure: [plain("100.00"), plain("110.00"), plain("54.00"), plain("10.00")],
    anchor: () => body("ss")(args.page),
    also: resultFigures(body("ss"), "MA-43 result", ["100.00", "110.00", "24.00", "30.00", "54.00", "10.00"]),
    still: true,
  });
}

export const ma43Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-43",
    route: SS_ROUTE,
    field: "#ss-ordersPerYear",
    explain: EXPLAIN_SS,
    noteSelector: noteOf("ss"),
    name: "149b-ma43-missing-field-blocked",
  });
