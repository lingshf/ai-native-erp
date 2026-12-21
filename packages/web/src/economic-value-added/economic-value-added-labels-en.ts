// FAMA-57 (D1213): the economic value added page's English text, downloaded with its lazy chunk.
// The Chinese text is economic-value-added-labels.ts; the entry adds only
// `shell.economicValueAdded`.
export const economicValueAddedEn = {
  "eva.title": "Economic value added",
  "eva.results": "Results",
  "eva.description":
    "NOPAT from net profit with interest and the R&D adjustment added back after tax, the adjusted capital and its capital charge, then economic value added; check every figure by hand.",
  "eva.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "eva.privacy":
    "Sent to AI: your net profit, interest, R&D adjustment, tax rate, average equity, average interest-bearing debt, average construction in progress, cost rate and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "eva.teachingTitle": "Teaching tip",
  "eva.teachingSummary":
    "The after-tax adjustment and the capital charge are each rounded once to 0.01, half away from zero; NOPAT, the adjusted capital and EVA are exact sums. ROIC uses the rounded NOPAT and is rounded to 0.01 percentage point, for comparison only.",
  "eva.inputs": "Inputs",
  "eva.assume.direct":
    "Enter the R&D adjustment as this period's expensed R&D and interest as the interest in finance costs; this page does not split capitalised from expensed R&D.",
  "eva.assume.average":
    "Equity, interest-bearing debt and construction in progress are entered as averages; this page does not average opening and closing balances.",
  "eva.assume.sign":
    "Whether value was created depends only on the sign of EVA, never on comparing the shown ROIC with the cost rate.",
  "eva.assume.scope":
    "Simplified basis: no adjustment for non-recurring gains, non-interest-bearing current liabilities, goodwill, deferred tax or other accounting items.",
  "eva.profit": "Profit adjustment",
  "eva.capital": "Capital employed",
  "eva.rate": "Cost of capital rate",
  "eva.netProfit": "Net profit NI",
  "eva.interest": "Interest expense I",
  "eva.rdAdjust": "R&D adjustment R",
  "eva.taxRate": "Tax rate T (%)",
  "eva.equity": "Average equity E",
  "eva.debt": "Average interest-bearing debt D",
  "eva.construction": "Average construction in progress C",
  "eva.costRate": "Cost of capital rate W (%)",
  "eva.sample": "Load teaching sample MA-24",
  "eva.explain": "Interpret the economic value added",
  "eva.pending": "Interpreting.",
  "eva.fixFields": "Fix the inputs first",
  "eva.incomplete": "Fill in every input to see the result.",
  "eva.stale": "Inputs changed; interpret again",
  "eva.issue.required": "Enter a value.",
  "eva.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "eva.issue.range": "Must be between {min} and {max}.",
  "eva.issue.capitalNotPositive": "The adjusted capital must be greater than zero.",
  "eva.item": "Item",
  "eva.amount": "Amount",
  "eva.adjustmentRow": "Adjustment (after tax)",
  "eva.nopatRow": "NOPAT",
  "eva.capitalRow": "Adjusted capital",
  "eva.chargeRow": "Capital charge",
  "eva.evaRow": "Economic value added",
  "eva.roicRow": "Return on invested capital",
  "eva.roicHidden": "Return on invested capital is beyond the display range and is not shown.",
} as const;

export type EconomicValueAddedKey = keyof typeof economicValueAddedEn;
