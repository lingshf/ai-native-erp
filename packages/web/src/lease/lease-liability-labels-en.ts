// FAMA-32 (D1047): the lease-liability page's English text, downloaded with its lazy chunk. The
// Chinese text is lease-liability-labels.ts; the entry adds only `shell.leaseLiability`.
export const leaseLiabilityEn = {
  "leaseLiability.title": "Lease liability (lessee)",
  "leaseLiability.description":
    "A lessee recognises a lease liability at the present value of the lease payments not yet paid, and a right-of-use asset at that liability plus payments already made and initial direct costs; each period's interest is the opening liability times the rate, and each payment settles the interest before reducing the principal.",
  "leaseLiability.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "leaseLiability.teachingTitle": "Teaching note",
  "leaseLiability.teaching":
    "The lease liability is the future payments discounted back to today at the rate. A payment due at the start of the lease is settled on day one, so it is not part of the liability but goes straight into the right-of-use asset.",
  "leaseLiability.inputs": "Inputs",
  "leaseLiability.assumptionsTitle": "Assumptions:",
  "leaseLiability.assumption.fixed":
    "A fixed payment each period; no variable payments, extension or purchase options, residual value guarantees, lease incentives or restoration costs.",
  "leaseLiability.assumption.rate":
    "You give the number of periods and the rate per period; the rate is per period, with no conversion between years and months.",
  "leaseLiability.assumption.timing":
    "You choose whether payments fall at the end or the start of each period; there is no default.",
  "leaseLiability.assumption.scope":
    "This page does not decide whether a lease is short-term or low-value, does not depreciate the right-of-use asset and posts nothing.",
  "leaseLiability.field.payment": "Payment per period",
  "leaseLiability.field.periods": "Number of periods",
  "leaseLiability.field.ratePercent": "Rate per period (%)",
  "leaseLiability.field.timing": "Payment timing",
  "leaseLiability.field.initialDirectCosts": "Initial direct costs",
  "leaseLiability.timing.end": "End of each period",
  "leaseLiability.timing.start": "Start of each period",
  "leaseLiability.unpaidPeriods": "Payments not yet paid:",
  "leaseLiability.unpaidUnknown": "shown once the periods and the timing are set",
  "leaseLiability.sample": "Fill in teaching sample FA-14",
  "leaseLiability.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "leaseLiability.issue.invalid_integer": "Enter a whole number.",
  "leaseLiability.issue.invalid_timing":
    "Choose payments at the end or at the start of each period.",
  "leaseLiability.issue.too_small": "Must be at least {min}.",
  "leaseLiability.issue.too_large": "Must be at most {max}.",
  "leaseLiability.incomplete": "Fill in every input and choose the timing to see the results.",
  "leaseLiability.explain": "Explain this lease",
  "leaseLiability.explainBlocked": "AI explains complete results only.",
  "leaseLiability.results": "Results",
  "leaseLiability.initial": "Initial measurement",
  "leaseLiability.measure.leaseLiability": "Lease liability (present value of unpaid payments)",
  "leaseLiability.measure.paidAtCommencement": "Add: payments made at commencement",
  "leaseLiability.measure.initialDirectCosts": "Add: initial direct costs",
  "leaseLiability.measure.rightOfUseAsset": "Right-of-use asset",
  "leaseLiability.scheduleTable": "Lease liability schedule",
  "leaseLiability.column.period": "Period",
  "leaseLiability.column.periodStart": "Unpaid payment (row 1 is contract period 2)",
  "leaseLiability.column.opening": "Opening",
  "leaseLiability.column.interest": "Interest",
  "leaseLiability.column.payment": "Payment",
  "leaseLiability.column.closing": "Closing",
  "leaseLiability.scheduleNote":
    "Each balance is the present value of the remaining payments rounded to the cent; interest = closing − opening + payment. The last period is never forced to fit.",
  "leaseLiability.noUnpaid":
    "No payments are left unpaid: the only payment was made at commencement, so the lease liability is zero and there is no schedule.",
  "leaseLiability.totalInterest": "Total interest (total payments − lease liability)",
  "leaseLiability.journal": "Journal preview",
  "leaseLiability.journalTable": "Lease journal (not posted)",
  "leaseLiability.column.step": "Step",
  "leaseLiability.column.account": "Account",
  "leaseLiability.column.debit": "Debit",
  "leaseLiability.column.credit": "Credit",
  "leaseLiability.step.initialRecognition": "Initial recognition",
  "leaseLiability.step.firstInterest": "Period 1 interest",
  "leaseLiability.step.firstPayment": "Period 1 payment",
  "leaseLiability.account.rightOfUseAsset": "Right-of-use asset",
  "leaseLiability.account.leaseLiability": "Lease liability",
  "leaseLiability.account.bank": "Bank",
  "leaseLiability.account.financeCost": "Finance cost",
  "leaseLiability.previewOnly": "Preview only, not posted; zero lines and entries are left out.",
  "leaseLiability.principlesTitle": "Accounting principles",
  "leaseLiability.principlesOnBalance":
    "Leases go on the balance sheet: the lessee gains the right to use an asset for the lease term and owes the payments, so it recognises a right-of-use asset and a lease liability.",
  "leaseLiability.principlesInterest":
    "The liability starts at present value and is then amortised with the effective interest method: before rounding, each period's interest is the opening balance times the rate, and the payment settles the interest before reducing the principal.",
  "leaseLiability.principlesTiming":
    "With payments at the start, the first payment is settled at commencement; it goes into the right-of-use asset rather than the liability, so the liability and the interest are both smaller.",
  "leaseLiability.principlesAnchor":
    "Every balance is the rounded present value of the payments still to come and the interest shown follows from the change, within a cent of the opening balance times the rate rounded, so interest broadly falls but a period may run a cent above the one before; rounding never accumulates: the last period needs no balancing figure and interest is never negative.",
  "leaseLiability.principlesScope":
    "Short-term and low-value exemptions, depreciation of the right-of-use asset and posting are not on this page.",
} as const;

export type LeaseLiabilityKey = keyof typeof leaseLiabilityEn;
