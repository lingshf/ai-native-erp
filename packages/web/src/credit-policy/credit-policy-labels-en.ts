// FAMA-60 (D1232): the credit policy page's English text, downloaded with its lazy chunk. The
// Chinese text is credit-policy-labels.ts; the entry adds only `shell.creditPolicy`.
export const creditPolicyEn = {
  "cp.title": "Credit policy decision",
  "cp.results": "Results",
  "cp.description":
    "Each plan's contribution less the interest on receivables, bad debts, cash discounts and collection costs gives its pre-tax profit; the difference decides the credit policy. Check every figure by hand.",
  "cp.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "cp.privacy":
    "Sent to AI: your variable cost rate, cost of capital rate, both plans' credit sales, collection days, bad debt rate, discount rate, discount share and collection cost, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "cp.teachingTitle": "Teaching tip",
  "cp.teachingSummary":
    "The contribution, the interest on receivables, the bad debts and the discount cost are each rounded once to 0.01, half away from zero; the collection cost, the pre-tax profit and every difference are exact.",
  "cp.inputs": "Inputs",
  "cp.shared": "Shared",
  "cp.current": "Current",
  "cp.proposed": "Proposed",
  "cp.delta": "Difference",
  "cp.variableCostRate": "Variable cost rate v (%)",
  "cp.capitalCostRate": "Cost of capital rate k (%)",
  "cp.sales": "Annual credit sales S",
  "cp.collectionDays": "Average collection period D (days)",
  "cp.badDebtRate": "Bad debt rate b (%)",
  "cp.discountRate": "Cash discount rate d (%)",
  "cp.discountShare": "Share of sales taking the discount p (%)",
  "cp.collectionCost": "Collection cost C",
  "cp.sample": "Load teaching sample MA-25",
  "cp.explain": "Interpret the credit policy decision",
  "cp.pending": "Interpreting.",
  "cp.fixFields": "Fix the inputs first",
  "cp.incomplete": "Fill in every input to see the result.",
  "cp.stale": "Inputs changed; interpret again",
  "cp.issue.required": "Enter a value.",
  "cp.issue.invalid":
    "Enter a number with at most 2 decimal places (days: a whole number) and 20 characters.",
  "cp.issue.range": "Must be between {min} and {max}.",
  "cp.issue.shareWithoutDiscount": "With no cash discount, the share taking it must be 0.",
  "cp.comparison": "Plan comparison",
  "cp.item": "Item",
  "cp.contributionRow": "Contribution",
  "cp.interestRow": "Interest on receivables",
  "cp.badDebtsRow": "Bad debts",
  "cp.discountCostRow": "Cash discount cost",
  "cp.collectionCostRow": "Collection cost",
  "cp.resultRow": "Pre-tax profit",
  "cp.assume.year":
    "A year has 360 days; enter the average collection period directly, in whole days.",
  "cp.assume.interest":
    "The interest on receivables is an opportunity cost, not interest actually paid.",
  "cp.assume.scope":
    "Excludes VAT and income tax and ignores changes in inventory and payables; this page only calculates.",
} as const;

export type CreditPolicyKey = keyof typeof creditPolicyEn;
