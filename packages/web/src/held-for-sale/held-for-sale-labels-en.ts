// FAMA-64 (D1256): the held-for-sale page's English text, downloaded with its lazy chunk. The
// Chinese text is held-for-sale-labels.ts; the entry adds only `shell.heldForSale`.
export const heldForSaleEn = {
  "hfs.title": "Assets held for sale",
  "hfs.results": "Results",
  "hfs.description":
    "One non-current asset classified as held for sale (CAS 42): measured at the lower of its carrying amount and fair value less costs to sell, then remeasured at the first reporting date; check every figure by hand.",
  "hfs.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "hfs.privacy":
    "Sent to AI: the asset's cost, accumulated depreciation and earlier impairment, the fair values and costs to sell at classification and at the reporting date, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "hfs.teachingTitle": "Teaching tip",
  "hfs.teachingSummary":
    "At classification the asset is written down to fair value less costs to sell if that is lower, and it is no longer depreciated. At the reporting date a further fall is written down; a rise is reversed only within the impairment recognised since classification, never above the carrying amount at classification.",
  "hfs.inputs": "Inputs",
  "hfs.assume.scope":
    "This page covers one asset's classification as held for sale and the first reporting date after it; not disposal groups, discontinued operations, the sale or ceasing to classify as held for sale.",
  "hfs.assume.depreciation":
    "The carrying amount before classification is given; this page does not calculate depreciation.",
  "hfs.assume.prior": "Impairment recognised before classification is never reversed here.",
  "hfs.group.before": "Before classification",
  "hfs.group.classification": "At classification",
  "hfs.group.closing": "At the reporting date",
  "hfs.cost": "Cost",
  "hfs.accumulatedDepreciation": "Accumulated depreciation",
  "hfs.priorImpairment": "Impairment before classification",
  "hfs.classificationFairValue": "Fair value at classification",
  "hfs.classificationCostsToSell": "Costs to sell at classification",
  "hfs.closingFairValue": "Fair value at the reporting date",
  "hfs.closingCostsToSell": "Costs to sell at the reporting date",
  "hfs.sample": "Load teaching sample FA-33",
  "hfs.explain": "Interpret the asset held for sale",
  "hfs.pending": "Interpreting.",
  "hfs.fixFields": "Fix the inputs first",
  "hfs.incomplete": "Fill in every input to see the result.",
  "hfs.outOfScope": "Outside this page; change the inputs first",
  "hfs.stale": "Inputs changed; interpret again",
  "hfs.issue.required": "Enter a value.",
  "hfs.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "hfs.issue.range": "Must be between {min} and {max}.",
  "hfs.rule.book_value_negative": "Depreciation and earlier impairment exceed the cost",
  "hfs.rule.classification_net_negative": "Costs to sell exceed the fair value at classification",
  "hfs.rule.closing_net_negative": "Costs to sell exceed the fair value at the reporting date",
  "hfs.measurement": "Measurement of the asset held for sale",
  "hfs.item": "Item",
  "hfs.amount": "Amount",
  "hfs.row.bookValue": "Carrying amount before classification",
  "hfs.row.classificationNet": "Fair value less costs to sell at classification",
  "hfs.row.classificationImpairment": "Write-down at classification",
  "hfs.row.carryingAmountAfterClassification": "Carrying amount after classification",
  "hfs.row.closingNet": "Fair value less costs to sell at the reporting date",
  "hfs.row.closingImpairment": "Write-down at the reporting date",
  "hfs.row.reversal": "Reversal",
  "hfs.row.unrecognisedIncrease": "Increase not recognised",
  "hfs.row.closingCarryingAmount": "Carrying amount at the reporting date",
  "hfs.row.impairmentAllowance": "Impairment allowance at the reporting date",
} as const;

export type HeldForSaleKey = keyof typeof heldForSaleEn;
