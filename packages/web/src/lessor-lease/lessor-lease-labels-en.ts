// FAMA-75 (D1309): the lessor-lease page's English text, downloaded with its lazy chunk. The
// Chinese text is lessor-lease-labels.ts; the entry adds only `shell.lessorLease`.
export const lessorLeaseEn = {
  "ll.title": "Lessor lease",
  "ll.results": "Results",
  "ll.description":
    "Classify a lease from the lessor's side as a finance or operating lease, then measure the investment in the lease and its finance income period by period, or the straight-line rental income. Check every figure by hand.",
  "ll.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ll.privacy":
    "Sent to AI: the rent, lease term, implicit rate, unguaranteed residual and useful life, and this page's results. No schedule, company name, ledger balances, journals, register data or sample id.",
  "ll.teachingTitle": "Teaching tip",
  "ll.teachingSummary":
    "A lease that transfers substantially all the risks and rewards of the asset is a finance lease for the lessor: it carries the net investment and earns finance income on it. Otherwise the lessor keeps the asset and earns rent.",
  "ll.inputs": "Inputs",
  "ll.assume.scope":
    "The lessor leases an asset for n periods and receives an equal rent P at the end of each; at the end of the term the asset returns to the lessor with its unguaranteed residual value U. The implicit rate r is per period.",
  "ll.assume.values":
    "The present value of the lease receipts PVp discounts the rents at r; the fair value FV adds U discounted at r. The implicit rate makes the two equal by definition (no initial direct costs here), so the fair value is not an input.",
  "ll.assume.tests":
    "Teaching simplification: a finance lease if the term is at least 75% of the useful life (n ≥ 75% × L) or the present value is at least 90% of the fair value (PVp ≥ 90% × FV); otherwise an operating lease. Ownership transfer, bargain purchase options and specialised assets are not judged.",
  "ll.assume.measure":
    "Finance lease: gross investment G = n × P + U, net investment N = FV, unearned finance income UF = G − N, earned period by period by the effective-interest method. Operating lease: rental income P each period on a straight-line basis, n × P over the term; depreciation is not calculated.",
  "ll.group.terms": "Lease terms",
  "ll.group.asset": "Leased asset",
  "ll.rent": "Rent per period",
  "ll.periods": "Lease term (periods)",
  "ll.ratePercent": "Implicit rate per period (%)",
  "ll.unguaranteedResidual": "Unguaranteed residual value",
  "ll.usefulLife": "Useful life (periods)",
  "ll.sample": "Load teaching sample FA-38",
  "ll.explain": "Interpret the lessor lease",
  "ll.pending": "Interpreting.",
  "ll.outOfScope": "Outside this page; change the inputs first",
  "ll.fixField": "Fix “{field}” first.",
  "ll.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ll.stale": "Inputs changed; interpret again",
  "ll.issue.required": "Enter a value.",
  "ll.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ll.issue.whole": "Enter a whole number of at most 20 characters.",
  "ll.issue.range": "Must be between {min} and {max}.",
  "ll.rule.term_exceeds_life": "The lease term is longer than the useful life; change the inputs",
  "ll.item": "Item",
  "ll.value": "Value",
  "ll.amount": "Amount",
  "ll.classificationTable": "Classification",
  "ll.row.receiptsPresentValue": "Present value of lease receipts",
  "ll.row.fairValue": "Fair value",
  "ll.row.term": "Term test",
  "ll.row.presentValue": "Present-value test",
  "ll.row.classification": "Classification",
  "ll.test.met": "Met",
  "ll.test.notMet": "Not met",
  "ll.class.finance": "Finance lease",
  "ll.class.operating": "Operating lease",
  "ll.investment": "Investment in the lease",
  "ll.row.grossInvestment": "Gross investment in the lease",
  "ll.row.netInvestment": "Net investment in the lease",
  "ll.row.unearnedFinanceIncome": "Unearned finance income",
  "ll.rental": "Rental income",
  "ll.row.rent": "Rental income per period",
  "ll.row.totalRentalIncome": "Total over the term",
  "ll.schedule": "Finance income by period",
  "ll.col.period": "Period",
  "ll.col.opening": "Opening",
  "ll.col.interest": "Finance income",
  "ll.col.receipt": "Receipt",
  "ll.col.closing": "Closing",
  "ll.total": "Total",
  "ll.lessee":
    "This page is the lessor's side; how the lessee measures its lease liability is on the “Lease liability (lessee)” page (/lease-liability).",
} as const;

export type LessorLeaseKey = keyof typeof lessorLeaseEn;
