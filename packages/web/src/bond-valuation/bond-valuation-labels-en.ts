// FAMA-71 (D1285): the bond-valuation page's English text, downloaded with its lazy chunk. The
// Chinese text is bond-valuation-labels.ts; the entry adds only `shell.bondValuation`.
export const bondValuationEn = {
  "bv.title": "Bond valuation",
  "bv.results": "Results",
  "bv.description":
    "Value a fixed-rate bond that pays interest yearly and repays its principal at maturity: discount the interest and the principal at the required rate, then compare the value with face value and with the market price. Check every figure by hand.",
  "bv.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "bv.privacy":
    "Sent to AI: the face value, coupon rate, discount rate, term and market price, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "bv.teachingTitle": "Teaching tip",
  "bv.teachingSummary":
    "A bond is worth the present value of the cash it will pay. Premium, par or discount compares that value with face value; whether to buy compares it with the market price — the two judgements are independent.",
  "bv.inputs": "Inputs",
  "bv.assume.scope":
    "Only bonds paying interest once a year and repaying the principal at maturity, valued at issue or just after an interest date (a whole number of years remaining).",
  "bv.assume.value":
    "Bond value V = Σ(t = 1..n) M × c ÷ (1 + r)^t + M ÷ (1 + r)^n; the discount rate r is the investor's required return, and the coupon rate c only sets the yearly interest I = M × c.",
  "bv.assume.excluded":
    "Transaction costs and taxes are ignored; the yield to maturity is not calculated.",
  "bv.group.terms": "Bond terms and market",
  "bv.faceValue": "Face value",
  "bv.couponRate": "Coupon rate (%)",
  "bv.discountRate": "Discount rate (%)",
  "bv.years": "Term (years)",
  "bv.price": "Market price",
  "bv.sample": "Load teaching sample MA-30",
  "bv.explain": "Interpret the bond valuation",
  "bv.pending": "Interpreting.",
  "bv.fixField": "Fix “{field}” first.",
  "bv.missingField": "“{field}” is missing; fill in every input to see the result.",
  "bv.stale": "Inputs changed; interpret again",
  "bv.issue.required": "Enter a value.",
  "bv.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "bv.issue.years": "Enter a whole number of years.",
  "bv.issue.range": "Must be between {min} and {max}.",
  "bv.valuationTable": "Valuation details",
  "bv.item": "Item",
  "bv.amount": "Amount",
  "bv.signNote": "Negative: the value is below the price.",
  "bv.row.annualInterest": "Annual interest",
  "bv.row.interestPresentValue": "Present value of interest",
  "bv.row.principalPresentValue": "Present value of principal",
  "bv.row.bondValue": "Bond value",
  "bv.row.price": "Less: market price",
  "bv.row.valueLessPrice": "Value less price",
  "bv.exact":
    "This page discounts exactly, so it can differ by a few cents from results using rounded table factors.",
} as const;

export type BondValuationKey = keyof typeof bondValuationEn;
