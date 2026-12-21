// FAMA-54 (D1183): the investment-property page's English text, downloaded with its lazy chunk.
// The Chinese text is investment-property-labels.ts; the entry adds only
// `shell.investmentProperty`.
export const investmentPropertyEn = {
  "ip.title": "Investment property",
  "ip.results": "Results",
  "ip.description":
    "One investment property under the cost model (straight-line depreciation) and the fair value model (no depreciation; fair value changes in profit or loss), compared year by year; check every figure by hand.",
  "ip.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ip.privacy":
    "Sent to AI: your cost, residual value, useful life and year-end fair values, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ip.teachingTitle": "Teaching tip",
  "ip.teachingSummary":
    "The two models differ only in timing: by any year end the fair value model has put exactly fair value − cost-model carrying amount more into profit or loss. A fall in fair value hits that year's profit or loss, yet the cumulative total can still be higher than under the cost model.",
  "ip.inputs": "Inputs",
  "ip.assume.asset":
    "One investment property measured from the beginning of the year it is acquired, by year; its cost is also the fair value model's starting point. Rental income is the same under both models and is not shown.",
  "ip.assume.models":
    "Cost model: depreciate cost − residual value straight-line over the life; fair value model: no depreciation, each year's change in fair value goes to profit or loss.",
  "ip.assume.rounding":
    "Each year's depreciation is cumulative rounding: year k = round(k·X / n) − round((k − 1)·X / n), half away from zero.",
  "ip.cost": "Cost C",
  "ip.residual": "Residual value R",
  "ip.life": "Useful life n (years)",
  "ip.years": "Years compared m",
  "ip.fairValue": "Fair value, end of year {n}",
  "ip.sample": "Load teaching sample FA-27",
  "ip.explain": "Interpret the investment property",
  "ip.pending": "Interpreting.",
  "ip.fixFields": "Fix the inputs first",
  "ip.incomplete": "Fill in every input to see the result.",
  "ip.stale": "Inputs changed; interpret again",
  "ip.issue.required": "Enter a fair value.",
  "ip.issue.whole": "Enter a whole number.",
  "ip.issue.amount": "Enter a number with at most 2 decimal places.",
  "ip.issue.range": "Must be between {min} and {max}.",
  "ip.issue.residual": "Must be at least 0.00 and below the cost.",
  "ip.issue.exceedsLife": "Cannot exceed the useful life.",
  "ip.schedule": "Year by year",
  "ip.year": "Year",
  "ip.yearN": "Year {n}",
  "ip.total": "Total",
  "ip.costDepreciation": "Cost-model depreciation",
  "ip.costCarrying": "Cost-model carrying amount",
  "ip.fairValueCol": "Fair value",
  "ip.fairValueChange": "Fair value change",
  "ip.difference": "Profit or loss difference",
  "ip.cumulative": "Cumulative difference",
} as const;

export type InvestmentPropertyKey = keyof typeof investmentPropertyEn;
