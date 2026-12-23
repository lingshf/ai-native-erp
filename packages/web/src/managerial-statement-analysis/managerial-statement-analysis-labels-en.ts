// FAMA-89 (D1337): the managerial statement analysis page's English text, downloaded with its lazy
// chunk. The Chinese text is managerial-statement-analysis-labels.ts; the entry adds only
// `shell.managerialStatementAnalysis`.
export const managerialStatementAnalysisEn = {
  "msa.title": "Managerial statement analysis",
  "msa.description":
    "From two years' managerial statement figures (revenue, after-tax operating profit, after-tax interest, net operating assets and net debt) work out equity, net profit and the eight ratios of the improved DuPont system; then split the change in ROE by chain substitution into the effects of return on NOA, the after-tax interest rate and net financial leverage, in that order.",
  "msa.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "msa.privacy":
    "Sent to AI: both years' revenue, after-tax operating profit, after-tax interest, net operating assets and net debt, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "msa.teachingTitle": "Teaching tip",
  "msa.inputs": "Inputs",
  "msa.assume.units":
    "Enter amounts with at most 2 decimal places and no sign; net debt must be positive.",
  "msa.prior": "Prior year",
  "msa.current": "This year",
  "msa.priorRevenue": "Revenue (prior year)",
  "msa.priorOperatingProfit": "After-tax operating profit (prior year)",
  "msa.priorInterest": "After-tax interest (prior year)",
  "msa.priorNetOperatingAssets": "Net operating assets (prior year)",
  "msa.priorNetDebt": "Net debt (prior year)",
  "msa.currentRevenue": "Revenue (this year)",
  "msa.currentOperatingProfit": "After-tax operating profit (this year)",
  "msa.currentInterest": "After-tax interest (this year)",
  "msa.currentNetOperatingAssets": "Net operating assets (this year)",
  "msa.currentNetDebt": "Net debt (this year)",
  "msa.sample": "Load teaching sample MA-41",
  "msa.explain": "Interpret the managerial statement analysis",
  "msa.pending": "Interpreting.",
  "msa.outOfScope": "Outside this page; change the inputs first",
  "msa.fixField": "Fix “{field}” first.",
  "msa.missingField": "“{field}” is missing; fill in every input to see the result.",
  "msa.stale": "Inputs changed; interpret again",
  "msa.issue.required": "Enter a value.",
  "msa.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "msa.issue.range": "Must be between {min} and {max}.",
  "msa.rule.equity_not_positive":
    "In one year net operating assets do not exceed net debt, so equity is not positive; change the inputs",
  "msa.rule.rate_over_hundred":
    "In one year the after-tax operating margin or interest rate is above 100%, outside this page; change the inputs",
  "msa.rule.times_over_hundred":
    "In one year NOA turnover or net financial leverage is above 100, outside this page; change the inputs",
  "msa.results": "Results",
  "msa.summary": "Managerial statements",
  "msa.dupont": "Improved DuPont analysis",
  "msa.substitution": "Chain substitution",
  "msa.item": "Item",
  "msa.step": "Step",
  "msa.roe": "ROE (%)",
  "msa.effect": "Effect (points)",
  "msa.row.netOperatingAssets": "Net operating assets",
  "msa.row.netDebt": "Less: net debt",
  "msa.row.equity": "Equity",
  "msa.row.operatingProfit": "After-tax operating profit",
  "msa.row.interest": "Less: after-tax interest",
  "msa.row.netProfit": "Net profit",
  "msa.ratio.operatingMargin": "After-tax operating margin (%)",
  "msa.ratio.turnover": "NOA turnover",
  "msa.ratio.returnOnNetOperatingAssets": "Return on NOA (%)",
  "msa.ratio.interestRate": "After-tax interest rate (%)",
  "msa.ratio.spread": "Operating spread (%)",
  "msa.ratio.leverage": "Net financial leverage",
  "msa.ratio.leverageContribution": "Leverage contribution (%)",
  "msa.ratio.returnOnEquity": "Return on equity (%)",
  "msa.swap.prior": "Prior-year ROE",
  "msa.swap.operating": "Swap in return on NOA",
  "msa.swap.interestRate": "Swap in interest rate",
  "msa.swap.leverage": "Swap in leverage",
  "msa.swap.total": "Total: change in ROE",
  "msa.rounding":
    "Each value is rounded from its exact value, so sums or products of shown values may differ from the shown total or result by 0.01.",
  "msa.simplified": "Teaching simplifications:",
  "msa.simplified.prepared":
    "The managerial statements are already prepared: this page does not reclassify balance sheet and income statement items into operating and financial ones, nor allocate income tax.",
  "msa.simplified.yearEnd":
    "Balance sheet items are year-end figures (textbooks also use averages), so ROE = net profit ÷ year-end equity.",
  "msa.simplified.identities":
    "Equity = net operating assets − net debt and net profit = after-tax operating profit − after-tax interest; net debt must be positive (net financial assets are outside this page), after-tax operating profit is not negative (operating losses are outside this page), and net profit may be negative.",
  "msa.simplified.returnOnEquity":
    "ROE = return on NOA + (return on NOA − after-tax interest rate) × net financial leverage, exactly equal to net profit ÷ equity.",
  "msa.simplified.order":
    "Chain substitution follows the fixed order return on NOA → after-tax interest rate → net financial leverage; another order gives other effects.",
  "msa.simplified.rounding":
    "Each value is rounded once from its exact value, so items in the tables may add or multiply to 0.01 off the shown total or result.",
  "msa.simplified.exact":
    "Claims compare exact values: an operating spread shown as 0.00 may still be positive or negative.",
} as const;

export type ManagerialStatementAnalysisKey = keyof typeof managerialStatementAnalysisEn;
