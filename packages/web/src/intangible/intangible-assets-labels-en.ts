// FAMA-43 (D1129): the intangible assets page's English text, downloaded with its lazy chunk.
// The Chinese text is intangible-assets-labels.ts; the entry adds only `shell.intangibleAssets`.
export const intangibleAssetsEn = {
  "intangible.title": "Intangible assets and R&D spending",
  "intangible.description":
    "Enter the research spending, the development spending that does and does not qualify, the useful life and the month it is ready, with an optional year-end impairment test, and see on one page what is expensed, what becomes an intangible asset, the amortisation table (from the month it is ready) and the impairment with the amortisation after it.",
  "intangible.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "intangible.privacy":
    "Sent to AI: the research and development spending, useful life and month it is ready that you typed, the impairment test when ticked, and this page's results. No project name, company name, ledger balances, journals, register data or sample id.",
  "intangible.teachingTitle": "Teaching tip",
  "intangible.teachingSummary":
    "Research spending is always expensed; development spending becomes an intangible asset only when it meets the conditions. Amortisation starts in the month the asset is ready (fixed assets: the following month), straight-line with no residual value. An impairment found at a year end is never reversed; the recoverable amount is amortised over the months left.",
  "intangible.inputs": "Inputs",
  "intangible.scopeNote":
    "A finite useful life only: an indefinite life is outside this page. Amounts are in cents.",
  "intangible.field.name": "Project name (this page only)",
  "intangible.field.research": "Research spending",
  "intangible.field.developmentExpensed": "Development spending not qualifying",
  "intangible.field.developmentCapitalised": "Development spending qualifying",
  "intangible.field.lifeYears": "Useful life (years)",
  "intangible.field.startMonth": "Month ready for use (year 1)",
  "intangible.field.tested": "Year-end impairment test",
  "intangible.field.testYear": "Tested at the end of year",
  "intangible.field.recoverable": "Recoverable amount",
  "intangible.sample": "Load teaching sample FA-22",
  "intangible.issue.required": "Required.",
  "intangible.issue.invalid_decimal": "Enter a number with at most 2 decimals.",
  "intangible.issue.too_small": "Must be at least {min}.",
  "intangible.issue.too_large": "Must be at most {max}.",
  "intangible.issue.out_of_range": "Enter a whole number from 1 to {max}.",
  "intangible.issue.impairment_year_out_of_range": "Must be a year from 1 to the useful life.",
  "intangible.issue.impairment_without_asset":
    "Nothing is capitalised, so there is nothing to test.",
  "intangible.results": "Amortisation and impairment",
  "intangible.explain": "Interpret amortisation and impairment",
  "intangible.incomplete": "Fill in every input to see the results.",
  "intangible.fixFields": "Fix the inputs first",
  "intangible.pending": "Interpreting.",
  "intangible.stale": "Inputs changed; interpret again",
  "intangible.spending": "Where the spending goes",
  "intangible.row.research": "Research spending: expensed",
  "intangible.row.development": "Development not qualifying: expensed",
  "intangible.row.expensed": "Expensed in total",
  "intangible.row.capitalised": "Intangible asset formed",
  "intangible.row.firstYear": "Year 1's expense (with year 1's amortisation and loss)",
  "intangible.noAsset":
    "No intangible asset is formed: everything is expensed and nothing is amortised.",
  "intangible.asset":
    "Amortised from month {month} of year 1, the month it is ready, straight-line over {years} years with no residual value: {months} months in all.",
  "intangible.loss":
    "At the end of year {year} the carrying amount {carrying} is above the recoverable amount {recoverable}: an impairment of {loss}.",
  "intangible.reamortise":
    "From year {next} the recoverable amount is amortised over the months left; the impairment is never reversed.",
  "intangible.writtenOff": "Later years are not amortised; the impairment is never reversed.",
  "intangible.noLoss":
    "At the end of year {year} the recoverable amount {recoverable} is not below the carrying amount {carrying}: no impairment and no write-up.",
  "intangible.schedule": "Amortisation table",
  "intangible.column.year": "Year",
  "intangible.column.months": "Months",
  "intangible.column.amortisation": "Amortisation",
  "intangible.column.impairment": "Impairment loss",
  "intangible.column.carryingEnd": "Closing carrying amount",
  "intangible.year": "Year {n}",
  "intangible.total": "Total",
  "intangible.identity":
    "Amortisation {amortisation} + impairment {loss} = the asset's cost {capitalised}; the last year closes at 0.",
  "intangible.rounding":
    "Each year's share follows its months, in cents by largest remainders; an equal remainder goes to the earlier year.",
} as const;

export type IntangibleKey = keyof typeof intangibleAssetsEn;
