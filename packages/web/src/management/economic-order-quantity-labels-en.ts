// FAMA-49 (D1142): the economic order quantity page's English text, downloaded with its lazy
// chunk. The Chinese text is economic-order-quantity-labels.ts; the entry adds only
// `shell.economicOrderQuantity`.
export const economicOrderQuantityEn = {
  "eoq.title": "Economic order quantity and reorder point",
  "eoq.description":
    "Find the whole order size with the least annual cost from the year's demand, the cost of each order and the cost of holding a unit for a year, then the reorder point from the lead time and safety stock; enter a custom order size to see what it costs more a year. Check every figure by hand.",
  "eoq.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "eoq.privacy":
    "Sent to AI: your demand, order and holding costs, lead time, safety stock and custom quantity, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "eoq.teachingTitle": "Teaching tip",
  "eoq.teachingSummary":
    "Bigger orders mean fewer orders and less ordering cost, but more average stock and more holding cost; the economic order quantity is the size where their sum is least. Safety stock is held all year: it adds holding cost but does not change the order quantity, and with the lead-time demand it decides when to reorder.",
  "eoq.assumptions":
    "Assumes even demand through the year, orders arriving at once, no stock-outs and no quantity discounts; safety stock is held all year.",
  "eoq.inputs": "Inputs",
  "eoq.group.costs": "Demand and costs",
  "eoq.group.lead": "Lead time and safety stock",
  "eoq.group.custom": "Custom order size (optional)",
  "eoq.field.demand": "Annual demand (units)",
  "eoq.field.orderCost": "Cost per order",
  "eoq.field.holdingCost": "Holding cost per unit a year",
  "eoq.field.workingDays": "Working days a year",
  "eoq.field.leadDays": "Lead time (days)",
  "eoq.field.safetyStock": "Safety stock (units)",
  "eoq.field.customQuantity": "Custom order size (units)",
  "eoq.sample": "Load teaching sample MA-20",
  "eoq.issue.required": "Required.",
  "eoq.issue.invalid": "Enter a number: quantities are whole, amounts have at most 2 decimals.",
  "eoq.issue.too_large": "At most 999,999,999.",
  "eoq.issue.too_large.cost": "At most 999,999,999.99.",
  "eoq.issue.out_of_range.count": "Between 1 and 999,999,999.",
  "eoq.issue.out_of_range.cost": "Between 0.01 and 999,999,999.99.",
  "eoq.issue.out_of_range.workingDays": "Between 1 and 366.",
  "eoq.issue.out_of_range.leadDays": "Between 0 and the working days.",
  "eoq.issue.out_of_range.safetyStock": "Between 0 and 999,999,999.",
  "eoq.results": "Economic order quantity",
  "eoq.explain": "Interpret economic order quantity",
  "eoq.incomplete": "Fill in every input to see the results.",
  "eoq.fixFields": "Fix the inputs first",
  "eoq.pending": "Interpreting.",
  "eoq.stale": "Inputs changed; interpret again",
  "eoq.star": "Q* = √(2DK/H) ≈ {star} (for explanation only)",
  "eoq.candidates": "Whole sizes compared",
  "eoq.quantity": "Economic order quantity Q (units)",
  "eoq.orders": "Orders a year",
  "eoq.note.neighbours":
    "Q* is not a whole number, so the two neighbouring whole sizes are compared by total cost.",
  "eoq.note.tie": "The two neighbouring sizes cost exactly the same; the smaller is taken.",
  "eoq.note.belowOne": "The formula gives less than one unit, so one unit is ordered.",
  "eoq.costs": "Annual cost",
  "eoq.column.item": "Item",
  "eoq.column.eoq": "Economic order {q}",
  "eoq.column.custom": "Custom order {q}",
  "eoq.row.orderingCost": "Ordering cost",
  "eoq.row.holdingCost": "Holding cost",
  "eoq.row.safetyStockCost": "Safety stock cost",
  "eoq.row.total": "Total",
  "eoq.row.extra": "Costs more",
  "eoq.rounding":
    "Ordering and holding costs are rounded apiece and the total from the exact sum, so they may differ by 0.01.",
  "eoq.note.balanced": "At the economic order quantity ordering cost exactly equals holding cost.",
  "eoq.note.safety":
    "Safety stock adds {cost} of holding cost a year but does not change the order quantity.",
  "eoq.note.more": "A custom order of {q} costs {extra} more a year.",
  "eoq.note.same": "The custom order costs the same a year as the economic order, to the cent.",
  "eoq.reorder": "Reorder point",
  "eoq.leadDemand": "Lead-time demand D × L ÷ W (units)",
  "eoq.reorderPoint": "Reorder point (units)",
  "eoq.note.roundedUp": "The lead-time demand is not whole, so the reorder point rounds it up.",
} as const;

export type EoqKey = keyof typeof economicOrderQuantityEn;
