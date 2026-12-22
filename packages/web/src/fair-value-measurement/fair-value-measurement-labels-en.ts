// FAMA-82 (D1321): the fair-value-measurement page's English text, downloaded with its lazy
// chunk. The Chinese text is fair-value-measurement-labels.ts; the entry adds only
// `shell.fairValueMeasurement`.
export const fairValueMeasurementEn = {
  "fvm.title": "Fair value measurement",
  "fvm.description":
    "Measure an asset's fair value in its principal market or, without one, its most advantageous market: compare each market's net after transaction and transport costs, then take the used market's price less transport costs. Check every figure by hand.",
  "fvm.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "fvm.privacy":
    "Sent to AI: the principal market chosen, each market's price, transaction costs and transport costs, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "fvm.teachingTitle": "Teaching tip",
  "fvm.teachingSummary":
    "Use the principal market's price if there is one; otherwise pick the most advantageous market by its net after transaction and transport costs. Fair value deducts transport costs only, never transaction costs.",
  "fvm.inputs": "Inputs",
  "fvm.principalMarket": "Principal market",
  "fvm.principalMarket.none": "No principal market",
  "fvm.market.A": "Market A",
  "fvm.market.B": "Market B",
  "fvm.priceA": "Price in market A",
  "fvm.transactionCostA": "Transaction costs in market A",
  "fvm.transportCostA": "Transport costs to market A",
  "fvm.priceB": "Price in market B",
  "fvm.transactionCostB": "Transaction costs in market B",
  "fvm.transportCostB": "Transport costs to market B",
  "fvm.sample": "Load teaching sample FA-40",
  "fvm.explain": "Interpret the fair value measurement",
  "fvm.pending": "Interpreting.",
  "fvm.outOfScope": "Outside this page; change the inputs first",
  "fvm.fixField": "Fix “{field}” first.",
  "fvm.missingField": "“{field}” is missing; fill in every input to see the result.",
  "fvm.stale": "Inputs changed; interpret again",
  "fvm.issue.required": "Enter a value.",
  "fvm.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "fvm.issue.range": "Must be between {min} and {max}.",
  "fvm.rule.net_not_positive":
    "Each market's price must exceed its transaction and transport costs; change the inputs",
  "fvm.rule.markets_tied":
    "With no principal market, both markets net the same, so no market is most advantageous; change the inputs",
  "fvm.results": "Results",
  "fvm.item": "Item",
  "fvm.value": "Value",
  "fvm.comparison": "The two markets",
  "fvm.row.price": "Price",
  "fvm.row.transactionCost": "Transaction costs",
  "fvm.row.transportCost": "Transport costs",
  "fvm.row.net": "Net (price − transaction − transport costs)",
  "fvm.row.priceLessTransport": "Price less transport costs",
  "fvm.measurement": "Measurement",
  "fvm.row.market": "Market used",
  "fvm.row.basis": "Basis",
  "fvm.row.fairValue": "Fair value",
  "fvm.basis.principal": "Principal market",
  "fvm.basis.mostAdvantageous": "Most advantageous market",
  "fvm.scope": "How this page measures:",
  "fvm.scope.twoMarkets":
    "This page measures one asset's fair value at the measurement date, comparing only two markets it can enter, A and B; enter every amount per unit of the asset.",
  "fvm.scope.principalChosen":
    "You choose whether there is a principal market (the market with the greatest volume and level of activity); this page does not judge it from volumes.",
  "fvm.scope.costs":
    "Transaction costs are the incremental costs directly incurred to sell the asset in that market; transport costs are the costs of getting the asset to that market.",
  "fvm.scope.fairValue":
    "Fair value = the price in the market used − transport costs; transaction costs do not adjust fair value and only compare the markets when there is no principal market.",
  "fvm.scope.left":
    "The fair value hierarchy, valuation techniques, the highest and best use of non-financial assets and other market participant adjustments are left out.",
  "fvm.scope.bothMarkets":
    "Fill in both markets in full so you can switch the principal market to compare.",
} as const;

export type FairValueMeasurementKey = keyof typeof fairValueMeasurementEn;
