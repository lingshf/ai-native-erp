// FAMA-79 (D1315): the business-combination page's English text, downloaded with its lazy chunk.
// The Chinese text is business-combination-labels.ts; the entry adds only
// `shell.businessCombination`.
export const businessCombinationEn = {
  "bcm.title": "Business combination",
  "bcm.results": "Results",
  "bcm.description":
    "Measure a controlling interest bought for cash on the combination date, under common control or not: the cost and goodwill, or the initial cost and where the difference goes, and the entry. Check every figure by hand.",
  "bcm.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created; the entry is shown only.",
  "bcm.privacy":
    "Sent to AI: the combination type, the consideration paid, the share acquired, the acquiree's book net assets, the identifiable net assets at fair value and the acquirer's share premium, and this page's results. No combination-date entry, company name, ledger balances, journals, register data or sample id.",
  "bcm.teachingTitle": "Teaching tip",
  "bcm.teachingSummary":
    "Under common control the acquirer carries the investment at its share of book net assets and the difference from the price goes to equity; otherwise it is carried at cost, and the excess over the share of net assets at fair value is goodwill.",
  "bcm.inputs": "Inputs",
  "bcm.assume.scope":
    "This page measures a controlling interest on the combination date: the acquirer pays the consideration once in cash for more than 50% of the acquiree's shares.",
  "bcm.controlType": "Combination type",
  "bcm.controlType.nonCommon": "Not under common control",
  "bcm.controlType.common": "Under common control",
  "bcm.consideration": "Consideration paid in cash",
  "bcm.sharePercent": "Share acquired (%)",
  "bcm.bookNetAssets": "Acquiree's book net assets",
  "bcm.fairNetAssets": "Identifiable net assets at fair value",
  "bcm.sharePremium": "Acquirer's share premium",
  "bcm.sample": "Load teaching sample FA-39",
  "bcm.explain": "Interpret the business combination",
  "bcm.pending": "Interpreting.",
  "bcm.fixField": "Fix “{field}” first.",
  "bcm.missingField": "“{field}” is missing; fill in every input to see the result.",
  "bcm.stale": "Inputs changed; interpret again",
  "bcm.issue.required": "Enter a value.",
  "bcm.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "bcm.issue.range": "Must be between {min} and {max}.",
  "bcm.item": "Item",
  "bcm.value": "Value",
  "bcm.costTable": "Cost and goodwill",
  "bcm.row.cost": "Combination cost",
  "bcm.row.fairShare": "Share of identifiable net assets at fair value",
  "bcm.row.goodwill": "Goodwill",
  "bcm.row.bargainGain": "Non-operating income",
  "bcm.row.nonControllingInterest": "Non-controlling interest",
  "bcm.initialTable": "Initial cost and difference",
  "bcm.row.bookShare": "Initial investment cost",
  "bcm.row.paid": "Consideration paid",
  "bcm.row.difference": "Difference",
  "bcm.row.premiumReduced": "Reduces share premium",
  "bcm.row.retainedReduced": "Reduces retained earnings",
  "bcm.row.premiumAdded": "Added to share premium",
  "bcm.entryTable": "Entry on the combination date (display only, not posted)",
  "bcm.col.side": "Dr / Cr",
  "bcm.col.account": "Account",
  "bcm.col.amount": "Amount",
  "bcm.side.debit": "Dr",
  "bcm.side.credit": "Cr",
  "bcm.account.investment": "Long-term equity investment",
  "bcm.account.cash": "Cash at bank",
  "bcm.account.sharePremium": "Share premium",
  "bcm.account.retainedEarnings": "Surplus reserve and retained earnings",
  "bcm.note.cash":
    "The consideration is cash at bank only: no shares or bonds issued, directly attributable costs or contingent consideration.",
  "bcm.note.once":
    "Control is obtained in one transaction; combinations achieved in stages are not covered.",
  "bcm.note.book":
    "Under common control, “book net assets” are the acquiree's carrying amounts in the ultimate controlling party's consolidated statements, entered here directly.",
  "bcm.note.consolidated":
    "Not under common control, goodwill and the non-operating income appear only in the consolidated statements; the separate statements carry the investment at the combination cost.",
  "bcm.note.nci":
    "The non-controlling interest is measured at its share of the identifiable net assets at fair value.",
  "bcm.note.allFields":
    "Both types need all five numbers so you can switch and compare: common control does not use the fair value, and the other type does not use the share premium.",
  "bcm.note.tax": "Income tax is not considered.",
} as const;

export type BusinessCombinationKey = keyof typeof businessCombinationEn;
