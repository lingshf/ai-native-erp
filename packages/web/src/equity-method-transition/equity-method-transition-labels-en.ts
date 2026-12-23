// FAMA-86 (D1331): the equity-method-transition page's English text, downloaded with its lazy
// chunk. The Chinese text is equity-method-transition-labels.ts; the entry adds only
// `shell.equityMethodTransition`.
export const equityMethodTransitionEn = {
  "emt.title": "From cost method to equity method",
  "emt.description":
    "After selling part of a subsidiary and keeping significant influence: the disposal gain, the remaining cost against its share of fair net assets, the adjusted carrying amount and this year's investment income. Check every figure by hand.",
  "emt.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "emt.privacy":
    "Sent to AI: the original cost and ownership, the fair net assets on acquisition, the share sold and its proceeds, the investee's profit, dividends and OCI change, the surplus reserve rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "emt.teachingTitle": "Teaching tip",
  "emt.teachingSummary":
    "In the separate statements the retained interest is accounted for as if the equity method had applied since acquisition: a cost below its share of fair value and earlier years' shares go to retained earnings, this year's share to investment income and the OCI share to OCI.",
  "emt.inputs": "Inputs",
  "emt.group.original": "Original investment",
  "emt.group.disposal": "This disposal",
  "emt.group.investee": "Investee changes since acquisition",
  "emt.group.retained": "Retained earnings",
  "emt.originalCost": "Original investment cost",
  "emt.originalPercent": "Original ownership (%)",
  "emt.acquisitionFairNetAssets": "Identifiable net assets at fair value on acquisition",
  "emt.disposedPercent": "Ownership sold (%)",
  "emt.disposalProceeds": "Disposal proceeds",
  "emt.priorProfit": "Prior years' profit (loss negative)",
  "emt.priorDividends": "Prior years' cash dividends declared",
  "emt.currentProfit": "This year's profit before the disposal (loss negative)",
  "emt.ociChange": "Cumulative OCI change (decrease negative)",
  "emt.reserveRate": "Surplus reserve rate (%)",
  "emt.sample": "Load teaching sample FA-42",
  "emt.explain": "Interpret the change from cost to equity method",
  "emt.pending": "Interpreting.",
  "emt.outOfScope": "Outside this page; change the inputs first",
  "emt.fixField": "Fix “{field}” first.",
  "emt.missingField": "“{field}” is missing; fill in every input to see the result.",
  "emt.stale": "Inputs changed; interpret again",
  "emt.issue.required": "Enter a value.",
  "emt.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "emt.issue.range": "Must be between {min} and {max}.",
  "emt.rule.remaining_still_control":
    "Above 50% retained the investor still has control and keeps the cost method, which is outside this page; change the inputs",
  "emt.rule.remaining_below_influence":
    "Below 20% retained (including a full disposal) the interest is a financial instrument, which is outside this page; change the inputs",
  "emt.rule.excess_loss":
    "The adjusted carrying amount would be negative; excess losses are outside this page; change the inputs",
  "emt.results": "Results",
  "emt.item": "Item",
  "emt.amount": "Amount",
  "emt.disposal": "Disposed portion",
  "emt.initialCost": "Initial cost compared",
  "emt.adjusted": "Adjusted carrying amount",
  "emt.earnings": "Retained earnings and investment income",
  "emt.row.disposalProceeds": "Disposal proceeds",
  "emt.row.lessCarryingAmountSold": "Less: carrying amount of the portion sold",
  "emt.row.disposalGain": "Gain on disposal (loss negative)",
  "emt.row.originalCost": "Original investment cost",
  "emt.row.remainingCost": "Remaining cost",
  "emt.row.retainedFairShare":
    "Share of acquisition-date fair net assets at the retained percentage",
  "emt.row.costLessShare": "Difference between cost and share (goodwill positive)",
  "emt.row.costAdjustment": "Cost adjustment (to retained earnings)",
  "emt.row.addCostAdjustment": "Add: cost adjustment",
  "emt.row.addPriorShare":
    "Add: share of prior years' profit less dividends (to retained earnings)",
  "emt.row.addCurrentShareToIncome":
    "Add: share of this year's profit before the disposal (to investment income)",
  "emt.row.addOciShare": "Add: share of OCI (to OCI)",
  "emt.row.adjustedCarryingAmount": "Adjusted carrying amount",
  "emt.row.retainedEarningsAdjustment": "Retained earnings adjustment",
  "emt.row.surplusReserve": "Of which: surplus reserve",
  "emt.row.undistributedProfit": "Of which: undistributed profit",
  "emt.row.addCurrentShare": "Add: share of this year's profit before the disposal",
  "emt.row.investmentIncome": "Investment income for the year",
  "emt.scope": "How this page calculates:",
  "emt.scope.when":
    "The parent held over 50% of the investee under the cost method, sold part of it this period and lost control while the rest keeps significant influence or joint control (this page judges by a retained 20%–50%, not by substance); in the separate statements the rest moves to the equity method.",
  "emt.scope.disposal":
    "Disposed portion: carrying amount sold = original cost × share sold ÷ original ownership, rounded to the cent; disposal gain = proceeds − carrying amount sold, in investment income.",
  "emt.scope.initialCost":
    "Initial cost compared: remaining cost = original cost − carrying amount sold, compared with the retained percentage × fair net assets on acquisition: above the share, the difference is goodwill and nothing is adjusted; below it, the difference is added to cost and to retained earnings (not to this period's non-operating income).",
  "emt.scope.retrospective":
    "Retrospective adjustment: the investee's changes from acquisition to disposal follow at the retained percentage: prior years' profit less prior years' dividends declared adjusts retained earnings; this year's profit up to the disposal goes to investment income; the cumulative OCI change goes to OCI.",
  "emt.scope.assumptions":
    "On acquisition the investee's identifiable assets and liabilities were at fair value equal to carrying amount, so profit is not adjusted; there are no intragroup transactions, impairments or other equity changes, and no dividend was declared this year before the disposal.",
  "emt.scope.retainedEarnings":
    "The retained earnings adjustment splits by the surplus reserve rate into surplus reserve and undistributed profit (a negative one splits the same way); each share is rounded to the cent, half away from zero.",
  "emt.scope.left":
    "Consolidated statements (remeasuring the retained interest at fair value), a retained interest below significant influence (a financial asset), moving from the equity to the cost method on a further purchase, income tax and excess losses are left out.",
} as const;

export type EquityMethodTransitionKey = keyof typeof equityMethodTransitionEn;
