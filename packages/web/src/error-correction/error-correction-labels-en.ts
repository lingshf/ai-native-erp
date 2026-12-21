// FAMA-67 (D1263): the error-correction page's English text, downloaded with its lazy chunk. The
// Chinese text is error-correction-labels.ts; the entry adds only `shell.errorCorrection`.
export const errorCorrectionEn = {
  "erc.title": "Prior-period error correction",
  "erc.results": "Results",
  "erc.description":
    "An error in last year's expense is found this year (CAS 28): is it restated retrospectively or corrected in the current period, and how does it change income tax, net profit and opening retained earnings? Check every figure by hand.",
  "erc.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "erc.privacy":
    "Sent to AI: whether the error is material, the expense recorded, the expense that should have been recorded, the income tax rate and the statutory surplus reserve rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "erc.teachingTitle": "Teaching tip",
  "erc.teachingSummary":
    "A material prior-period error is restated retrospectively: the expense difference goes through the prior-year profit and loss adjustment, then income tax expense, the opening surplus reserve and the opening undistributed profit are adjusted in turn, and the comparative figures are restated. An immaterial one is corrected in current-period profit or loss, and opening retained earnings are not adjusted.",
  "erc.inputs": "Inputs",
  "erc.assume.error":
    "An error in an expense of last year, whose statements are already issued, is found this year, for example depreciation never charged: B was recorded, C should have been.",
  "erc.assume.tax":
    "The expense is assumed deductible for income tax; only the net effect on income tax expense is shown.",
  "erc.assume.scope":
    "In a current-period correction opening retained earnings are not adjusted and the surplus reserve is set aside at year end from this year's net profit (FA-17), which this page does not calculate, so the surplus reserve and undistributed profit rows are 0.00.",
  "erc.group.error": "Error",
  "erc.group.rates": "Rates",
  "erc.material": "Material error",
  "erc.material.choose": "Choose",
  "erc.material.yes": "Yes",
  "erc.material.no": "No",
  "erc.recordedExpense": "Expense recorded",
  "erc.correctExpense": "Expense that should have been recorded",
  "erc.taxRate": "Income tax rate (%)",
  "erc.reserveRate": "Statutory surplus reserve rate (%)",
  "erc.sample": "Load teaching sample FA-35",
  "erc.explain": "Interpret the prior-period error correction",
  "erc.pending": "Interpreting.",
  "erc.fixFields": "Fix the inputs first",
  "erc.incomplete": "Fill in every input to see the result.",
  "erc.stale": "Inputs changed; interpret again",
  "erc.issue.required": "Enter a value.",
  "erc.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "erc.issue.material": "Choose yes or no.",
  "erc.issue.range": "Must be between {min} and {max}.",
  "erc.effect": "Effect of the prior-period error correction",
  "erc.item": "Item",
  "erc.amount": "Amount",
  "erc.signNote": "A negative amount means the opposite direction.",
  "erc.row.expenseAdjustment": "Expense increase",
  "erc.row.taxExpenseReduction": "Income tax expense decrease",
  "erc.row.netProfitReduction": "Net profit decrease",
  "erc.row.surplusReserveReduction": "Opening surplus reserve decrease",
  "erc.row.retainedEarningsReduction": "Opening undistributed profit decrease",
} as const;

export type ErrorCorrectionKey = keyof typeof errorCorrectionEn;
