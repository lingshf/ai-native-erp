// FAMA-41 (D1103): the revenue recognition page's English text, downloaded with its lazy chunk.
// The Chinese text is revenue-recognition-labels.ts; the entry adds only `shell.revenueRecognition`.
export const revenueRecognitionEn = {
  "revenue.title": "Revenue recognition in five steps",
  "revenue.description":
    "Identify the contract, identify the performance obligations, determine the transaction price, allocate it by stand-alone selling price, and recognise revenue as each obligation is satisfied. Enter one contract to see each obligation's share of the price, the revenue recognised to the period end, and the gap between consideration received and revenue recognised.",
  "revenue.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "revenue.privacy":
    "Sent to AI: the transaction price, each obligation's stand-alone price, method and progress, the consideration received and this page's results. No obligation names, company name, ledger balances, journals, register data or sample id.",
  "revenue.teachingTitle": "Teaching tip",
  "revenue.teachingSummary":
    "The price is shared by stand-alone selling price with the largest remainder method, so the shares add up to the price to the cent; an over-time obligation recognises its allocation × progress, rounded once. Consideration due but unpaid is outside this page.",
  "revenue.inputs": "Inputs",
  "revenue.scopeNote":
    "You settle the transaction price before entering it; this page does not estimate variable consideration. You enter each over-time obligation's progress; this page does not derive it.",
  "revenue.field.transactionPrice": "Transaction price",
  "revenue.field.received": "Consideration received to the period end",
  "revenue.obligations": "Performance obligations (1–5)",
  "revenue.obligation": "Obligation {n}",
  "revenue.field.name": "Name (shown on this page only)",
  "revenue.field.ssp": "Stand-alone selling price",
  "revenue.field.method": "Satisfied",
  "revenue.method.point": "At a point in time",
  "revenue.method.over": "Over time",
  "revenue.field.satisfied": "Satisfied (point in time only)",
  "revenue.field.progress": "Progress % (over time only)",
  "revenue.addRow": "Add obligation",
  "revenue.removeRow": "Remove obligation {n}",
  "revenue.sample": "Load teaching sample FA-21",
  "revenue.issue.required": "Required.",
  "revenue.issue.invalid_decimal": "Enter a number with at most 2 decimals.",
  "revenue.issue.too_small": "Must be at least {min}.",
  "revenue.issue.too_large": "Must be at most {max}.",
  "revenue.issue.not_applicable.progress": "A point-in-time obligation takes no progress.",
  "revenue.issue.not_applicable.satisfied":
    "An over-time obligation is recognised by progress; leave Satisfied unticked.",
  "revenue.results": "Results",
  "revenue.explain": "Explain the revenue recognised",
  "revenue.incomplete": "Fill in every input to see the results.",
  "revenue.fixFields": "Correct the inputs marked in red; AI explains complete inputs only.",
  "revenue.pending": "Explaining.",
  "revenue.stale": "Inputs changed; explain again",
  "revenue.step1.title": "1. Identify the contract",
  "revenue.step1":
    "One contract with a transaction price of {price}; the customer has paid {received} by the period end.",
  "revenue.step2.title": "2. Identify the performance obligations",
  "revenue.step2": "The contract holds {count} distinct obligations, numbered as entered.",
  "revenue.step3.title": "3. Determine the transaction price",
  "revenue.step3": "Transaction price {price}; the stand-alone prices total {sspTotal}.",
  "revenue.discount":
    "The stand-alone prices exceed the price by {amount}; this discount is shared in proportion to the stand-alone prices.",
  "revenue.premium":
    "The transaction price exceeds the stand-alone total by {amount} (a premium), shared in proportion to the stand-alone prices as well.",
  "revenue.step4.title": "4. Allocate the transaction price",
  "revenue.step4":
    "Each obligation gets price × stand-alone price ÷ stand-alone total, cut to the cent; the cents left go one each to the largest remainders, ties in entry order, so the shares add up to the price.",
  "revenue.step5.title": "5. Recognise revenue",
  "revenue.step5":
    "A point-in-time obligation recognises its whole allocation once satisfied, else nothing; an over-time one recognises allocation × progress, rounded half away from zero once. Revenue recognised: {total}.",
  "revenue.column.obligation": "Obligation",
  "revenue.column.ssp": "Stand-alone price",
  "revenue.column.share": "Share",
  "revenue.column.allocated": "Allocated",
  "revenue.column.method": "Method",
  "revenue.column.progress": "Progress",
  "revenue.column.recognised": "Recognised",
  "revenue.total": "Total",
  "revenue.done": "Satisfied",
  "revenue.notDone": "Not satisfied",
  "revenue.shareNote": "The share column is for display; it takes no part in the calculation.",
  "revenue.gap.title": "Consideration received less revenue recognised",
  "revenue.gap.formula": "Received {received} − recognised {recognised} = {gap}",
  "revenue.assumption":
    "Assuming no consideration is due but unpaid at the period end, that is, the customer has paid everything it unconditionally owes.",
  "revenue.gap.receivedExceeds":
    "Under this assumption the gap of {amount} is a contract liability: more has been received than recognised.",
  "revenue.gap.recognisedExceeds":
    "Under this assumption revenue exceeds the consideration received; the {amount} is a contract asset or a receivable, depending on whether the right to payment is conditional only on the passage of time.",
  "revenue.gap.equal": "The consideration received matches the revenue recognised.",
  "revenue.outOfScope": "Consideration due but unpaid is outside this page.",
} as const;

export type RevenueKey = keyof typeof revenueRecognitionEn;
