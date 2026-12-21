// FAMA-73 (D1299): the enterprise-valuation page's English text, downloaded with its lazy chunk.
// The Chinese text is enterprise-valuation-labels.ts; the entry adds only
// `shell.enterpriseValuation`.
export const enterpriseValuationEn = {
  "ev.title": "Enterprise valuation",
  "ev.results": "Results",
  "ev.description":
    "Value a business by discounting three years of free cash flow and a perpetual-growth terminal value at the weighted average cost of capital, then subtract net debt for the equity value. Check every figure by hand.",
  "ev.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ev.privacy":
    "Sent to AI: the free cash flows for years 1 to 3, the cost of capital, the growth rate and net debt, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ev.teachingTitle": "Teaching tip",
  "ev.teachingSummary":
    "A business is worth the present value of its future free cash flows. Forecast three years, add a terminal value for the years after, discount both at the weighted average cost of capital, and subtract net debt for the equity.",
  "ev.inputs": "Inputs",
  "ev.assume.scope":
    "The free cash flow discount model: three forecast years, after which free cash flow grows at a constant rate g forever, valued at the start of year 1.",
  "ev.assume.entity":
    "Entity value E is the present value at the weighted average cost of capital w of the year 1 to 3 free cash flows and the year 3 terminal value TV = F3 × (1 + g) ÷ (w − g), which requires w > g.",
  "ev.assume.equity":
    "Equity value Q = E − net debt ND. Negative net debt means financial assets exceed financial liabilities, so the equity value is above the entity value.",
  "ev.assume.excluded":
    "The equity cash flow model and relative valuation are not calculated; more than three forecast years and negative growth are not handled.",
  "ev.group.forecast": "Cash flow forecast",
  "ev.group.discount": "Discounting and debt",
  "ev.fcf1": "Free cash flow, year 1",
  "ev.fcf2": "Free cash flow, year 2",
  "ev.fcf3": "Free cash flow, year 3",
  "ev.wacc": "Weighted average cost of capital (%)",
  "ev.growthRate": "Perpetual growth rate (%)",
  "ev.netDebt": "Net debt",
  "ev.sample": "Load teaching sample MA-32",
  "ev.explain": "Interpret the enterprise valuation",
  "ev.pending": "Interpreting.",
  "ev.outOfScope": "Outside this page; change the inputs first",
  "ev.fixField": "Fix “{field}” first.",
  "ev.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ev.stale": "Inputs changed; interpret again",
  "ev.issue.required": "Enter a value.",
  "ev.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ev.issue.range": "Must be between {min} and {max}.",
  "ev.rule.growth_not_below_wacc":
    "The growth rate is not below the cost of capital, so the perpetual-growth model does not apply",
  "ev.valuationTable": "Valuation details",
  "ev.item": "Item",
  "ev.amount": "Amount",
  "ev.signNote": "Negative amounts carry a minus sign.",
  "ev.row.presentValue1": "Present value, year 1",
  "ev.row.presentValue2": "Present value, year 2",
  "ev.row.presentValue3": "Present value, year 3",
  "ev.row.forecastPresentValue": "Total present value of the forecast years",
  "ev.row.terminalValue": "Terminal value",
  "ev.row.terminalPresentValue": "Present value of the terminal value",
  "ev.row.entityValue": "Entity value",
  "ev.row.netDebt": "Less: net debt",
  "ev.row.equityValue": "Equity value",
  "ev.exact":
    "The terminal value's present value uses the exact terminal value; recomputing from the rounded figure in the table may differ.",
} as const;

export type EnterpriseValuationKey = keyof typeof enterpriseValuationEn;
