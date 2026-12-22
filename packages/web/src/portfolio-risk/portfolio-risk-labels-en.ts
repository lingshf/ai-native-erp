// FAMA-83 (D1322): the portfolio-risk page's English text, downloaded with its lazy chunk.
// The Chinese text is portfolio-risk-labels.ts; the entry adds only `shell.portfolioRisk`.
export const portfolioRiskEn = {
  "ptf.title": "Portfolio risk and return",
  "ptf.description":
    "Work out the expected return and standard deviation of a portfolio of two securities, and compare them with the weighted average and the lower of the two standard deviations to see how much risk it spreads. Check every figure by hand.",
  "ptf.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ptf.privacy":
    "Sent to AI: the two securities' expected returns and standard deviations, the share in A and the correlation, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ptf.teachingTitle": "Teaching tip",
  "ptf.teachingSummary":
    "A portfolio's expected return is a weighted average, but its standard deviation is below the weighted average whenever the correlation is below 1: that is how a portfolio spreads risk.",
  "ptf.inputs": "Inputs",
  "ptf.assume.scope":
    "This page builds a portfolio of two risky securities, A and B; whatever is not invested in A is invested in B.",
  "ptf.assume.units":
    "Enter returns, standard deviations and the share in A as percentages (“10%” is 10), and the correlation as a number from −1 to 1; only the correlation may take a minus sign.",
  "ptf.returnA": "Expected return of A (%)",
  "ptf.stdDevA": "Standard deviation of A (%)",
  "ptf.returnB": "Expected return of B (%)",
  "ptf.stdDevB": "Standard deviation of B (%)",
  "ptf.weightA": "Share invested in A (%)",
  "ptf.correlation": "Correlation coefficient",
  "ptf.sample": "Load teaching sample MA-38",
  "ptf.explain": "Interpret portfolio risk and return",
  "ptf.pending": "Interpreting.",
  "ptf.fixField": "Fix “{field}” first.",
  "ptf.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ptf.stale": "Inputs changed; interpret again",
  "ptf.issue.required": "Enter a value.",
  "ptf.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ptf.issue.range": "Must be between {min} and {max}.",
  "ptf.results": "Results",
  "ptf.item": "Item",
  "ptf.value": "Value",
  "ptf.table": "Portfolio return and standard deviation",
  "ptf.row.weightB": "Share invested in B (%)",
  "ptf.row.portfolioReturn": "Expected portfolio return (%)",
  "ptf.row.portfolioStdDev": "Portfolio standard deviation (%)",
  "ptf.row.weightedStdDev": "Weighted average standard deviation (%)",
  "ptf.simplified": "Teaching simplifications:",
  "ptf.simplified.twoSecurities":
    "Only two risky securities, A and B; the share in B is 1 minus the share in A.",
  "ptf.simplified.noShort": "No short selling and no borrowing: each share is between 0% and 100%.",
  "ptf.simplified.given":
    "Expected returns, standard deviations and the correlation are given; this page does not estimate them from history.",
  "ptf.simplified.rounding":
    "Each value is worked out exactly and rounded on its own to 2 places; comparisons use exact values (squares, to the whole number), so two results that show the same may still be judged different.",
  "ptf.simplified.left":
    "The capital asset pricing model and the β coefficient are left out, and no efficient frontier or capital market line is drawn.",
} as const;

export type PortfolioRiskKey = keyof typeof portfolioRiskEn;
