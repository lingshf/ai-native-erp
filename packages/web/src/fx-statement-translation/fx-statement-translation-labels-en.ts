// FAMA-63 (D1251): the foreign-currency statement translation page's English text, downloaded
// with its lazy chunk. The Chinese text is fx-statement-translation-labels.ts; the entry adds only
// `shell.fxStatementTranslation`.
export const fxStatementTranslationEn = {
  "fst.title": "Foreign-currency statement translation",
  "fst.results": "Results",
  "fst.description":
    "A wholly owned foreign subsidiary's balance sheet translated into RMB by the current-rate method (CAS 19, article 12): each line at its rate, the gap as the translation difference in other comprehensive income; check every figure by hand.",
  "fst.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "fst.privacy":
    "Sent to AI: the subsidiary's figures in foreign currency, last year's translated balances in RMB, the three rates, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "fst.teachingTitle": "Teaching tip",
  "fst.teachingSummary":
    "Assets and liabilities use the closing rate, paid-in capital its historical rate and the net profit the average rate; retained earnings roll forward in RMB. With different rates the translated balance sheet does not balance by itself: the balancing figure is the translation difference, shown in other comprehensive income within owners' equity.",
  "fst.inputs": "Inputs",
  "fst.assume.scope":
    "One wholly owned subsidiary, one foreign currency, this year end only; no appropriations or dividends this year and no other equity items.",
  "fst.assume.tieOut":
    "This page does not check that the foreign-currency retained earnings tie to this year's net profit.",
  "fst.assume.revaluation":
    "This page translates a subsidiary's statements and the difference goes to other comprehensive income; for the year-end adjustment of the company's own foreign-currency monetary items see the FX revaluation page.",
  "fst.group.foreign": "Subsidiary's statements (foreign currency)",
  "fst.group.opening": "Last year's translated balances (RMB)",
  "fst.group.rates": "Exchange rates",
  "fst.totalAssets": "Total assets A",
  "fst.totalLiabilities": "Total liabilities L",
  "fst.paidInCapital": "Paid-in capital K",
  "fst.netProfit": "Net profit this year NP",
  "fst.openingRetainedEarnings": "Opening retained earnings RE₀",
  "fst.openingTranslationDifference": "Opening translation difference OCI₀",
  "fst.closingRate": "Closing rate r_C",
  "fst.capitalRate": "Historical rate of paid-in capital r_K",
  "fst.averageRate": "Average rate r_avg",
  "fst.sample": "Load teaching sample FA-32",
  "fst.explain": "Interpret the foreign-currency statement translation",
  "fst.pending": "Interpreting.",
  "fst.fixField": "Fix “{field}” first.",
  "fst.missingField": "“{field}” is missing; fill in every input to see the result.",
  "fst.stale": "Inputs changed; interpret again",
  "fst.issue.required": "Enter a value.",
  "fst.issue.invalidAmount": "Enter a number with at most 2 decimal places and 20 characters.",
  "fst.issue.invalidRate": "Enter a rate with at most 4 decimal places and 20 characters.",
  "fst.issue.range": "Must be between {min} and {max}.",
  "fst.statement": "Translated balance sheet",
  "fst.item": "Item",
  "fst.foreign": "Foreign currency",
  "fst.rate": "Rate",
  "fst.rmb": "RMB",
  "fst.none": "—",
  "fst.row.assets": "Total assets",
  "fst.row.liabilities": "Total liabilities",
  "fst.row.paidInCapital": "Paid-in capital",
  "fst.row.retainedEarnings": "Retained earnings",
  "fst.row.translationDifference": "Other comprehensive income (translation difference)",
  "fst.row.equity": "Total owners' equity",
  "fst.row.total": "Total liabilities and owners' equity",
  "fst.netProfitLine": "Net profit {netProfit} × average rate {rate} = {translated}",
  "fst.differenceLine":
    "This year's translation difference = closing {closing} − opening {opening} = {difference}",
} as const;

export type FxStatementTranslationKey = keyof typeof fxStatementTranslationEn;
