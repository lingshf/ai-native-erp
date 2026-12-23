// FAMA-87 (D1332): the project sensitivity page's English text, downloaded with its lazy chunk.
// The Chinese text is project-sensitivity-labels.ts; the entry adds only `shell.projectSensitivity`.
export const projectSensitivityEn = {
  "pjs.title": "Project sensitivity analysis",
  "pjs.description":
    "Work out a project's level after-tax operating cash flow and NPV from its price, volume, costs and tax rate; then find the break-even value of each variable by the max-min method and its sensitivity coefficient for a +10% change alone. Check every figure by hand.",
  "pjs.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "pjs.privacy":
    "Sent to AI: the project's investment, life, volume, price and costs, tax rate and discount rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "pjs.teachingTitle": "Teaching tip",
  "pjs.inputs": "Inputs",
  "pjs.assume.scope":
    "One project: the investment is made at the start of year 0, and every year has the same volume, price and costs.",
  "pjs.assume.units":
    "Enter rates as percentages (“25%” is 25), the life and the volume as whole numbers, and the other amounts with at most 2 decimal places.",
  "pjs.investment": "Initial investment",
  "pjs.life": "Life (years)",
  "pjs.volume": "Annual volume",
  "pjs.price": "Unit price",
  "pjs.unitVariableCost": "Unit variable cost",
  "pjs.fixedCost": "Annual fixed cash cost",
  "pjs.taxRate": "Income tax rate (%)",
  "pjs.discountRate": "Discount rate (%)",
  "pjs.sample": "Load teaching sample MA-40",
  "pjs.explain": "Interpret the project sensitivity analysis",
  "pjs.pending": "Interpreting.",
  "pjs.outOfScope": "Outside this page; change the inputs first",
  "pjs.fixField": "Fix “{field}” first.",
  "pjs.missingField": "“{field}” is missing; fill in every input to see the result.",
  "pjs.stale": "Inputs changed; interpret again",
  "pjs.issue.required": "Enter a value.",
  "pjs.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "pjs.issue.whole": "Enter a whole number of at most 20 characters.",
  "pjs.issue.range": "Must be between {min} and {max}.",
  "pjs.rule.npv_not_positive":
    "NPV is not positive, so the sensitivity analysis does not apply; change the inputs",
  "pjs.rule.sensitivity_out_of_range":
    "A coefficient is above 10,000 or below 0.1 in size, outside this page; change the inputs",
  "pjs.results": "Results",
  "pjs.npv": "Net present value",
  "pjs.item": "Item",
  "pjs.value": "Value",
  "pjs.row.contributionMargin": "Unit contribution margin",
  "pjs.row.depreciation": "Annual depreciation",
  "pjs.row.operatingCashFlow": "After-tax operating cash flow",
  "pjs.row.annuityFactor": "Annuity factor",
  "pjs.row.presentValue": "PV of operating cash flows",
  "pjs.row.investment": "Less: initial investment",
  "pjs.row.netPresentValue": "NPV",
  "pjs.breakEven": "Break-even analysis",
  "pjs.sensitivity": "Sensitivity (each +10% alone)",
  "pjs.variable": "Variable",
  "pjs.breakEvenValue": "Break-even",
  "pjs.change": "Change %",
  "pjs.npvAtTenPercent": "NPV at +10%",
  "pjs.coefficient": "Coefficient",
  "pjs.var.price": "Price",
  "pjs.var.volume": "Volume",
  "pjs.var.unitVariableCost": "Unit variable cost",
  "pjs.var.fixedCost": "Fixed cash cost",
  "pjs.var.investment": "Investment",
  "pjs.simplified": "Teaching simplifications:",
  "pjs.simplified.investment":
    "The initial investment is made once at year 0 and depreciated straight-line over the life with no residual value; working capital is left out.",
  "pjs.simplified.level":
    "Every year of the life has the same volume, price and costs, and operating cash flows arise at each year end.",
  "pjs.simplified.cashFlow":
    "After-tax operating cash flow = (volume × (price − unit variable cost) − fixed cash cost) × (1 − tax rate) + depreciation × tax rate; a pre-tax operating loss is taken to offset other taxable income.",
  "pjs.simplified.oneAtATime":
    "Only one variable changes at a time, the others staying at their base values; a break-even value is the value of that variable that makes NPV exactly 0 (the volume may be fractional).",
  "pjs.simplified.coefficient":
    "Coefficient = % change in NPV ÷ % change in the variable, each variable up 10% alone; NPV is linear in every variable here, so the break-even change = −1 ÷ the coefficient.",
  "pjs.simplified.exact":
    "Claims compare exact values: with a coefficient of exactly 10 in size, a 10% adverse change makes NPV exactly 0, and counts as “not positive after a 10% adverse change”.",
  "pjs.simplified.left":
    "No scenario analysis, probability analysis or simulation, and no risk-adjusted discount rate.",
} as const;

export type ProjectSensitivityKey = keyof typeof projectSensitivityEn;
