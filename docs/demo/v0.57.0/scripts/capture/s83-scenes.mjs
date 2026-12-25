import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.54.0 scenes 140-145: FA-41 defined benefit plan (FAMA-84), MA-39 convertible bond financing (FAMA-85), MA-40 project sensitivity (FAMA-87), FA-42 cost to equity method (FAMA-86), FA-43 sale and leaseback (FAMA-88) and MA-41 managerial statement analysis (FAMA-89). Ids, labels and classes come from packages/web/src/{defined-benefit-plan,convertible-bond,project-sensitivity,equity-method-transition,sale-leaseback,managerial-statement-analysis} (prefixes dbp-, cvb-, pjs-, emt-, slb-, msa-); the figures from the textbook-walkthrough-{fa41,ma39,ma40,fa42,fa43,ma41}.ts comments. Proven only by the gate-2 real-browser run (D1036 ①). ----
const DBP_ROUTE = /^#\/defined-benefit-plan(\?|$)/u;
const CVB_ROUTE = /^#\/management\/convertible-bond(\?|$)/u;
const PJS_ROUTE = /^#\/management\/project-sensitivity(\?|$)/u;
const EMT_ROUTE = /^#\/equity-method-transition(\?|$)/u;
const SLB_ROUTE = /^#\/sale-leaseback(\?|$)/u;
const MSA_ROUTE = /^#\/management\/managerial-statement-analysis(\?|$)/u;
const EXPLAIN_DBP = both("解读设定受益计划", "Interpret the defined benefit plan");
const EXPLAIN_CVB = both("解读可转换债券筹资", "Interpret the convertible bond financing");
const EXPLAIN_PJS = both("解读投资项目敏感分析", "Interpret the project sensitivity analysis");
const EXPLAIN_EMT = both("解读成本法转为权益法", "Interpret the change from cost to equity method");
const EXPLAIN_SLB = both("解读售后租回", "Interpret the sale and leaseback");
const EXPLAIN_MSA = both("解读管理用财务报表分析", "Interpret the managerial statement analysis");

const body = (prefix) => (page) => page.locator(`.${prefix}-results-body`);
const noteOf = (prefix) => `section.${prefix}-results > p.${prefix}-note:first-of-type`;

// Scene 140 (FA-41): the sample's profit or loss 130.00, other comprehensive income 50.00 and closing net liability 280.00. 140b: an emptied current service cost names the field and blocks ✦.
export async function fa41DefinedBenefitPlan(args) {
  await calculatorInterpret(args, {
    id: "FA-41",
    figure: money("280.00"),
    explain: EXPLAIN_DBP,
    name: "140-fa41-defined-benefit-plan",
    route: DBP_ROUTE,
    answerFigure: [plain("130.00"), plain("50.00"), plain("280.00")],
    anchor: () => body("dbp")(args.page),
    also: resultFigures(body("dbp"), "FA-41 result", ["130.00", "50.00", "280.00"]),
    still: true,
  });
}

export const fa41Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-41",
    route: DBP_ROUTE,
    field: "#dbp-currentServiceCost",
    explain: EXPLAIN_DBP,
    noteSelector: noteOf("dbp"),
    name: "140b-fa41-missing-field-blocked",
  });

// Scene 141 (MA-39): year 8's convertible and floor value 1,402.59, the investor's rate of return 13.14 % and the pre-tax cost of equity 20.00 %. 141b: an emptied conversion ratio blocks ✦.
export async function ma39ConvertibleBond(args) {
  await calculatorInterpret(args, {
    id: "MA-39",
    figure: money("1,402.59"),
    explain: EXPLAIN_CVB,
    name: "141-ma39-convertible-bond",
    route: CVB_ROUTE,
    answerFigure: [plain("1402.59"), plain("13.14"), plain("20.00")],
    anchor: () => body("cvb")(args.page),
    also: resultFigures(body("cvb"), "MA-39 result", ["1,402.59", "13.14", "20.00"]),
    still: true,
  });
}

export const ma39Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-39",
    route: CVB_ROUTE,
    field: "#cvb-conversionRatio",
    explain: EXPLAIN_CVB,
    noteSelector: noteOf("cvb"),
    name: "141b-ma39-missing-field-blocked",
  });

// Scene 142 (MA-40): the sample's NPV 82,341.62, the price's break-even 97.10 and its coefficient 34.53. 142b: an emptied price blocks ✦.
export async function ma40ProjectSensitivity(args) {
  await calculatorInterpret(args, {
    id: "MA-40",
    figure: money("82,341.62"),
    explain: EXPLAIN_PJS,
    name: "142-ma40-project-sensitivity",
    route: PJS_ROUTE,
    answerFigure: [plain("82341.62")],
    anchor: () => body("pjs")(args.page),
    also: resultFigures(body("pjs"), "MA-40 result", ["82,341.62", "97.10", "34.53"]),
    still: true,
  });
}

export const ma40Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-40",
    route: PJS_ROUTE,
    field: "#pjs-price",
    explain: EXPLAIN_PJS,
    noteSelector: noteOf("pjs"),
    name: "142b-ma40-missing-field-blocked",
  });

// Scene 143 (FA-42): the sample's disposal gain 600,000.00, adjusted carrying amount 4,760,000.00 and investment income 800,000.00. 143b: an emptied disposed percentage blocks ✦.
export async function fa42EquityMethodTransition(args) {
  await calculatorInterpret(args, {
    id: "FA-42",
    figure: money("4,760,000.00"),
    explain: EXPLAIN_EMT,
    name: "143-fa42-equity-method-transition",
    route: EMT_ROUTE,
    answerFigure: [plain("600000.00"), plain("4760000.00"), plain("800000.00")],
    anchor: () => body("emt")(args.page),
    also: resultFigures(body("emt"), "FA-42 result", ["600,000.00", "4,760,000.00", "800,000.00"]),
    still: true,
  });
}

export const fa42Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-42",
    route: EMT_ROUTE,
    field: "#emt-disposedPercent",
    explain: EXPLAIN_EMT,
    noteSelector: noteOf("emt"),
    name: "143b-fa42-missing-field-blocked",
  });

// Scene 144 (FA-43): the sample sold at fair value: leaseback value 3,706,432.77, right-of-use asset 1,983,859.66 and gain recognised 677,426.89. 144b: an emptied annual rent blocks ✦.
export async function fa43SaleLeaseback(args) {
  await calculatorInterpret(args, {
    id: "FA-43",
    figure: money("3,706,432.77"),
    explain: EXPLAIN_SLB,
    name: "144-fa43-sale-leaseback",
    route: SLB_ROUTE,
    answerFigure: [plain("3706432.77"), plain("1983859.66"), plain("677426.89")],
    anchor: () => body("slb")(args.page),
    also: resultFigures(body("slb"), "FA-43 result", ["3,706,432.77", "1,983,859.66", "677,426.89"]),
    still: true,
  });
}

export const fa43Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-43",
    route: SLB_ROUTE,
    field: "#slb-annualRent",
    explain: EXPLAIN_SLB,
    noteSelector: noteOf("slb"),
    name: "144b-fa43-missing-field-blocked",
  });

// Scene 145 (MA-41): the sample's ROE 19.50 % in the prior year and 19.60 % in the current year, the net financial leverage effect 2.10. 145b: an emptied current-year interest blocks ✦.
export async function ma41ManagerialStatementAnalysis(args) {
  await calculatorInterpret(args, {
    id: "MA-41",
    figure: money("19.60"),
    explain: EXPLAIN_MSA,
    name: "145-ma41-managerial-statement-analysis",
    route: MSA_ROUTE,
    answerFigure: [plain("19.60"), plain("2.10")],
    anchor: () => body("msa")(args.page),
    also: resultFigures(body("msa"), "MA-41 result", ["19.50", "19.60", "2.10"]),
    still: true,
  });
}

export const ma41Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-41",
    route: MSA_ROUTE,
    field: "#msa-currentInterest",
    explain: EXPLAIN_MSA,
    noteSelector: noteOf("msa"),
    name: "145b-ma41-missing-field-blocked",
  });
