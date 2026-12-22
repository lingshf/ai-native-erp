// FAMA-81 (D1319): the short-term-financing page's English text, downloaded with its lazy chunk.
// The Chinese text is short-term-financing-labels.ts; the entry adds only `shell.shortTermFinancing`.
export const shortTermFinancingEn = {
  "stf.title": "Short-term financing",
  "stf.description":
    "Compare the cost of forgoing a supplier's cash discount with the effective rate of a short-term loan, and see which choice costs less. Check every figure by hand.",
  "stf.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "stf.privacy":
    "Sent to AI: the cash discount, discount period, credit period, nominal loan rate and compensating balance, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "stf.teachingTitle": "Teaching tip",
  "stf.teachingSummary":
    "Forgoing the discount is a loan from the supplier at a high yearly rate; if a bank lends for less, after its compensating balance, borrow and pay within the discount period.",
  "stf.inputs": "Inputs",
  "stf.assume.scope":
    "This page compares the cost of forgoing a cash discount with the effective rate of a short-term loan, as the buyer.",
  "stf.assume.units":
    "Enter the discount, loan rate and compensating balance as percentages (“2%” is 2), and the two periods as whole days.",
  "stf.discountRate": "Cash discount (%)",
  "stf.discountDays": "Discount period (days)",
  "stf.creditDays": "Credit period (days)",
  "stf.loanRate": "Nominal loan rate (% a year)",
  "stf.compensatingBalance": "Compensating balance (%)",
  "stf.sample": "Load teaching sample MA-37",
  "stf.explain": "Interpret the short-term financing choice",
  "stf.pending": "Interpreting.",
  "stf.outOfScope": "Outside this page; change the inputs first",
  "stf.fixField": "Fix “{field}” first.",
  "stf.missingField": "“{field}” is missing; fill in every input to see the result.",
  "stf.stale": "Inputs changed; interpret again",
  "stf.issue.required": "Enter a value.",
  "stf.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "stf.issue.whole": "Enter a whole number of at most 20 characters.",
  "stf.issue.range": "Must be between {min} and {max}.",
  "stf.rule.credit_not_after_discount":
    "The credit period is not after the discount period; change the inputs",
  "stf.results": "Results",
  "stf.item": "Item",
  "stf.value": "Value",
  "stf.comparison": "Financing cost comparison",
  "stf.row.forgoCost": "Cost of forgoing the discount (%)",
  "stf.row.usableShare": "Usable share of the loan (%)",
  "stf.row.effectiveLoanRate": "Effective loan rate (%)",
  "stf.simplified": "Teaching simplifications:",
  "stf.simplified.year": "A year has 360 days.",
  "stf.simplified.oneTier":
    "One discount tier only (such as “2/10, n/30”): pay within the discount period to take the discount, otherwise pay in full at the end of the credit period.",
  "stf.simplified.interest":
    "The loan pays interest at maturity with the principal, and the compensating balance earns none; discounted interest, add-on interest and revolving credit fees are left out.",
  "stf.simplified.rounding":
    "Each value is worked out exactly and rounded on its own to 2 places; the comparison uses exact values, so borrowing may still win even when both results show the same.",
  "stf.simplified.left":
    "Loan fees, the supplier relationship and credit losses from paying late are left out.",
} as const;

export type ShortTermFinancingKey = keyof typeof shortTermFinancingEn;
