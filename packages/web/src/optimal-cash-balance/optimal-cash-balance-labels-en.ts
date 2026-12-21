// FAMA-61 (D1233): the optimal cash balance page's English text, downloaded with its lazy chunk.
// The Chinese text is optimal-cash-balance-labels.ts; the entry adds only
// `shell.optimalCashBalance`.
export const optimalCashBalanceEn = {
  "ocb.title": "Optimal cash balance",
  "ocb.results": "Results",
  "ocb.description":
    "The inventory (Baumol) model's optimal cash balance C* = √(2TF/K), with the opportunity, transaction and total cost at C* and at the current balance. Check every figure by hand.",
  "ocb.noJournal":
    "Calculated in your browser only: nothing is read from the company's books, no journal is created and income tax is not considered.",
  "ocb.privacy":
    "Sent to AI: your annual cash requirement, cost per conversion, opportunity cost rate and current cash balance, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ocb.teachingTitle": "Teaching tip",
  "ocb.teachingSummary":
    "C* is rounded once to 0.01, half up. The opportunity and transaction costs are each rounded once; the total is their exact sum rounded once, so it may differ from the two shown by 0.01.",
  "ocb.inputs": "Inputs",
  "ocb.cashRequirement": "Annual cash requirement T",
  "ocb.conversionCost": "Cost per conversion F",
  "ocb.opportunityRate": "Opportunity cost rate K (%)",
  "ocb.currentBalance": "Current cash balance C0",
  "ocb.assume.even":
    "Cash is used evenly through the year; a shortfall is met at once by selling securities, so cash never runs short.",
  "ocb.assume.fixed":
    "Each conversion costs the same, whatever the amount; the securities' annual yield K is known.",
  "ocb.assume.scope":
    "Income tax is not considered; this page only calculates, reads no books and creates no journal.",
  "ocb.sample": "Load teaching sample MA-26",
  "ocb.explain": "Interpret the optimal cash balance",
  "ocb.pending": "Interpreting.",
  "ocb.fixFields": "Fix the inputs first",
  "ocb.incomplete": "Fill in every input to see the result.",
  "ocb.stale": "Inputs changed; interpret again",
  "ocb.issue.required": "Enter a value.",
  "ocb.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ocb.issue.range": "Must be between {min} and {max}.",
  "ocb.formula": "C* = √(2TF/K) ≈ {value}",
  "ocb.costs": "Cash holding costs",
  "ocb.item": "Item",
  "ocb.optimal": "Optimal",
  "ocb.current": "Current",
  "ocb.balanceRow": "Cash balance",
  "ocb.opportunityCostRow": "Opportunity cost",
  "ocb.transactionCostRow": "Transaction cost",
  "ocb.totalCostRow": "Total cost",
  "ocb.conversionsRow": "Conversions a year",
  "ocb.rounding":
    "The total cost is rounded from the exact value and may differ from the sum of the two costs by 0.01.",
} as const;

export type OptimalCashBalanceKey = keyof typeof optimalCashBalanceEn;
