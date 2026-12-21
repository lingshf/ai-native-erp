// FAMA-70 (D1278): the funding-need-forecast page's English text, downloaded with its lazy chunk.
// The Chinese text is funding-need-forecast-labels.ts; the entry adds only
// `shell.fundingNeedForecast`.
export const fundingNeedForecastEn = {
  "fnf.title": "Funding need forecast",
  "fnf.results": "Results",
  "fnf.description":
    "Forecast next year's external financing by the percentage of sales: operating assets and spontaneous liabilities move with sales, and the need is met first by available financial assets and retained earnings. Check every figure by hand.",
  "fnf.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "fnf.privacy":
    "Sent to AI: base-year and forecast sales, base-year operating assets and liabilities, the forecast net profit margin, the payout ratio and the available financial assets, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "fnf.teachingTitle": "Teaching tip",
  "fnf.teachingSummary":
    "The percentage of sales method assumes operating assets and spontaneous liabilities keep their base-year share of sales. The total financing need is the rise in net operating assets; available financial assets and the increase in retained earnings meet it first, and only the rest is raised externally.",
  "fnf.inputs": "Inputs",
  "fnf.assume.method":
    "Operating assets rise by A0 ÷ S0 × ΔS and spontaneous liabilities (such as payables and wages payable) by L0 ÷ S0 × ΔS; the total financing need is their difference.",
  "fnf.assume.funding":
    "External financing = total financing need − available financial assets − forecast sales × net profit margin × (1 − payout ratio). Positive: raise it externally; negative: a surplus.",
  "fnf.assume.scope":
    "The margin and payout ratio are assumed constant; financial assets and liabilities do not move with sales; inflation and economies of scale are ignored. Enter 0 when no financial assets are available.",
  "fnf.group.sales": "Sales, operating assets and liabilities",
  "fnf.group.funding": "Retained earnings and financial assets",
  "fnf.baseSales": "Base-year sales",
  "fnf.forecastSales": "Forecast sales",
  "fnf.operatingAssets": "Base-year operating assets",
  "fnf.operatingLiabilities": "Base-year operating liabilities",
  "fnf.netProfitMargin": "Forecast net profit margin (%)",
  "fnf.payoutRatio": "Dividend payout ratio (%)",
  "fnf.financialAssets": "Available financial assets",
  "fnf.sample": "Load teaching sample MA-29",
  "fnf.explain": "Interpret the funding need forecast",
  "fnf.pending": "Interpreting.",
  "fnf.outOfScope": "Outside this page; change the inputs first",
  "fnf.fixFields": "Fix the inputs first",
  "fnf.incomplete": "Fill in every input to see the result.",
  "fnf.stale": "Inputs changed; interpret again",
  "fnf.issue.required": "Enter a value.",
  "fnf.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "fnf.issue.range": "Must be between {min} and {max}.",
  "fnf.rule.growth_too_large":
    "Forecast sales exceed twice base sales, beyond this page's percentage-of-sales assumption",
  "fnf.forecast": "Funding need forecast",
  "fnf.item": "Item",
  "fnf.amount": "Amount",
  "fnf.signNote": "Negative amounts are decreases.",
  "fnf.row.salesChange": "Increase in sales",
  "fnf.row.operatingAssetIncrease": "Increase in operating assets",
  "fnf.row.operatingLiabilityIncrease": "Increase in operating liabilities",
  "fnf.row.totalFinancingNeed": "Total financing need (increase in net operating assets)",
  "fnf.row.financialAssets": "Less: available financial assets",
  "fnf.row.retainedEarningsIncrease": "Less: increase in retained earnings",
  "fnf.row.externalFinancing": "External financing (negative: surplus)",
  "fnf.oneYear": "Only next year's funding need is forecast.",
} as const;

export type FundingNeedForecastKey = keyof typeof fundingNeedForecastEn;
