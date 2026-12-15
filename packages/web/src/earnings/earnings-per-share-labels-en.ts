// FAMA-46 (D1135): the earnings per share page's English text, downloaded with its lazy chunk.
// The Chinese text is earnings-per-share-labels.ts; the entry adds only `shell.earningsPerShare`.
export const earningsPerShareEn = {
  "eps.title": "Earnings per share",
  "eps.description":
    "Basic EPS from profit, preferred dividends and the weighted average of ordinary shares, then diluted EPS by trying options and convertible bonds one by one, smallest incremental EPS first; check every figure by hand.",
  "eps.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "eps.privacy":
    "Sent to AI: the profit, shares, share changes, options and convertible bond data you typed, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "eps.teachingTitle": "Teaching tip",
  "eps.teachingSummary":
    "Diluted EPS assumes every potential ordinary share that would lower EPS is issued. Each one is tried in order of its incremental EPS and kept only if EPS strictly falls, so diluted EPS is never above basic EPS. Whether an option or bond dilutes depends only on its trial; with a loss every one is antidilutive.",
  "eps.inputs": "Inputs",
  "eps.profit": "Profit for the year",
  "eps.preferredDividends": "Preferred dividends for the year",
  "eps.openingShares": "Ordinary shares at the start of the year",
  "eps.changes": "Share changes (0–4, from the start of the month)",
  "eps.change": "Change {n}",
  "eps.field.month": "Month",
  "eps.field.shares": "Shares (+ issued, − bought back)",
  "eps.options": "Share options (0–2)",
  "eps.field.count": "Options",
  "eps.field.exercisePrice": "Exercise price",
  "eps.field.averagePrice": "Average market price",
  "eps.convertibles": "Convertible bonds (0–2)",
  "eps.field.interest": "Interest expense for the year",
  "eps.field.taxRate": "Income tax rate (%)",
  "eps.field.convertShares": "Shares on conversion",
  "eps.add.changes": "Add a share change",
  "eps.add.options": "Add a share option",
  "eps.add.convertibles": "Add a convertible bond",
  "eps.remove": "Remove {code}",
  "eps.sample": "Load teaching sample FA-23",
  "eps.assumptions":
    "Options and convertible bonds are assumed outstanding all year. Bonus issues and share splits, the control number of continuing profit and contingently issuable shares are out of scope.",
  "eps.issue.required": "Required.",
  "eps.issue.invalid": "Enter a number with at most 2 decimal places.",
  "eps.issue.integer": "Enter a whole number.",
  "eps.issue.range": "Must be between {min} and {max}.",
  "eps.issue.wholeRange": "Must be a whole number from {min} to {max}.",
  "eps.issue.signedShares": "Must be a whole number other than 0, at most {max} either way.",
  "eps.issue.taxRate": "Must be between 0 and 100, with at most 2 decimal places.",
  "eps.issue.shares_not_positive":
    "After {code}, in month order, the shares outstanding are 0 or fewer.",
  "eps.results": "Results",
  "eps.explain": "Interpret earnings per share",
  "eps.incomplete": "Fill in every input to see the result.",
  "eps.fixFields": "Fix the inputs first",
  "eps.pending": "Interpreting.",
  "eps.stale": "Inputs changed; interpret again",
  "eps.figure.available": "Profit available to ordinary shareholders",
  "eps.figure.weightedShares": "Weighted average ordinary shares",
  "eps.figure.basic": "Basic EPS",
  "eps.figure.diluted": "Diluted EPS",
  "eps.process": "Dilution trials",
  "eps.column.order": "No.",
  "eps.column.item": "Item",
  "eps.column.incrementalEarnings": "Incremental earnings",
  "eps.column.incrementalShares": "Incremental shares",
  "eps.column.incrementalEps": "Incremental EPS",
  "eps.column.epsAfter": "EPS after",
  "eps.column.conclusion": "Outcome",
  "eps.conclusion.included": "Dilutive, included",
  "eps.conclusion.excluded": "Antidilutive (EPS rises), excluded",
  "eps.conclusion.noEffect": "EPS unchanged, excluded",
  "eps.conclusion.unranked": "Average price not above exercise price; left out",
  "eps.processNote":
    "Items are added in ascending order of incremental EPS; only those that lower EPS are included.",
  "eps.noPotential": "There are no options or convertible bonds.",
  "eps.noneDilutive": "No item is dilutive: diluted EPS equals basic EPS.",
  "eps.lossNote":
    "With a loss, potential ordinary shares reduce the loss per share, so they are antidilutive and excluded.",
  "eps.rules": "How it is calculated",
  "eps.rule.weighted": "Weighted average shares = opening shares + Σ change × (13 − month) ÷ 12.",
  "eps.rule.basic": "Basic EPS = (profit − preferred dividends) ÷ weighted average shares.",
  "eps.rule.option":
    "An option adds options − options × exercise price ÷ average price shares and no earnings.",
  "eps.rule.convertible":
    "A convertible bond adds interest × (1 − tax rate) earnings and its conversion shares.",
  "eps.rule.order":
    "Items are tried from the smallest incremental EPS (ties O1, O2, C1, C2) and kept only if EPS strictly falls; equal is excluded. With a loss, the same rule excludes every item.",
  "eps.rule.exact":
    "Every decision uses exact values, so two figures shown alike may differ. Figures are rounded half away from zero to 2 places only when shown.",
} as const;

export type EpsKey = keyof typeof earningsPerShareEn;
