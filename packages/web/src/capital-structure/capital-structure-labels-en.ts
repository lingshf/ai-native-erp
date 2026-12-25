// FAMA-99 (D1365): the capital structure page's English text, downloaded with its lazy chunk.
// The Chinese text is capital-structure-labels.ts; the entry adds only `shell.capitalStructure`.
export const capitalStructureEn = {
  "csd.title": "Capital structure decision",
  "csd.description":
    "Compare three debt plans: find each plan's cost of equity with the capital asset pricing model, its equity and enterprise value from a constant EBIT, then its weighted average cost of capital; the plan with the highest enterprise value and the lowest weighted average cost of capital is best, and the two methods agree.",
  "csd.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "csd.privacy":
    "Sent to AI: EBIT, the tax rate, the risk-free rate and market return, each plan's debt, pre-tax cost of debt and beta, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "csd.teachingTitle": "Teaching tip",
  "csd.inputs": "Inputs",
  "csd.assume.units": "Enter every value with at most 2 decimal places; no sign.",
  "csd.market": "Company and market",
  "csd.plan1": "Plan 1",
  "csd.plan2": "Plan 2",
  "csd.plan3": "Plan 3",
  "csd.ebit": "EBIT",
  "csd.taxRate": "Income tax rate T (%)",
  "csd.riskFree": "Risk-free rate Rf (%)",
  "csd.marketReturn": "Market return Rm (%)",
  "csd.debt1": "Plan 1 debt at market value",
  "csd.debtRate1": "Plan 1 pre-tax cost of debt (%)",
  "csd.beta1": "Plan 1 beta β",
  "csd.debt2": "Plan 2 debt at market value",
  "csd.debtRate2": "Plan 2 pre-tax cost of debt (%)",
  "csd.beta2": "Plan 2 beta β",
  "csd.debt3": "Plan 3 debt at market value",
  "csd.debtRate3": "Plan 3 pre-tax cost of debt (%)",
  "csd.beta3": "Plan 3 beta β",
  "csd.sample": "Load teaching sample MA-46",
  "csd.explain": "Interpret the capital structure decision",
  "csd.pending": "Interpreting.",
  "csd.outOfScope": "Outside this page; change the inputs first",
  "csd.fixField": "Fix “{field}” first.",
  "csd.missingField": "“{field}” is missing; fill in every input to see the result.",
  "csd.stale": "Inputs changed; interpret again",
  "csd.issue.required": "Enter a value.",
  "csd.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "csd.issue.range": "Must be between {min} and {max}.",
  "csd.rule.market_not_above_risk_free":
    "The market return is not above the risk-free rate; outside this page, change the inputs",
  "csd.rule.interest_not_below_ebit":
    "A plan's interest is not below EBIT, so its equity value is not positive; outside this page, change the inputs",
  "csd.results": "Results",
  "csd.afterTaxEbit": "After-tax EBIT: {amount}",
  "csd.col.item": "Item",
  "csd.row.debt": "Debt at market value",
  "csd.row.costOfEquity": "Cost of equity",
  "csd.row.equityValue": "Equity value",
  "csd.row.enterpriseValue": "Enterprise value",
  "csd.row.weightedAverageCost": "Weighted average cost of capital",
  "csd.rounding":
    "Each value is rounded once from its exact value, and no calculation uses a rounded cost of capital; judgments use exact values, so enterprise values that look equal may still differ.",
  "csd.simplified": "Teaching simplifications:",
  "csd.simplified.ebit":
    "EBIT is the same every year and constant forever; all earnings after tax are paid out as dividends.",
  "csd.simplified.debt":
    "Debt is perpetual and taken at market value, which equals its carrying amount; interest is debt times the pre-tax cost of debt.",
  "csd.simplified.equityCost":
    "The cost of equity follows the capital asset pricing model: the risk-free rate plus beta times (the market return less the risk-free rate); you enter each plan's beta and pre-tax cost of debt, which should already reflect that plan's financial risk.",
  "csd.simplified.value":
    "Equity value is (EBIT less interest) times (1 less the tax rate) over the cost of equity; enterprise value is debt plus equity value.",
  "csd.simplified.weights": "The weighted average cost of capital uses market-value weights.",
  "csd.simplified.journal": "This page creates no journal.",
  "csd.simplified.exact":
    "Each value is rounded once from its exact value; every judgment uses exact values.",
} as const;

export type CapitalStructureKey = keyof typeof capitalStructureEn;
