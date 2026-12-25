// FAMA-98 (D1364): the significant financing page's English text, downloaded with its lazy chunk.
// The Chinese text is significant-financing-labels.ts; the entry adds only
// `shell.significantFinancing`.
export const significantFinancingEn = {
  "sfc.title": "Significant financing component",
  "sfc.description":
    "Set the transaction price of a contract paid once, years before or after the goods pass, and spread the difference from the consideration year by year by the effective interest method as interest income or expense. Check every figure by hand.",
  "sfc.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "sfc.privacy":
    "Sent to AI: the payment timing, contract consideration, interval in years and discount rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "sfc.teachingTitle": "Teaching tip",
  "sfc.teachingSummary":
    "When payment and transfer are more than a year apart, the price is the cash selling price; the difference from the consideration is interest over the interval.",
  "sfc.inputs": "Inputs",
  "sfc.group.payment": "Payment",
  "sfc.group.financing": "Consideration and financing",
  "sfc.timing": "Payment timing",
  "sfc.timing.deferred": "Deferred: goods first, one payment later",
  "sfc.timing.advance": "Advance: one payment first, goods later",
  "sfc.consideration": "Contract consideration",
  "sfc.years": "Interval (years)",
  "sfc.discountRate": "Discount rate (%)",
  "sfc.sample": "Load teaching sample FA-48",
  "sfc.explain": "Interpret the significant financing component",
  "sfc.pending": "Interpreting.",
  "sfc.outOfScope": "Outside this page; change the inputs first",
  "sfc.fixField": "Fix “{field}” first.",
  "sfc.missingField": "“{field}” is missing; fill in every input to see the result.",
  "sfc.stale": "Inputs changed; interpret again",
  "sfc.issue.required": "Enter a value.",
  "sfc.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "sfc.issue.whole": "Enter a whole number of at most 20 characters.",
  "sfc.issue.range": "Must be between {min} and {max}.",
  "sfc.results": "Results",
  "sfc.price": "Transaction price",
  "sfc.item": "Item",
  "sfc.col.amount": "Amount",
  "sfc.row.consideration": "Contract consideration",
  "sfc.row.transactionPrice": "Transaction price",
  "sfc.row.financingComponent": "Financing component",
  "sfc.schedule": "Effective interest by year",
  "sfc.col.year": "Year",
  "sfc.col.deferred.opening": "Opening amortised cost",
  "sfc.col.deferred.interest": "Interest income",
  "sfc.col.deferred.closing": "Closing amortised cost",
  "sfc.col.advance.opening": "Opening contract liability",
  "sfc.col.advance.interest": "Interest expense",
  "sfc.col.advance.closing": "Closing contract liability",
  "sfc.row.year": "Year {year}",
  "sfc.row.total": "Total",
  "sfc.scheduleNote":
    "Each opening and closing balance is rounded from its exact value and interest = closing − opening, so rounding does not build up and the last year needs no adjustment.",
  "sfc.rounding":
    "Each value is rounded from its exact value, so a column may differ from its subtotal or total by 0.01.",
  "sfc.scope": "How this page calculates:",
  "sfc.scope.contract":
    "The contract has one performance obligation, satisfied when the goods pass at a point in time, and one payment: deferred, the payment comes n years after the goods; in advance, the goods come n years after the payment.",
  "sfc.scope.rate":
    "You enter the discount rate (that of a separate financing transaction with the customer); this page does not judge whether it is reasonable.",
  "sfc.scope.expedient":
    "With an interval of a year or less (here 1 year), the expedient applies and the financing component is ignored.",
  "sfc.scope.interest":
    "Deferred, the difference is unearned financing income recognised as interest income by the effective interest method; in advance, it is interest expense by the same method, added to the contract liability.",
  "sfc.scope.outside":
    "Instalments, variable consideration and setting or changing the discount rate are outside this page.",
  "sfc.scope.netOfTax": "Amounts exclude VAT; this page creates no journal.",
  "sfc.scope.rounding":
    "Each value is rounded once from its exact value: a column may differ from its subtotal or total by 0.01; the claims use exact values.",
} as const;

export type SignificantFinancingKey = keyof typeof significantFinancingEn;
