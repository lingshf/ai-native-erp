// FAMA-55 (D1192): the asset group impairment page's English text, downloaded with its lazy chunk.
// The Chinese text is asset-group-impairment-labels.ts; the entry adds only
// `shell.assetGroupImpairment`.
export const assetGroupImpairmentEn = {
  "agi.title": "Asset group impairment",
  "agi.results": "Results",
  "agi.description":
    "One asset group with its allocated goodwill, tested for impairment at one balance sheet date: goodwill is written down first, then the other assets by carrying amount, each write-down capped at its carrying amount above its floor; check every figure by hand.",
  "agi.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "agi.privacy":
    "Sent to AI: your goodwill, the group's net fair value and value in use, each asset's carrying amount and net fair value, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "agi.teachingTitle": "Teaching tip",
  "agi.teachingSummary":
    "When an asset's share would take it below its floor, it bears only what it can, and the excess goes to the other assets by carrying amount, round after round. Once no asset has room left, the rest is not recognised: the group stays above recoverable amount.",
  "agi.inputs": "Inputs",
  "agi.assume.twoStep":
    "This page combines both steps for the same asset group, the same recoverable amount and the same floors; the result is the same.",
  "agi.assume.annual":
    "Goodwill is tested at least every year, with or without an indication (article 4); only an indication of impairment of the group without goodwill requires testing it first (article 25).",
  "agi.assume.floor":
    "An asset's floor is the higher of its fair value less costs of disposal (empty: cannot be determined) and 0; its own value in use is not entered here.",
  "agi.assume.valueInUse": "Enter value in use as a present value; this page does not discount.",
  "agi.goodwill": "Goodwill allocated to the group G",
  "agi.groupNetFairValue": "Group fair value less costs of disposal (optional)",
  "agi.valueInUse": "Group value in use",
  "agi.count": "Number of assets k",
  "agi.carrying": "Asset {n} carrying amount",
  "agi.netFairValue": "Asset {n} fair value less costs of disposal (optional)",
  "agi.sample": "Load teaching sample FA-28",
  "agi.explain": "Interpret the asset group impairment",
  "agi.pending": "Interpreting.",
  "agi.fixFields": "Fix the inputs first",
  "agi.incomplete": "Fill in every input to see the result.",
  "agi.stale": "Inputs changed; interpret again",
  "agi.issue.required": "Enter a carrying amount.",
  "agi.issue.whole": "Enter a whole number.",
  "agi.issue.amount": "Enter a number with at most 2 decimal places.",
  "agi.issue.range": "Must be between {min} and {max}.",
  "agi.recoverable": "Recoverable amount",
  "agi.basis.fairValue": "(fair value less costs of disposal)",
  "agi.basis.valueInUse": "(value in use)",
  "agi.basis.equal": "(both equal)",
  "agi.basis.valueInUseOnly": "(value in use only)",
  "agi.groupCarrying": "Group carrying amount",
  "agi.loss": "Shortfall before allocation",
  "agi.goodwillLoss": "Goodwill write-down",
  "agi.assetLossTotal": "Assets' write-down",
  "agi.unallocated": "Unallocated (not recognised)",
  "agi.recognised": "Impairment recognised",
  "agi.allocation": "Allocation to the assets",
  "agi.asset": "Asset",
  "agi.assetN": "Asset {n}",
  "agi.carryingCol": "Carrying amount",
  "agi.floor": "Floor",
  "agi.assetLoss": "Impairment loss",
  "agi.after": "Carrying amount after",
  "agi.limit": "At its limit",
  "agi.capped": "At limit",
  "agi.noRoom": "At limit: floor not below carrying amount, bears nothing",
} as const;

export type AssetGroupImpairmentKey = keyof typeof assetGroupImpairmentEn;
