// FAMA-69 (D1271): the accounting-policy-change page's English text, downloaded with its lazy
// chunk. The Chinese text is accounting-policy-change-labels.ts; the entry adds only
// `shell.accountingPolicyChange`.
export const accountingPolicyChangeEn = {
  "apc.title": "Accounting policy change",
  "apc.results": "Results",
  "apc.description":
    "An accounting policy changes from the start of this year (CAS 28): is it applied retrospectively or prospectively, and how does it change opening retained earnings and this year's profit? Check every figure by hand.",
  "apc.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "apc.privacy":
    "Sent to AI: whether the cumulative effect is practicably determinable, the three profit before tax differences, the income tax rate and the statutory surplus reserve rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "apc.teachingTitle": "Teaching tip",
  "apc.teachingSummary":
    "If the cumulative effect is practicably determinable the change is applied retrospectively, as if the new policy had always been used: the cumulative effect adjusts this year's opening retained earnings and the comparatives. Otherwise it is applied prospectively, to this year and later only: no cumulative effect is computed and opening retained earnings are not adjusted.",
  "apc.inputs": "Inputs",
  "apc.assume.change":
    "An accounting policy changes from 1 January this year, for example an investment property moving from the cost model to the fair value model (see Investment property for the year-by-year difference). Each difference is profit before tax under the new policy minus the old; positive means more profit.",
  "apc.assume.method":
    "The cumulative effect is the after-tax total of the earlier years' and last year's differences; this year's difference goes through this year's profit or loss.",
  "apc.assume.tax":
    "All differences are assumed to go through profit or loss at one tax rate; only the net tax effect is shown, not its split between tax payable and deferred tax.",
  "apc.assume.scope":
    "When applied prospectively rows 1–5 are not computed and opening retained earnings are not adjusted, so the surplus reserve and undistributed profit rows are 0.00.",
  "apc.group.change": "Policy change",
  "apc.group.rates": "Rates",
  "apc.practicable": "Cumulative effect practicably determinable",
  "apc.practicable.choose": "Choose",
  "apc.practicable.yes": "Yes",
  "apc.practicable.no": "No",
  "apc.earlierDifference": "Profit before tax difference, earlier years (new − old)",
  "apc.priorDifference": "Profit before tax difference, prior year (new − old)",
  "apc.currentDifference": "Profit before tax difference, this year (new − old)",
  "apc.taxRate": "Income tax rate (%)",
  "apc.reserveRate": "Statutory surplus reserve rate (%)",
  "apc.sample": "Load teaching sample FA-36",
  "apc.explain": "Interpret the accounting policy change",
  "apc.pending": "Interpreting.",
  "apc.fixField": "Fix “{field}” first.",
  "apc.missingField": "“{field}” is missing; fill in every input to see the result.",
  "apc.stale": "Inputs changed; interpret again",
  "apc.issue.required": "Enter a value.",
  "apc.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "apc.issue.practicable": "Choose yes or no.",
  "apc.issue.range": "Must be between {min} and {max}.",
  "apc.effect": "Effect of the accounting policy change",
  "apc.item": "Item",
  "apc.amount": "Amount",
  "apc.signNote": "A positive amount is an increase, a negative one a decrease.",
  "apc.notComputed": "Not computed",
  "apc.row.earlierTaxEffect": "Tax effect, earlier years",
  "apc.row.priorOpeningAdjustment": "Prior-year opening retained earnings",
  "apc.row.priorTaxEffect": "Prior-year tax expense",
  "apc.row.priorNetProfitAdjustment": "Prior-year net profit",
  "apc.row.cumulativeEffect": "Cumulative effect (opening retained earnings)",
  "apc.row.surplusReserveAdjustment": "Opening surplus reserve",
  "apc.row.retainedEarningsAdjustment": "Opening undistributed profit",
  "apc.row.currentTaxEffect": "This year's tax expense",
  "apc.row.currentNetProfitEffect": "This year's net profit",
} as const;

export type AccountingPolicyChangeKey = keyof typeof accountingPolicyChangeEn;
