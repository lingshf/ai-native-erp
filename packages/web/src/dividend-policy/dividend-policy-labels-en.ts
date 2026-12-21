// FAMA-68 (D1265): the dividend-policy page's English text, downloaded with its lazy chunk. The
// Chinese text is dividend-policy-labels.ts; the entry adds only `shell.dividendPolicy`.
export const dividendPolicyEn = {
  "dvp.title": "Dividend policy",
  "dvp.results": "Results",
  "dvp.description":
    "For one year's net income and next year's investment plan, compare this year's dividend and retained earnings under the residual dividend policy and a fixed payout ratio. Check every figure by hand.",
  "dvp.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "dvp.privacy":
    "Sent to AI: net income for the year, the capital needed for next year's investment, the equity share of the target capital structure and the fixed payout ratio, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "dvp.teachingTitle": "Teaching tip",
  "dvp.teachingSummary":
    "The residual policy first sets the equity the investment needs under the target capital structure and meets it from net income; only what is left is paid as dividends, nothing is paid if nothing is left, and any shortfall is raised as new equity. The fixed payout policy pays a fixed share of net income each year, so the dividend moves with profit.",
  "dvp.inputs": "Inputs",
  "dvp.assume.plan":
    "The company earned net income NI this year and plans an investment needing capital I next year, with equity share e in its target capital structure; compare this year's dividend and retained earnings under the two policies.",
  "dvp.assume.scope":
    "Net income is assumed non-negative, no undistributed profit of earlier years is available and the statutory surplus reserve limits are ignored.",
  "dvp.group.plan": "Profit and investment plan",
  "dvp.group.fixed": "Fixed payout policy",
  "dvp.netIncome": "Net income for the year",
  "dvp.investmentRequirement": "Capital needed for next year's investment",
  "dvp.targetEquityRatio": "Equity share of the target capital structure (%)",
  "dvp.payoutRatio": "Fixed payout ratio (%)",
  "dvp.sample": "Load teaching sample MA-28",
  "dvp.explain": "Interpret the dividend policies",
  "dvp.pending": "Interpreting.",
  "dvp.fixFields": "Fix the inputs first",
  "dvp.incomplete": "Fill in every input to see the result.",
  "dvp.stale": "Inputs changed; interpret again",
  "dvp.issue.required": "Enter a value.",
  "dvp.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "dvp.issue.range": "Must be between {min} and {max}.",
  "dvp.comparison": "Dividend policy comparison",
  "dvp.item": "Item",
  "dvp.amount": "Amount",
  "dvp.signNote": "A positive difference means the residual policy pays more.",
  "dvp.row.equityNeed": "Equity the investment needs",
  "dvp.row.residualDividend": "Residual policy: dividend",
  "dvp.row.residualRetained": "Residual policy: retained earnings",
  "dvp.row.externalEquity": "Residual policy: new equity to raise",
  "dvp.row.fixedDividend": "Fixed payout policy: dividend",
  "dvp.row.fixedRetained": "Fixed payout policy: retained earnings",
  "dvp.row.difference": "Dividend difference between the policies",
  "dvp.oneYear": "Only this year is calculated; dividend swings across years are not covered.",
} as const;

export type DividendPolicyKey = keyof typeof dividendPolicyEn;
