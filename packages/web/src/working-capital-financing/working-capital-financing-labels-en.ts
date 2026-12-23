// FAMA-91 (D1341): the working capital financing page's English text, downloaded with its lazy
// chunk. The Chinese text is working-capital-financing-labels.ts; the entry adds only
// `shell.workingCapitalFinancing`.
export const workingCapitalFinancingEn = {
  "wcf.title": "Working capital financing",
  "wcf.description":
    "From long-term assets, permanent and temporary current assets and the three long-term sources, work out total assets, temporary debt, idle funds and the long-term funding ratio at the seasonal trough and peak, and the type of working capital financing strategy.",
  "wcf.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "wcf.privacy":
    "Sent to AI: long-term assets, permanent and temporary current assets, equity, long-term debt and spontaneous current liabilities, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "wcf.teachingTitle": "Teaching tip",
  "wcf.inputs": "Inputs",
  "wcf.assume.units": "Enter amounts with at most 2 decimal places and no sign.",
  "wcf.assets": "Assets",
  "wcf.sources": "Funding sources",
  "wcf.longTermAssets": "Long-term assets",
  "wcf.stableCurrentAssets": "Permanent current assets",
  "wcf.volatileCurrentAssets": "Temporary current assets (peak)",
  "wcf.equity": "Equity",
  "wcf.longTermDebt": "Long-term debt",
  "wcf.operatingCurrentLiabilities": "Spontaneous current liabilities",
  "wcf.sample": "Load teaching sample MA-42",
  "wcf.explain": "Interpret the working capital financing strategy",
  "wcf.pending": "Interpreting.",
  "wcf.outOfScope": "Outside this page; change the inputs first",
  "wcf.fixField": "Fix “{field}” first.",
  "wcf.missingField": "“{field}” is missing; fill in every input to see the result.",
  "wcf.stale": "Inputs changed; interpret again",
  "wcf.issue.required": "Enter a value.",
  "wcf.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "wcf.issue.range": "Must be between {min} and {max}.",
  "wcf.rule.long_term_assets_not_covered":
    "Long-term sources are below long-term assets, so the ratio is negative, outside this page; change the inputs",
  "wcf.rule.ratio_over_hundred":
    "The trough long-term funding ratio is above 100, outside this page; change the inputs",
  "wcf.results": "Results",
  "wcf.sourcesTable": "Long-term sources",
  "wcf.pointsTable": "Trough and peak",
  "wcf.item": "Item",
  "wcf.amount": "Amount",
  "wcf.trough": "Trough",
  "wcf.peak": "Peak",
  "wcf.row.totalSources": "Total long-term sources",
  "wcf.row.operatingCurrentAssets": "Operating current assets",
  "wcf.row.totalAssets": "Total assets",
  "wcf.row.lessSources": "Less: long-term sources",
  "wcf.row.temporaryDebt": "Temporary debt",
  "wcf.row.idleFunds": "Idle funds",
  "wcf.row.ratio": "Long-term funding ratio",
  "wcf.rounding":
    "The ratio is rounded from its exact value; a shown 1.00 is still classified by the exact value.",
  "wcf.simplified": "Teaching simplifications:",
  "wcf.simplified.points":
    "One seasonal trough and one peak only: operating current assets are the permanent current assets at the trough and permanent plus temporary ones at the peak; no monthly series of assets.",
  "wcf.simplified.spontaneous":
    "Spontaneous current liabilities (accounts payable and other spontaneous liabilities) count as a long-term source, as the textbook does.",
  "wcf.simplified.temporaryDebt":
    "Temporary debt means short-term financial liabilities (such as short-term loans), the part of total assets beyond long-term sources; long-term sources beyond total assets are idle funds.",
  "wcf.simplified.trough":
    "The strategy is classified by the trough ratio only: equal to 1 is matching, above 1 conservative and below 1 aggressive.",
  "wcf.simplified.noAdvice":
    "This page only classifies the strategy: it neither recommends one nor works out financing costs.",
  "wcf.simplified.exact":
    "The ratio is rounded once from its exact value; a shown 1.00 is still classified by the exact value.",
} as const;

export type WorkingCapitalFinancingKey = keyof typeof workingCapitalFinancingEn;
