// FAMA-47 (D1136): the cash budget page's English text, downloaded with its lazy chunk. The
// Chinese text is cash-budget-labels.ts; the entry adds only `shell.cashBudget`.
export const cashBudgetEn = {
  "cash.title": "Quarterly cash budget",
  "cash.description":
    "Gather four quarters of cash from sales, cash to suppliers and other spending into a cash budget: borrow when the balance before financing falls below the minimum cash balance, and repay the earliest loans with their interest when there is a surplus; check every figure by hand.",
  "cash.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "cash.privacy":
    "Sent to AI: the four quarters' sales and spending, settlement rates, cash and borrowing terms, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "cash.teachingTitle": "Teaching tip",
  "cash.teachingSummary":
    "A cash budget follows when cash comes in and goes out, not revenue and expense: credit sales wait to be collected, credit purchases wait to be paid. Borrow only to keep the minimum cash balance, by the smallest multiple of the unit; repay the earliest loans first, with their interest, and still keep the minimum afterwards.",
  "cash.assumptions":
    "Assumed: loans are taken at the start of a quarter and repaid at its end; interest is paid only with principal, counting both the quarter borrowed and the quarter repaid; no tax, depreciation or other non-cash items, and no financing beyond a year.",
  "cash.inputs": "Inputs",
  "cash.group.sales": "Sales and collections",
  "cash.group.purchases": "Purchases and payments",
  "cash.group.spending": "Other spending",
  "cash.group.financing": "Cash and financing terms",
  "cash.quarter": "Q{n}",
  "cash.field.sales": "Sales",
  "cash.field.collectRate": "Collected in the quarter (%)",
  "cash.field.openingReceivables": "Opening receivables (collected in Q1)",
  "cash.field.purchaseRate": "Purchases as a share of sales (%)",
  "cash.field.payRate": "Paid in the quarter (%)",
  "cash.field.openingPayables": "Opening payables (paid in Q1)",
  "cash.field.otherExpenses": "Other cash expenses",
  "cash.field.capitalSpending": "Capital spending",
  "cash.field.dividends": "Dividends",
  "cash.field.openingCash": "Opening cash",
  "cash.field.minimumCash": "Minimum cash balance",
  "cash.field.borrowUnit": "Borrowing unit",
  "cash.field.interestRate": "Interest rate per quarter (%)",
  "cash.sample": "Load teaching sample MA-19",
  "cash.issue.required": "Required.",
  "cash.issue.invalid": "Enter a number with at most 2 decimal places.",
  "cash.issue.too_large": "Must not exceed 999,999,999.99.",
  "cash.issue.out_of_range.amount": "Must be between 0.00 and 999,999,999.99.",
  "cash.issue.out_of_range.borrowUnit": "Must be between 0.01 and 999,999,999.99.",
  "cash.issue.out_of_range.rate": "Must be between 0 and 100.",
  "cash.results": "Cash budget",
  "cash.explain": "Interpret cash budget",
  "cash.incomplete": "Fill in every input to see the result.",
  "cash.fixFields": "Fix the inputs first",
  "cash.pending": "Interpreting.",
  "cash.stale": "Inputs changed; interpret again",
  "cash.column.item": "Item",
  "cash.column.year": "Year",
  "cash.row.collections": "Collections",
  "cash.row.payments": "Paid to suppliers",
  "cash.row.disbursements": "Total disbursements",
  "cash.row.beforeFinancing": "Balance before financing",
  "cash.row.borrowed": "Borrowed (start)",
  "cash.row.repaid": "Principal repaid (end)",
  "cash.row.interest": "Interest paid",
  "cash.row.ending": "Ending cash",
  "cash.negative": "Red marks a negative balance before financing.",
  "cash.repayments": "Each loan repaid",
  "cash.repayment":
    "Q{n} repays {principal} of the Q{from} loan with interest {interest} ({quarters} quarters)",
  "cash.noRepayment": "Nothing is repaid this year.",
  "cash.yearEnd": "Year-end balances",
  "cash.closingReceivables": "Closing receivables",
  "cash.closingPayables": "Closing payables",
  "cash.outstanding": "Principal owed on the Q{n} loan",
  "cash.accrued": "Accrued interest not yet paid (shown only, not in cash)",
  "cash.noOutstanding": "Every loan is repaid by year end.",
  "cash.noLoan": "No loan is owed at year end.",
  "cash.identities": "Three identities",
  "cash.identity.receivables":
    "Closing receivables {closing} = opening {opening} + sales {sales} − collections {collections}",
  "cash.identity.payables":
    "Closing payables {closing} = opening {opening} + purchases {purchases} − payments {payments}",
  "cash.identity.cash":
    "Ending cash {closing} = opening {opening} + collections {collections} − disbursements {disbursements} + borrowed {borrowed} − repaid {repaid} − interest {interest}",
} as const;

export type CashKey = keyof typeof cashBudgetEn;
