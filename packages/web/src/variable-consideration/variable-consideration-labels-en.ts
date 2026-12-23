// FAMA-90 (D1340): the variable-consideration page's English text, downloaded with its lazy chunk.
// The Chinese text is variable-consideration-labels.ts; the entry adds only
// `shell.variableConsideration`.
export const variableConsiderationEn = {
  "vc.title": "Variable consideration",
  "vc.description":
    "From the fixed consideration and up to three possible outcomes of the variable consideration with their probabilities, estimate the variable consideration by the chosen method, limit it by your constraint limit, and find the transaction price. Check every figure by hand.",
  "vc.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "vc.privacy":
    "Sent to AI: the fixed consideration, the three outcomes' amounts and probabilities, the method and the constraint limit, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "vc.teachingTitle": "Teaching tip",
  "vc.teachingSummary":
    "The expected value weights each outcome by its probability; the most likely amount is the outcome with the largest probability. Only the part of the estimate that is highly probable not to reverse significantly enters the transaction price.",
  "vc.inputs": "Inputs",
  "vc.outcome1": "Outcome 1",
  "vc.outcome2": "Outcome 2",
  "vc.outcome3": "Outcome 3",
  "vc.fixedConsideration": "Fixed consideration",
  "vc.amount1": "Outcome 1 amount",
  "vc.amount2": "Outcome 2 amount",
  "vc.amount3": "Outcome 3 amount",
  "vc.probability": "Probability (%)",
  "vc.probability1": "Outcome 1 probability (%)",
  "vc.probability2": "Outcome 2 probability (%)",
  "vc.probability3": "Outcome 3 probability (%)",
  "vc.method": "Method",
  "vc.method.expectedValue": "Expected value",
  "vc.method.mostLikely": "Most likely amount",
  "vc.constraintAmount": "Constraint limit",
  "vc.sample": "Load teaching sample FA-44",
  "vc.explain": "Interpret the variable consideration",
  "vc.pending": "Interpreting.",
  "vc.outOfScope": "Outside this page; change the inputs first",
  "vc.fixField": "Fix “{field}” first.",
  "vc.missingField": "“{field}” is missing; fill in every input to see the result.",
  "vc.stale": "Inputs changed; interpret again",
  "vc.issue.required": "Enter a value.",
  "vc.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "vc.issue.range": "Must be between {min} and {max}.",
  "vc.rule.probability_sum": "The three probabilities do not add up to 100%; change the inputs",
  "vc.rule.most_likely_tie":
    "More than one outcome with different amounts has the largest probability, so the most likely amount is not unique; change the inputs",
  "vc.results": "Results",
  "vc.outcomes": "Outcomes",
  "vc.outcome": "Outcome",
  "vc.amount": "Amount",
  "vc.col.probability": "Prob. (%)",
  "vc.weighted": "Weighted",
  "vc.row.total": "Total: expected value",
  "vc.price": "Transaction price",
  "vc.item": "Item",
  "vc.row.expectedValue": "Expected value",
  "vc.row.mostLikely": "Most likely amount",
  "vc.row.estimate": "Chosen estimate ({method})",
  "vc.row.constraintAmount": "Constraint limit",
  "vc.row.constrained": "Less: constrained amount",
  "vc.row.included": "Variable consideration included",
  "vc.row.fixedConsideration": "Add: fixed consideration",
  "vc.row.transactionPrice": "Transaction price",
  "vc.rounding":
    "Each value is rounded from its exact value, so the shown rows may differ from the shown expected value by 0.01.",
  "vc.scope": "How this page calculates:",
  "vc.scope.outcomes":
    "At most three possible outcomes; with fewer, fill the spare row with amount 0 and probability 0.",
  "vc.scope.probabilities": "You enter each outcome's probability; the three must add up to 100%.",
  "vc.scope.constraint":
    "You judge the amount that is highly probable not to reverse significantly and enter it as the constraint limit; this page does not assess the chance of a reversal.",
  "vc.scope.nonNegative":
    "No amount is negative: a bonus is the higher outcome, a discount or penalty the lower one (no bonus is 0); do not enter negative numbers.",
  "vc.scope.priceOnly":
    "This page only finds the transaction price: it does not allocate it to performance obligations or recognise revenue (see the five-step revenue page) and creates no journal.",
  "vc.scope.rounding":
    "Each value is rounded once from its exact value, so the results table's rows may differ from the shown expected value by 0.01; the claims use exact values: when the exact estimate is just above the limit, the constrained amount may show 0.00 yet still count as constrained.",
} as const;

export type VariableConsiderationKey = keyof typeof variableConsiderationEn;
