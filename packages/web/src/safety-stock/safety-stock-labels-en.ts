// FAMA-93 (D1348): the safety stock page's English text, downloaded with its lazy chunk. The
// Chinese text is safety-stock-labels.ts; the entry adds only `shell.safetyStock`.
export const safetyStockEn = {
  "ss.title": "Safety stock",
  "ss.description":
    "From the orders per year, the stockout and carrying costs per unit and the lead-time demand distribution, compare the annual stockout and carrying costs at each safety stock and find the safety stock and reorder point with the lowest total.",
  "ss.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "ss.privacy":
    "Sent to AI: orders per year, the stockout and carrying costs per unit and the lead-time demand distribution, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "ss.teachingTitle": "Teaching tip",
  "ss.inputs": "Inputs",
  "ss.assume.units":
    "Enter orders, costs and probabilities with at most 2 decimal places and demand levels as whole units; no sign.",
  "ss.costs": "Orders and costs",
  "ss.levels": "Lead-time demand distribution",
  "ss.ordersPerYear": "Orders per year",
  "ss.stockoutCostPerUnit": "Stockout cost per unit",
  "ss.carryingCostPerUnit": "Annual carrying cost per unit",
  "ss.demand1": "Demand 1",
  "ss.probability1": "Probability 1 (%)",
  "ss.demand2": "Demand 2",
  "ss.probability2": "Probability 2 (%)",
  "ss.demand3": "Demand 3",
  "ss.probability3": "Probability 3 (%)",
  "ss.demand4": "Demand 4",
  "ss.probability4": "Probability 4 (%)",
  "ss.demand5": "Demand 5",
  "ss.probability5": "Probability 5 (%)",
  "ss.sample": "Load teaching sample MA-43",
  "ss.explain": "Interpret the safety stock",
  "ss.pending": "Interpreting.",
  "ss.outOfScope": "Outside this page; change the inputs first",
  "ss.fixField": "Fix “{field}” first.",
  "ss.missingField": "“{field}” is missing; fill in every input to see the result.",
  "ss.stale": "Inputs changed; interpret again",
  "ss.issue.required": "Enter a value.",
  "ss.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "ss.issue.whole": "Enter a whole number of at most 20 characters.",
  "ss.issue.range": "Must be between {min} and {max}.",
  "ss.rule.probability_sum":
    "The five probabilities do not add up to 100%, outside this page; change the inputs",
  "ss.rule.levels_not_increasing":
    "Demand levels must rise strictly from top to bottom (rows at 0% too), outside this page; change the inputs",
  "ss.results": "Results",
  "ss.optionsTable": "Safety stock options",
  "ss.lowestTable": "Lowest-cost option",
  "ss.col.safetyStock": "Safety stock",
  "ss.col.stockoutCost": "Stockout",
  "ss.col.carryingCost": "Carrying",
  "ss.col.totalCost": "Total",
  "ss.lowest": "{value} (lowest)",
  "ss.item": "Item",
  "ss.value": "Value",
  "ss.row.meanDemand": "Mean lead-time demand",
  "ss.row.safetyStock": "Add: safety stock",
  "ss.row.reorderPoint": "Reorder point",
  "ss.row.expectedShortage": "Expected shortage per order",
  "ss.row.stockoutCost": "Annual stockout cost",
  "ss.row.carryingCost": "Add: annual carrying cost",
  "ss.row.totalCost": "Total cost",
  "ss.tie": "More than one option has the lowest total cost; the smaller safety stock is taken.",
  "ss.rounding":
    "Each value is rounded from its exact value, so the total may differ from the sum of its parts by 0.01; judgments use exact values, and a shown 0.00 shortage may still be above 0.",
  "ss.simplified": "Teaching simplifications:",
  "ss.simplified.reorderPoint":
    "Safety stock is MA-20's buffer stock, held all year on average; reorder point = mean lead-time demand + safety stock.",
  "ss.simplified.levels":
    "Lead-time demand takes at most 5 levels whose probabilities add up to 100%; rows at 0% are left out.",
  "ss.simplified.candidates":
    "The mean lead-time demand and each demand level above it are tried as the reorder point; expected shortage per order = Σ (demand − reorder point) × probability, over the levels above the reorder point only.",
  "ss.simplified.costs":
    "Annual stockout cost = stockout cost per unit × expected shortage per order × orders per year; annual carrying cost = safety stock × annual carrying cost per unit.",
  "ss.simplified.lowest":
    "The option with the lowest sum of the two is taken; on a tie, the smaller safety stock.",
  "ss.simplified.ordersKnown":
    "Orders per year are given: no order quantity is worked out, and neither ordering costs nor the carrying cost of cycle stock are included.",
  "ss.simplified.exact":
    "Each value is rounded once from its exact value; every judgment uses exact values.",
} as const;

export type SafetyStockKey = keyof typeof safetyStockEn;
