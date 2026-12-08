// FAMA-33 (D1055): the debt-investment page's English text, downloaded with its lazy chunk. The
// Chinese text is debt-investment-labels.ts; the entry adds only `shell.debtInvestment`.
export const debtInvestmentEn = {
  "debtInvestment.title": "Debt investment (amortised cost)",
  "debtInvestment.description":
    "A debt investment starts at the price plus transaction costs. The effective rate discounts the future cash flows to exactly that amount; each period then recognises interest income at that rate and amortises the interest adjustment, so the amortised cost reaches face value at maturity.",
  "debtInvestment.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "debtInvestment.teachingTitle": "Teaching note",
  "debtInvestment.teaching":
    "Bought at a discount, the effective rate is above the coupon rate: each period's income exceeds the coupon and the difference lifts the amortised cost to face value. At a premium it is the other way round.",
  "debtInvestment.inputs": "Inputs",
  "debtInvestment.assumptionsTitle": "Assumptions:",
  "debtInvestment.assumption.fixed":
    "Face value times the coupon rate is received at the end of each period and face value at maturity; interest runs from the purchase date, with no interest due but unpaid.",
  "debtInvestment.assumption.rate":
    "The coupon rate is per period, with no conversion between years and months; the page finds the effective rate exactly, between 0 % and 100 % a period.",
  "debtInvestment.assumption.scope":
    "This page does not classify the financial asset, recognise impairment, measure at fair value or post anything.",
  "debtInvestment.field.faceValue": "Face value",
  "debtInvestment.field.couponRatePercent": "Coupon rate per period (%)",
  "debtInvestment.field.periods": "Number of periods",
  "debtInvestment.field.price": "Price paid",
  "debtInvestment.field.transactionCosts": "Transaction costs",
  "debtInvestment.sample": "Fill in teaching sample FA-15",
  "debtInvestment.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "debtInvestment.issue.invalid_integer": "Enter a whole number.",
  "debtInvestment.issue.too_small": "Must be at least {min}.",
  "debtInvestment.issue.too_large": "Must be at most {max}.",
  "debtInvestment.incomplete": "Fill in every input to see the results.",
  "debtInvestment.explain": "Explain this debt investment",
  "debtInvestment.explainBlocked": "AI explains complete inputs only.",
  "debtInvestment.results": "Results",
  "debtInvestment.initial": "Initial measurement",
  "debtInvestment.measure.initialAmount": "Initial amount (price + transaction costs)",
  "debtInvestment.measure.interestAdjustment": "Interest adjustment (initial amount − face value)",
  "debtInvestment.measure.couponCash": "Coupon per period",
  "debtInvestment.measure.effectiveRatePercent": "Effective rate (per period)",
  "debtInvestment.scheduleTable": "Amortised cost schedule",
  "debtInvestment.column.period": "Period",
  "debtInvestment.column.opening": "Opening amortised cost",
  "debtInvestment.column.interestIncome": "Interest income",
  "debtInvestment.column.coupon": "Coupon",
  "debtInvestment.column.amortisation": "Adjustment amortised",
  "debtInvestment.column.closing": "Closing amortised cost",
  "debtInvestment.scheduleNote":
    "Each balance is the remaining cash flows discounted at the effective rate and rounded to the cent; interest income = closing − opening + coupon. The last period is never forced to fit.",
  "debtInvestment.totalInterestIncome":
    "Total interest income (total coupons + face value − initial amount)",
  "debtInvestment.refusal.rate_below_zero":
    "No effective rate: the initial amount {initialAmount} is above the undiscounted cash flows {undiscounted}, so the rate would be negative; there is no schedule and no journal.",
  "debtInvestment.refusal.rate_above_limit":
    "No effective rate: the initial amount {initialAmount} is so far below the undiscounted cash flows {undiscounted} that the rate would exceed 100 % a period; there is no schedule and no journal.",
  "debtInvestment.journal": "Journal preview",
  "debtInvestment.journalTable": "Debt investment journal (not posted)",
  "debtInvestment.column.step": "Step",
  "debtInvestment.column.account": "Account",
  "debtInvestment.column.debit": "Debit",
  "debtInvestment.column.credit": "Credit",
  "debtInvestment.step.initialRecognition": "Initial recognition",
  "debtInvestment.step.firstInterest": "Period 1 interest",
  "debtInvestment.step.firstCoupon": "Period 1 coupon collected",
  "debtInvestment.account.debtInvestmentCost": "Debt investment — cost",
  "debtInvestment.account.debtInvestmentAdjustment": "Debt investment — interest adjustment",
  "debtInvestment.account.interestReceivable": "Interest receivable",
  "debtInvestment.account.investmentIncome": "Investment income",
  "debtInvestment.account.bank": "Bank",
  "debtInvestment.previewOnly": "Preview only, not posted; zero lines and entries are left out.",
  "debtInvestment.principlesTitle": "Accounting principles",
  "debtInvestment.principlesAmortisedCost":
    "Amortised cost: a debt investment at amortised cost starts at its initial amount; each period adds interest income and deducts the coupon received.",
  "debtInvestment.principlesMethod":
    "The effective interest method: the effective rate discounts the future cash flows to exactly the initial amount; a discount is amortised by debits to the interest adjustment, a premium by credits.",
  "debtInvestment.principlesAnchor":
    "Textbooks often round the rate (say to 10 %) and plug the last period; this page uses the exact rate and each balance is the present value of the remaining cash flows rounded to the cent, so rounding never builds up and the last period needs no plug.",
  "debtInvestment.principlesScope":
    "Classification, impairment, fair value measurement and posting are not on this page.",
} as const;

export type DebtInvestmentKey = keyof typeof debtInvestmentEn;
