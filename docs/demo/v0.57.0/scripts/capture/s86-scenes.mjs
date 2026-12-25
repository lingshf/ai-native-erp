import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.56.0 scenes 150-151: FA-46 sales with right of return (FAMA-94) and MA-44 gradual supply and make-or-buy (FAMA-95). Ids, labels and classes come from packages/web/src/{sales-with-right-of-return,gradual-supply} (prefixes swr-, gs-; both pages use the shared calculator-results skeleton); the figures from the textbook-walkthrough-{fa46,ma44}.ts comments. Proven only by the gate-2 real-browser run (D1036 ①). ----
const SWR_ROUTE = /^#\/sales-with-right-of-return(\?|$)/u;
const GS_ROUTE = /^#\/management\/gradual-supply(\?|$)/u;
const EXPLAIN_SWR = both("解读附退货条款的销售", "Interpret the sale with right of return");
const EXPLAIN_GS = both("解读陆续供应与自制外购", "Interpret gradual supply and make-or-buy");

const body = (prefix) => (page) => page.locator(`.${prefix}-results-body`);
const noteOf = (prefix) => `section.${prefix}-results > p.${prefix}-note:first-of-type`;

// Scene 150 (FA-46): the sample's refund liability 500,000.00 and cost receivable 400,000.00 at sale, 75,000.00 and 60,000.00 left after the 600 returns, and cumulative revenue 2,200,000.00 and cost 1,760,000.00. 150b: an emptied units returned blocks ✦.
export async function fa46SalesWithRightOfReturn(args) {
  await calculatorInterpret(args, {
    id: "FA-46",
    figure: money("2,200,000.00"),
    explain: EXPLAIN_SWR,
    name: "150-fa46-sales-with-right-of-return",
    route: SWR_ROUTE,
    answerFigure: [plain("500000.00"), plain("125000.00"), plain("75000.00"), plain("2200000.00")],
    anchor: () => body("swr")(args.page),
    also: resultFigures(body("swr"), "FA-46 result", ["500,000.00", "400,000.00", "75,000.00", "60,000.00", "2,200,000.00", "1,760,000.00"]),
    still: true,
  });
}

export const fa46Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-46",
    route: SWR_ROUTE,
    field: "#swr-unitsReturned",
    explain: EXPLAIN_SWR,
    noteSelector: noteOf("swr"),
    name: "150b-fa46-missing-field-blocked",
  });

// Scene 151 (MA-44): the sample's making lot 3,000.00 (total 12,240.00) against buying lot 300.00 (total 14,640.00), inventory cost 1,440.00 against 240.00 and 60.00 delivery days. 151b: an emptied annual demand blocks ✦.
export async function ma44GradualSupply(args) {
  await calculatorInterpret(args, {
    id: "MA-44",
    figure: money("12,240.00"),
    explain: EXPLAIN_GS,
    name: "151-ma44-gradual-supply",
    route: GS_ROUTE,
    answerFigure: [plain("3000.00"), plain("12240.00"), plain("14640.00")],
    anchor: () => body("gs")(args.page),
    also: resultFigures(body("gs"), "MA-44 result", ["3,000.00", "60.00", "1,440.00", "12,240.00", "300.00", "240.00", "14,640.00"]),
    still: true,
  });
}

export const ma44Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-44",
    route: GS_ROUTE,
    field: "#gs-annualDemand",
    explain: EXPLAIN_GS,
    noteSelector: noteOf("gs"),
    name: "151b-ma44-missing-field-blocked",
  });
