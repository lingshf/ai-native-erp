// FAMA-92 (D1347): the loyalty-points page's English text, downloaded with its lazy chunk. The
// Chinese text is customer-loyalty-points-labels.ts; the entry adds only
// `shell.customerLoyaltyPoints`.
export const customerLoyaltyPointsEn = {
  "clp.title": "Loyalty points",
  "clp.description":
    "From the contract price, the goods' stand-alone price and the points granted with their price and expected redemption rate, allocate the transaction price between the goods and the loyalty points, then recognise the points revenue as points are redeemed and find the contract liability. Check every figure by hand.",
  "clp.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "clp.privacy":
    "Sent to AI: the contract price, the goods' stand-alone price, the points granted and redeemed, the point value, the expected redemption rate and the points revenue recognised before, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "clp.teachingTitle": "Teaching tip",
  "clp.teachingSummary":
    "Loyalty points are a separate performance obligation: the price is allocated by relative stand-alone prices, and the points' share is a contract liability until the points are redeemed.",
  "clp.inputs": "Inputs",
  "clp.group.contract": "Contract and allocation",
  "clp.group.redemption": "Redemption at period end",
  "clp.contractPrice": "Contract price",
  "clp.goodsStandalonePrice": "Goods stand-alone selling price",
  "clp.pointsGranted": "Points granted",
  "clp.pointValue": "Stand-alone price per point",
  "clp.expectedRedemptionRate": "Expected redemption rate (%)",
  "clp.pointsRedeemed": "Points redeemed to date",
  "clp.expectedTotalRedemption": "Expected total redemptions at period end",
  "clp.priorPointsRevenue": "Points revenue recognised before",
  "clp.sample": "Load teaching sample FA-45",
  "clp.explain": "Interpret the loyalty points",
  "clp.pending": "Interpreting.",
  "clp.outOfScope": "Outside this page; change the inputs first",
  "clp.fixField": "Fix “{field}” first.",
  "clp.missingField": "“{field}” is missing; fill in every input to see the result.",
  "clp.stale": "Inputs changed; interpret again",
  "clp.issue.required": "Enter a value.",
  "clp.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "clp.issue.whole": "Enter a whole number of at most 20 characters.",
  "clp.issue.range": "Must be between {min} and {max}.",
  "clp.rule.expected_exceeds_granted":
    "Expected total redemptions exceed the points granted; change the inputs",
  "clp.rule.redeemed_exceeds_expected":
    "Points redeemed exceed the expected total redemptions; change the inputs",
  "clp.rule.prior_exceeds_cumulative":
    "Points revenue recognised before exceeds the cumulative points revenue, and this page does not reverse revenue; change the inputs",
  "clp.results": "Results",
  "clp.allocation": "Price allocation",
  "clp.item": "Item",
  "clp.col.standalone": "Stand-alone price",
  "clp.col.ratio": "Ratio (%)",
  "clp.col.allocated": "Allocated price",
  "clp.row.goods": "Goods",
  "clp.row.points": "Loyalty points",
  "clp.row.total": "Total",
  "clp.revenue": "Points revenue and contract liability",
  "clp.amount": "Amount",
  "clp.row.cumulativeRevenue": "Cumulative points revenue",
  "clp.row.priorRevenue": "Less: points revenue recognised before",
  "clp.row.currentRevenue": "Points revenue this period",
  "clp.row.pointsAllocated": "Price allocated to points",
  "clp.row.lessCumulative": "Less: cumulative points revenue",
  "clp.row.contractLiability": "Contract liability at period end",
  "clp.rounding":
    "Each value is rounded from its exact value, so the two allocation rows may differ from the total by 0.01, and the contract liability from the two rows above it by 0.01.",
  "clp.scope": "How this page calculates:",
  "clp.scope.obligations":
    "The contract has only two performance obligations, the goods and the loyalty points; the goods are delivered at the sale.",
  "clp.scope.pointsPrice":
    "The points' stand-alone price = points granted × stand-alone price per point × expected redemption rate; this page makes no other estimate.",
  "clp.scope.cumulative":
    "Points revenue is cumulative, in proportion to points redeemed over expected total redemptions; a change in the expected total is adjusted once in this period (this period = cumulative − recognised before).",
  "clp.scope.prior":
    "You enter the points revenue recognised before; it may not exceed the cumulative points revenue at period end; this page does not reverse revenue.",
  "clp.scope.excluded":
    "This page does not handle point expiry, contract modifications or point transfers, and creates no journal.",
  "clp.scope.rounding":
    "Each value is rounded once from its exact value: the two allocation rows may differ from the total by 0.01, the two ratios from 100.00 by 0.01, and the contract liability from the shown “allocated to points − cumulative” by 0.01; the claims use exact values.",
} as const;

export type CustomerLoyaltyPointsKey = keyof typeof customerLoyaltyPointsEn;
