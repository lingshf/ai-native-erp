// FAMA-96 (D1361): the contract costs page's English text, downloaded with its lazy chunk. The
// Chinese text is contract-costs-labels.ts; the entry adds only `shell.contractCosts`.
export const contractCostsEn = {
  "ccs.title": "Costs of obtaining and fulfilling a contract",
  "ccs.description":
    "Split the costs of obtaining and fulfilling a contract into the part recognised as an asset and the part expensed, amortise both assets on a straight line by month, and test them together once for impairment at the test date. Check every figure by hand.",
  "ccs.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ccs.privacy":
    "Sent to AI: the costs to obtain and fulfil, amortisation months, months amortised, consideration left and costs to come, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ccs.teachingTitle": "Teaching tip",
  "ccs.teachingSummary":
    "Incremental costs of obtaining a contract and qualifying costs to fulfil it are assets, amortised as the related revenue is recognised and impaired when they exceed what the contract can still recover.",
  "ccs.inputs": "Inputs",
  "ccs.group.obtain": "Obtaining the contract",
  "ccs.group.fulfil": "Fulfilling the contract",
  "ccs.group.test": "Amortisation and impairment test",
  "ccs.incrementalCost": "Incremental cost of obtaining",
  "ccs.otherAcquisitionCost": "Other costs of obtaining",
  "ccs.qualifyingFulfilmentCost": "Qualifying costs to fulfil",
  "ccs.otherFulfilmentCost": "Other costs to fulfil",
  "ccs.amortisationMonths": "Amortisation period (months)",
  "ccs.elapsedMonths": "Months amortised",
  "ccs.remainingConsideration": "Consideration left",
  "ccs.costsToCome": "Costs to come",
  "ccs.sample": "Load teaching sample FA-47",
  "ccs.explain": "Interpret the contract costs",
  "ccs.pending": "Interpreting.",
  "ccs.outOfScope": "Outside this page; change the inputs first",
  "ccs.fixField": "Fix “{field}” first.",
  "ccs.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ccs.stale": "Inputs changed; interpret again",
  "ccs.issue.required": "Enter a value.",
  "ccs.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ccs.issue.whole": "Enter a whole number of at most 20 characters.",
  "ccs.issue.range": "Must be between {min} and {max}.",
  "ccs.rule.elapsed_exceeds_period":
    "Months amortised exceed the amortisation period; change the inputs",
  "ccs.results": "Results",
  "ccs.item": "Item",
  "ccs.costs": "Capitalisation and amortisation",
  "ccs.col.obtain": "Costs to obtain",
  "ccs.col.fulfil": "Costs to fulfil",
  "ccs.row.incurred": "Costs incurred",
  "ccs.row.expensed": "Less: expensed",
  "ccs.row.asset": "Recognised as an asset",
  "ccs.row.monthly": "Amortised per month",
  "ccs.row.amortised": "Amortised to date",
  "ccs.row.carrying": "Carrying amount before impairment",
  "ccs.test": "Impairment test",
  "ccs.col.amount": "Amount",
  "ccs.row.carryingTotal": "Total carrying amount",
  "ccs.row.considerationLeft": "Consideration left",
  "ccs.row.costsToCome": "Less: costs to come",
  "ccs.row.difference": "Difference",
  "ccs.row.impairmentLoss": "Impairment loss",
  "ccs.row.carryingAfter": "Carrying amount after impairment",
  "ccs.rounding":
    "Each value is rounded from its exact value, so a column may differ from its subtotal or total by 0.01.",
  "ccs.scope": "How this page calculates:",
  "ccs.scope.incremental":
    "Incremental costs of obtaining are those not incurred without the contract (such as a sales commission); costs incurred either way (due diligence, travel, bidding) go in “Other costs of obtaining” and are expensed.",
  "ccs.scope.qualifying":
    "Costs to fulfil are an asset only if they relate directly to the contract, add resources used to perform it in future and are expected to be recovered; others (such as staff training) go in “Other costs to fulfil”; costs within the inventory, fixed asset or intangible asset standards are outside this page.",
  "ccs.scope.expedient":
    "With an amortisation period of 12 months or less, the incremental costs of obtaining are expensed when incurred.",
  "ccs.scope.straightLine":
    "Both assets are amortised on a straight line by month over the same period.",
  "ccs.scope.impairment":
    "Both assets are tested once, together, for impairment; the loss is neither allocated between them nor reversed; provisions for onerous contracts are outside this page.",
  "ccs.scope.netOfTax": "Amounts exclude VAT; this page creates no journal.",
  "ccs.scope.rounding":
    "Each value is rounded once from its exact value: a column may differ from its subtotal or total by 0.01; the claims use exact values.",
} as const;

export type ContractCostsKey = keyof typeof contractCostsEn;
