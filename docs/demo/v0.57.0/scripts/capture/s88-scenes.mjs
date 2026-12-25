import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.57.0 scenes 152-155: FA-47 contract costs (FAMA-96), MA-45 unequal-life projects (FAMA-97), MA-46 capital structure decision (FAMA-99) and FA-48 significant financing component (FAMA-98). Ids, labels and classes come from packages/web/src/{contract-costs,unequal-life-projects,capital-structure,significant-financing} (prefixes ccs-, ulp-, csd-, sfc-; all four use the shared calculator-results skeleton); the figures from the PR bodies (#1247, #1248, #1254, #1253). Proven only by the gate-2 real-browser run (D1036 ①). ----
const CCS_ROUTE = /^#\/contract-costs(\?|$)/u;
const ULP_ROUTE = /^#\/management\/unequal-life-projects(\?|$)/u;
const CSD_ROUTE = /^#\/management\/capital-structure(\?|$)/u;
const SFC_ROUTE = /^#\/significant-financing(\?|$)/u;
const EXPLAIN_CCS = both("解读合同成本", "Interpret the contract costs");
const EXPLAIN_ULP = both("解读寿命期不同的互斥项目", "Interpret unequal-life projects");
const EXPLAIN_CSD = both("解读资本结构决策", "Interpret the capital structure decision");
const EXPLAIN_SFC = both("解读重大融资成分", "Interpret the significant financing component");

const body = (prefix) => (page) => page.locator(`.${prefix}-results-body`);
const noteOf = (prefix) => `section.${prefix}-results > p.${prefix}-note:first-of-type`;

// Scene 152 (FA-47): the sample's capitalised total 384,000.00 against 300,000.00 expected consideration less costs, impairment 84,000.00 and 2,000.00 amortised a month. 152b: an emptied incremental cost blocks ✦.
export async function fa47ContractCosts(args) {
  await calculatorInterpret(args, {
    id: "FA-47",
    figure: money("384,000.00"),
    explain: EXPLAIN_CCS,
    name: "152-fa47-contract-costs",
    route: CCS_ROUTE,
    answerFigure: [plain("384000.00"), plain("300000.00"), plain("84000.00"), plain("2000.00")],
    anchor: () => body("ccs")(args.page),
    also: resultFigures(body("ccs"), "FA-47 result", ["384,000.00", "300,000.00", "84,000.00", "2,000.00"]),
    still: true,
  });
}

export const fa47Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-47",
    route: CCS_ROUTE,
    field: "#ccs-incrementalCost",
    explain: EXPLAIN_CCS,
    noteSelector: noteOf("ccs"),
    name: "152b-fa47-missing-field-blocked",
  });

// Scene 153 (MA-45): the sample's annuity 4,788.52 and 3,262.82, net present values 11,908.34 and 14,210.43, and the common-life NPV 20,855.25. 153b: an emptied investment A blocks ✦.
export async function ma45UnequalLifeProjects(args) {
  await calculatorInterpret(args, {
    id: "MA-45",
    figure: money("20,855.25"),
    explain: EXPLAIN_ULP,
    name: "153-ma45-unequal-life-projects",
    route: ULP_ROUTE,
    answerFigure: [plain("11908.34"), plain("14210.43"), plain("20855.25")],
    anchor: () => body("ulp")(args.page),
    also: resultFigures(body("ulp"), "MA-45 result", ["11,908.34", "14,210.43", "4,788.52", "3,262.82", "20,855.25"]),
    still: true,
  });
}

export const ma45Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-45",
    route: ULP_ROUTE,
    field: "#ulp-investmentA",
    explain: EXPLAIN_ULP,
    noteSelector: noteOf("ulp"),
    name: "153b-ma45-missing-field-blocked",
  });

// Scene 154 (MA-46): the sample's equity values 34,722,222.22 / 38,125,000.00 / 37,045,454.55 against after-tax EBIT 3,402,777.78 and 3,750,000.00. 154b: an emptied EBIT blocks ✦.
export async function ma46CapitalStructure(args) {
  await calculatorInterpret(args, {
    id: "MA-46",
    figure: money("38,125,000.00"),
    explain: EXPLAIN_CSD,
    name: "154-ma46-capital-structure",
    route: CSD_ROUTE,
    answerFigure: [plain("34722222.22"), plain("38125000.00"), plain("37045454.55")],
    anchor: () => body("csd")(args.page),
    also: resultFigures(body("csd"), "MA-46 result", ["34,722,222.22", "38,125,000.00", "37,045,454.55", "3,402,777.78"]),
    still: true,
  });
}

export const ma46Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-46",
    route: CSD_ROUTE,
    field: "#csd-ebit",
    explain: EXPLAIN_CSD,
    noteSelector: noteOf("csd"),
    name: "154b-ma46-missing-field-blocked",
  });

// Scene 155 (FA-48): the sample's (deferred, 1,210,000 over 2 years at 10%) transaction price 1,000,000.00, financing component 210,000.00 and yearly interest 100,000.00 and 110,000.00. 155b: an emptied consideration blocks ✦.
export async function fa48SignificantFinancing(args) {
  await calculatorInterpret(args, {
    id: "FA-48",
    figure: money("1,000,000.00"),
    explain: EXPLAIN_SFC,
    name: "155-fa48-significant-financing",
    route: SFC_ROUTE,
    answerFigure: [plain("1000000.00"), plain("210000.00"), plain("100000.00"), plain("110000.00")],
    anchor: () => body("sfc")(args.page),
    also: resultFigures(body("sfc"), "FA-48 result", ["1,000,000.00", "210,000.00", "100,000.00", "110,000.00"]),
    still: true,
  });
}

export const fa48Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-48",
    route: SFC_ROUTE,
    field: "#sfc-consideration",
    explain: EXPLAIN_SFC,
    noteSelector: noteOf("sfc"),
    name: "155b-fa48-missing-field-blocked",
  });