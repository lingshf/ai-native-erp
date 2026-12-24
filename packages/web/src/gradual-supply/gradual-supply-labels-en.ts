// FAMA-95 (D1353): the gradual supply page's English text, downloaded with its lazy chunk. The
// Chinese text is gradual-supply-labels.ts; the entry adds only `shell.gradualSupply`.
export const gradualSupplyEn = {
  "gs.title": "Gradual supply and make-or-buy",
  "gs.description":
    "From the annual demand, daily usage and carrying rate, find the economic lot of making with gradual supply and of buying with delivery all at once, and compare the two options' total cost: acquisition cost plus inventory cost.",
  "gs.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "gs.privacy":
    "Sent to AI: the annual demand, daily usage, carrying rate, making's setup cost, unit cost and daily output, buying's order cost and unit price, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "gs.teachingTitle": "Teaching tip",
  "gs.inputs": "Inputs",
  "gs.assume.units":
    "Enter annual demand as whole units and every other value with at most 2 decimal places; no sign.",
  "gs.demand": "Demand",
  "gs.make": "Make (gradual supply)",
  "gs.buy": "Buy (all at once)",
  "gs.annualDemand": "Annual demand",
  "gs.dailyUsage": "Daily usage",
  "gs.carryingRate": "Carrying rate (%)",
  "gs.setupCost": "Setup cost per run",
  "gs.makeUnitCost": "Unit cost to make",
  "gs.dailyOutput": "Daily output",
  "gs.orderCost": "Order cost",
  "gs.buyUnitPrice": "Unit price to buy",
  "gs.sample": "Load teaching sample MA-44",
  "gs.explain": "Interpret gradual supply and make-or-buy",
  "gs.pending": "Interpreting.",
  "gs.outOfScope": "Outside this page; change the inputs first",
  "gs.fixField": "Fix “{field}” first.",
  "gs.missingField": "“{field}” is missing; fill in every input to see the result.",
  "gs.stale": "Inputs changed; interpret again",
  "gs.issue.required": "Enter a value.",
  "gs.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "gs.issue.whole": "Enter a whole number of at most 20 characters.",
  "gs.issue.range": "Must be between {min} and {max}.",
  "gs.rule.output_not_above_usage":
    "Daily output must be above daily usage, outside this page; change the inputs",
  "gs.results": "Results",
  "gs.table": "Make or buy",
  "gs.col.item": "Item",
  "gs.col.make": "Make",
  "gs.col.buy": "Buy",
  "gs.row.carryingCost": "Carrying cost per unit",
  "gs.row.lot": "Economic lot",
  "gs.row.deliveryDays": "Delivery days per lot",
  "gs.row.peakStock": "Peak stock",
  "gs.row.averageStock": "Average stock",
  "gs.row.lotsPerYear": "Lots per year",
  "gs.row.inventoryCost": "Inventory cost",
  "gs.row.acquisitionCost": "Add: acquisition cost",
  "gs.row.totalCost": "Total cost",
  "gs.none": "—",
  "gs.rounding":
    "Each value is rounded from its exact value; a very small carrying cost per unit may show 0.00; judgments use exact values, so totals that look equal may still differ.",
  "gs.simplified": "Teaching simplifications:",
  "gs.simplified.supply":
    "When making, each lot is used while it is produced, so daily output p must be above daily usage d; when buying, each lot arrives at once (d/p is 0).",
  "gs.simplified.carrying":
    "Carrying cost per unit Kc = unit cost (or unit price) × carrying rate.",
  "gs.simplified.lot":
    "Economic lot Q = √(2KD ÷ (Kc(1 − d/p))), with K the setup cost per run or the order cost.",
  "gs.simplified.stock":
    "Peak stock = Q(1 − d/p) and average stock is half of it; delivery days per lot = Q ÷ p; lots per year = D ÷ Q.",
  "gs.simplified.cost":
    "Inventory cost = √(2KDKc(1 − d/p)); total cost = acquisition cost (D × unit cost or unit price) + inventory cost.",
  "gs.simplified.demand":
    "Demand is even and certain; quantity discounts, stockouts and safety stock are left out; the lot is not rounded to whole units.",
  "gs.simplified.exact":
    "Each value is rounded once from its exact value; every judgment uses exact values.",
} as const;

export type GradualSupplyKey = keyof typeof gradualSupplyEn;
