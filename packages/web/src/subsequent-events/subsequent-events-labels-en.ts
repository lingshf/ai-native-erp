// FAMA-66 (D1261): the subsequent-events page's English text, downloaded with its lazy chunk. The
// Chinese text is subsequent-events-labels.ts; the entry adds only `shell.subsequentEvents`.
export const subsequentEventsEn = {
  "sev.title": "Adjusting events after the reporting period",
  "sev.results": "Results",
  "sev.description":
    "A lawsuit pending at the reporting date is settled by a judgment before the statements are authorised for issue (CAS 29): is it an adjusting event, and how much does it change the reporting year's statements? Check every figure by hand.",
  "sev.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "sev.privacy":
    "Sent to AI: whether the condition existed at the reporting date, the provision recognised, the settlement, the income tax rate and the statutory surplus reserve rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "sev.teachingTitle": "Teaching tip",
  "sev.teachingSummary":
    "If the condition already existed at the reporting date, the judgment is an adjusting event: the difference between the settlement and the provision goes through the prior-year profit and loss adjustment, then income tax, the surplus reserve and retained earnings are adjusted in turn. Otherwise it is a non-adjusting event, only disclosed in the notes.",
  "sev.inputs": "Inputs",
  "sev.assume.lawsuit":
    "A lawsuit pending at the reporting date, with a provision recognised at the best estimate; the court sets the settlement before the statements are authorised for issue.",
  "sev.assume.tax":
    "The judgment comes before the annual income tax filing, so the settlement is deductible in the reporting year; only the net effect on income tax expense is shown.",
  "sev.assume.scope":
    "This page answers only whether to adjust and by how much; it does not measure or word a disclosure.",
  "sev.group.reportingDate": "At the reporting date",
  "sev.group.subsequent": "After the reporting period",
  "sev.conditionExisted": "Condition existed at the reporting date",
  "sev.condition.choose": "Choose",
  "sev.condition.yes": "Yes",
  "sev.condition.no": "No",
  "sev.recognisedProvision": "Provision recognised at the reporting date",
  "sev.settlement": "Settlement set by the judgment",
  "sev.taxRate": "Income tax rate (%)",
  "sev.reserveRate": "Statutory surplus reserve rate (%)",
  "sev.sample": "Load teaching sample FA-34",
  "sev.explain": "Interpret the event after the reporting period",
  "sev.pending": "Interpreting.",
  "sev.fixFields": "Fix the inputs first",
  "sev.incomplete": "Fill in every input to see the result.",
  "sev.stale": "Inputs changed; interpret again",
  "sev.issue.required": "Enter a value.",
  "sev.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "sev.issue.condition": "Choose yes or no.",
  "sev.issue.range": "Must be between {min} and {max}.",
  "sev.effect": "Effect on the reporting year of the adjusting event",
  "sev.item": "Item",
  "sev.amount": "Amount",
  "sev.signNote": "A negative amount means the opposite direction.",
  "sev.row.lossAdjustment": "Increase in non-operating expenses",
  "sev.row.taxExpenseReduction": "Decrease in income tax expense",
  "sev.row.netProfitReduction": "Decrease in net profit",
  "sev.row.surplusReserveReduction": "Decrease in surplus reserve",
  "sev.row.retainedEarningsReduction": "Decrease in retained earnings",
} as const;

export type SubsequentEventsKey = keyof typeof subsequentEventsEn;
