// FAMA-65 (D1258): the financial-leverage page's English text, downloaded with its lazy chunk. The
// Chinese text is financial-leverage-labels.ts; the entry adds only `shell.financialLeverage`.
export const financialLeverageEn = {
  "flv.title": "Financial leverage and EPS indifference point",
  "flv.results": "Results",
  "flv.description":
    "A company chooses between two financing plans: compare the degrees of operating, financial and total leverage and the EPS indifference point; check every figure by hand.",
  "flv.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "flv.privacy":
    "Sent to AI: your contribution margin, fixed operating costs, existing interest, preferred dividends, tax rate, shares and both plans' new shares and additional interest, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "flv.teachingTitle": "Teaching tip",
  "flv.teachingSummary":
    "Preferred dividends come out of after-tax profit, so they are grossed up to pre-tax by ÷ (1 − tax rate) before they are deducted from EBIT with the interest. Without preferred dividends the tax rate does not move the indifference point.",
  "flv.inputs": "Inputs",
  "flv.assume.plans":
    "Plan A issues new ordinary shares with the interest unchanged; plan B borrows with the shares unchanged. The contribution margin and fixed operating costs are the same under both.",
  "flv.assume.preferred":
    "Preferred dividends are grossed up to pre-tax by ÷ (1 − tax rate) and deducted from EBIT with the interest.",
  "flv.assume.scope":
    "This page compares the two financing plans by EPS only, not by risk, firm value or cost of capital; total leverage is rounded from its exact value and may differ from the product of the two ratios shown; the plans are compared on unrounded values.",
  "flv.group.operating": "Operations",
  "flv.group.structure": "Existing capital structure",
  "flv.group.financing": "Financing plans",
  "flv.contributionMargin": "Expected contribution margin",
  "flv.fixedOperatingCost": "Fixed operating costs",
  "flv.existingInterest": "Interest on existing debt",
  "flv.preferredDividend": "Preferred dividends",
  "flv.taxRate": "Income tax rate (%)",
  "flv.existingShares": "Ordinary shares outstanding",
  "flv.newShares": "New shares under plan A",
  "flv.newInterest": "Additional interest under plan B",
  "flv.sample": "Load teaching sample MA-27",
  "flv.explain": "Interpret the leverage and EPS indifference point",
  "flv.pending": "Interpreting.",
  "flv.fixFields": "Fix the inputs first",
  "flv.incomplete": "Fill in every input to see the result.",
  "flv.outOfScope": "Outside this page; change the inputs first",
  "flv.stale": "Inputs changed; interpret again",
  "flv.issue.required": "Enter a value.",
  "flv.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "flv.issue.shares": "Enter a whole number of at most 20 characters.",
  "flv.issue.range": "Must be between {min} and {max}.",
  "flv.rule.ebit_not_positive":
    "Contribution margin does not exceed fixed operating costs; EBIT is not positive",
  "flv.item": "Item",
  "flv.value": "Value",
  "flv.facts": "EBIT and operating leverage",
  "flv.fact.ebit": "EBIT",
  "flv.fact.operatingLeverage": "Degree of operating leverage",
  "flv.plans": "Two financing plans",
  "flv.plan.equity": "Plan A (new shares)",
  "flv.plan.debt": "Plan B (debt)",
  "flv.row.interest": "Annual interest",
  "flv.row.shares": "Ordinary shares",
  "flv.row.eps": "EPS",
  "flv.row.financialLeverage": "Degree of financial leverage",
  "flv.row.totalLeverage": "Degree of total leverage",
  "flv.notApplicable": "n/a",
  "flv.indifference": "EPS indifference point",
  "flv.indifference.ebit": "EBIT*",
  "flv.indifference.eps": "EPS*",
} as const;

export type FinancialLeverageKey = keyof typeof financialLeverageEn;
