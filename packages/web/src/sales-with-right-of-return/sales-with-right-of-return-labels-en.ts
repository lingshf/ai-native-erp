// FAMA-94 (D1352): the right-of-return page's English text, downloaded with its lazy chunk. The
// Chinese text is sales-with-right-of-return-labels.ts; the entry adds only
// `shell.salesWithRightOfReturn`.
export const salesWithRightOfReturnEn = {
  "swr.title": "Sales with right of return",
  "swr.description":
    "From the units sold, the unit price and cost and the expected return rate, find the refund liability, return asset, revenue and cost at sale; adjust them at the balance sheet date for the revised rate; settle them for the units actually returned when returns end. Check every figure by hand.",
  "swr.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "swr.privacy":
    "Sent to AI: the units sold, the unit price and cost, the return rates at sale and at the balance sheet date and the units returned, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "swr.teachingTitle": "Teaching tip",
  "swr.teachingSummary":
    "With a right of return, revenue is the consideration expected to be kept; expected refunds are a refund liability.",
  "swr.inputs": "Inputs",
  "swr.group.atSale": "At sale",
  "swr.group.afterSale": "Balance sheet date and return period end",
  "swr.quantitySold": "Units sold",
  "swr.unitPrice": "Unit price",
  "swr.unitCost": "Unit cost",
  "swr.expectedReturnRate": "Expected return rate at sale (%)",
  "swr.revisedReturnRate": "Return rate at balance sheet date (%)",
  "swr.unitsReturned": "Units returned by period end",
  "swr.sample": "Load teaching sample FA-46",
  "swr.explain": "Interpret the sale with right of return",
  "swr.pending": "Interpreting.",
  "swr.outOfScope": "Outside this page; change the inputs first",
  "swr.fixField": "Fix “{field}” first.",
  "swr.missingField": "“{field}” is missing; fill in every input to see the result.",
  "swr.stale": "Inputs changed; interpret again",
  "swr.issue.required": "Enter a value.",
  "swr.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "swr.issue.whole": "Enter a whole number of at most 20 characters.",
  "swr.issue.range": "Must be between {min} and {max}.",
  "swr.rule.returned_exceeds_sold": "Units returned exceed units sold; change the inputs",
  "swr.results": "Results",
  "swr.item": "Item",
  "swr.refund": "Refund liability and return asset",
  "swr.col.refundLiability": "Refund liability",
  "swr.col.returnAsset": "Return asset",
  "swr.revenue": "Revenue and cost",
  "swr.col.revenue": "Revenue",
  "swr.col.cost": "Cost",
  "swr.row.atSale": "Recognised at sale",
  "swr.row.change": "Balance sheet date adjustment",
  "swr.row.balance": "Balance at balance sheet date",
  "swr.row.returned": "Less: actual returns",
  "swr.row.left": "Left when returns end",
  "swr.row.settlement": "Adjustment when returns end",
  "swr.row.total": "Total recognised",
  "swr.rounding":
    "Each value is rounded from its exact value, so a column may differ from its subtotal or total by 0.01.",
  "swr.scope": "How this page calculates:",
  "swr.scope.netOfTax": "Prices and costs exclude VAT; this page does not calculate output tax.",
  "swr.scope.rates":
    "You enter the return rates; this page does not judge whether they are reasonable.",
  "swr.scope.oneDate":
    "There is only one balance sheet date (sale date → balance sheet date → end of the return period).",
  "swr.scope.returnAsset":
    "The return asset = the cost of the goods expected back, with no deduction for recovery costs or loss of value.",
  "swr.scope.trade":
    "Documents for returns that have happened (credit notes, goods received) are handled in the trade module; this page creates no journal.",
  "swr.scope.rounding":
    "Each value is rounded once from its exact value: a column may differ from its subtotal or total by 0.01; the claims use exact values.",
} as const;

export type SalesWithRightOfReturnKey = keyof typeof salesWithRightOfReturnEn;
