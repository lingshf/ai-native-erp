// FAMA-52 (D1173): the government-grant page's English text, downloaded with its lazy chunk. The
// Chinese text is government-grant-labels.ts; the entry adds only `shell.governmentGrants`.
export const governmentGrantEn = {
  "gg.title": "Government grants",
  "gg.results": "Results",
  "gg.description":
    "An asset-related government grant under the gross method (deferred income released as the asset is depreciated) and the net method (the grant deducted from the asset), compared year by year; check every figure by hand.",
  "gg.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "gg.privacy":
    "Sent to AI: your cost, residual value, useful life and grant, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "gg.teachingTitle": "Teaching tip",
  "gg.teachingSummary":
    "At exact amounts both methods put the same amount into profit or loss every year: depreciation − release = net-method depreciation; only the presentation differs. The grant is capped at the depreciable amount; when it covers all of it the net method depreciates nothing. Rounded to the cent a year may differ by a cent or two and the gross method's net effect may even be −0.01, but the totals always agree.",
  "gg.inputs": "Inputs",
  "gg.assume.asset":
    "One fixed asset and one grant received when it is acquired; depreciation starts at the beginning of that year, straight-line by year.",
  "gg.assume.methods":
    "Gross method: depreciate cost − residual value and release the grant over the same life at the same pace; net method: depreciate cost − residual value − grant.",
  "gg.assume.rounding":
    "Each year's amount is cumulative rounding: year k = round(k·X / n) − round((k − 1)·X / n), half away from zero, so the years add up to X exactly.",
  "gg.cost": "Cost C",
  "gg.residual": "Residual value R",
  "gg.life": "Useful life n (years)",
  "gg.grant": "Grant G",
  "gg.sample": "Load teaching sample FA-26",
  "gg.explain": "Interpret the government grant",
  "gg.pending": "Interpreting.",
  "gg.fixFields": "Fix the inputs first",
  "gg.incomplete": "Fill in every input to see the result.",
  "gg.stale": "Inputs changed; interpret again",
  "gg.issue.whole": "Enter a whole number.",
  "gg.issue.amount": "Enter a number with at most 2 decimal places.",
  "gg.issue.range": "Must be between {min} and {max}.",
  "gg.issue.residual": "Must be at least 0.00 and below the cost.",
  "gg.issue.exceeds": "The grant cannot exceed cost − residual value.",
  "gg.schedule": "Year by year",
  "gg.year": "Year",
  "gg.yearN": "Year {n}",
  "gg.total": "Total",
  "gg.grossDepreciation": "Gross-method depreciation",
  "gg.release": "Deferred income released",
  "gg.grossNet": "Gross-method net effect",
  "gg.netDepreciation": "Net-method depreciation",
  "gg.difference": "Difference",
} as const;

export type GovernmentGrantKey = keyof typeof governmentGrantEn;
