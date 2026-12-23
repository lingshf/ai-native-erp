import { uiBlocked } from "./blocked-states.mjs";
import { calculatorInterpret } from "./calculator-interpret.mjs";
import { money, plain, resultFigures } from "./checks.mjs";
import { both } from "./labels.mjs";

// ---- v0.53.0 scenes 138-139: FA-40 fair value measurement (FAMA-82) and MA-38 portfolio risk and return (FAMA-83). Ids, labels and classes come from packages/web/src/{fair-value-measurement,portfolio-risk} (prefixes fvm- and ptf-); proven only by the gate-2 real-browser run (D1036 ①). ----
const FVM_ROUTE = /^#\/fair-value-measurement(\?|$)/u;
const PTF_ROUTE = /^#\/management\/portfolio-risk(\?|$)/u;
const EXPLAIN_FVM = both("解读公允价值计量", "Interpret the fair value measurement");
const EXPLAIN_PTF = both("解读投资组合的风险与报酬", "Interpret portfolio risk and return");

const fvmResults = (page) => page.locator(".fvm-results-body");
const ptfResults = (page) => page.locator(".ptf-results-body");

// Scene 138 (FA-40): no principal market; A 26 / 3 / 2, B 25 / 1 / 2: net of A 21.00, net of B 22.00, market B is the most advantageous, fair value 23.00. 138b: a price of 5 in market A leaves a net of 0, not positive, so ✦ is blocked.
export async function fa40FairValueMeasurement(args) {
  await calculatorInterpret(args, {
    id: "FA-40",
    figure: money("23.00"),
    explain: EXPLAIN_FVM,
    name: "138-fa40-fair-value-measurement",
    route: FVM_ROUTE,
    answerFigure: [plain("21.00"), plain("22.00"), plain("23.00")],
    anchor: () => fvmResults(args.page),
    also: resultFigures(fvmResults, "FA-40 result", ["21.00", "22.00", "23.00"]),
    still: true,
  });
}

export const fa40Blocked = (args) =>
  uiBlocked(args, {
    id: "FA-40",
    route: FVM_ROUTE,
    field: "#fvm-priceA",
    value: "5",
    explain: EXPLAIN_FVM,
    noteSelector: "section.fvm-results > p.fvm-note:first-of-type",
    name: "138b-fa40-net-not-positive-blocked",
  });

// Scene 139 (MA-38): the sample's return and deviation of two securities, weight in A and correlation: portfolio return 14.00 %, portfolio deviation 12.65 %, weighted average deviation 16.00 %. 139b: an emptied correlation names the field and blocks ✦.
export async function ma38PortfolioRisk(args) {
  await calculatorInterpret(args, {
    id: "MA-38",
    figure: money("12.65"),
    explain: EXPLAIN_PTF,
    name: "139-ma38-portfolio-risk",
    route: PTF_ROUTE,
    answerFigure: [plain("14.00"), plain("12.65"), plain("16.00")],
    anchor: () => ptfResults(args.page),
    also: resultFigures(ptfResults, "MA-38 result", ["14.00", "12.65", "16.00"]),
    still: true,
  });
}

export const ma38Blocked = (args) =>
  uiBlocked(args, {
    id: "MA-38",
    route: PTF_ROUTE,
    field: "#ptf-correlation",
    explain: EXPLAIN_PTF,
    noteSelector: "section.ptf-results > p.ptf-note:first-of-type",
    name: "139b-ma38-missing-field-blocked",
  });
