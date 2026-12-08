// FAMA-34 (D1059): the FVOCI debt page's English text, downloaded with its lazy chunk. The Chinese
// text is fvoci-debt-labels.ts; the entry adds only `shell.fvociDebt`.
export const fvociDebtEn = {
  "fvociDebt.title": "Debt investment at FVOCI",
  "fvociDebt.description":
    "Interest income and amortised cost are exactly those of a debt investment at amortised cost; at each period end the carrying amount is brought to fair value, and the difference between fair value and amortised cost accumulates in other comprehensive income. On sale, that accumulated amount is reclassified to investment income.",
  "fvociDebt.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "fvociDebt.teachingTitle": "Teaching note",
  "fvociDebt.teaching":
    "Work out each period's amortised cost first, then look at fair value: accumulated OCI = fair value − amortised cost. On sale the whole accumulated amount goes to investment income, so the total gain depends only on the price and the amortised cost.",
  "fvociDebt.inputs": "Inputs",
  "fvociDebt.assumptionsTitle": "Assumptions:",
  "fvociDebt.assumption.bond":
    "As for a debt investment: the coupon (face value × coupon rate) is received at each period end and face value at maturity; the coupon rate is per period; interest runs from the purchase date.",
  "fvociDebt.assumption.fairValue":
    "You give the closing fair values; this page does not value the bond. The sale is at the end of period d, after that period's coupon, and the fair value at disposal is the sale price.",
  "fvociDebt.assumption.scope": "No impairment (FIN-4), no classification test and no posting.",
  "fvociDebt.bond": "Bond",
  "fvociDebt.disposalBlock": "Fair values and disposal",
  "fvociDebt.field.faceValue": "Face value",
  "fvociDebt.field.couponRatePercent": "Coupon rate per period (%)",
  "fvociDebt.field.periods": "Number of periods",
  "fvociDebt.field.price": "Price paid",
  "fvociDebt.field.transactionCosts": "Transaction costs",
  "fvociDebt.field.disposalPeriod": "Disposal period (sold at the end of period)",
  "fvociDebt.field.fairValue": "Fair value at the end of period {period}",
  "fvociDebt.field.disposalPrice": "Sale price",
  "fvociDebt.noFairValues": "There is no closing fair value before the disposal.",
  "fvociDebt.sample": "Fill in teaching sample FA-16",
  "fvociDebt.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "fvociDebt.issue.invalid_integer": "Enter a whole number.",
  "fvociDebt.issue.too_small": "Must be at least {min}.",
  "fvociDebt.issue.too_large": "Must be at most {max}.",
  "fvociDebt.issue.count_mismatch":
    "The number of closing fair values must be the disposal period − 1.",
  "fvociDebt.incomplete": "Fill in every input to see the results.",
  "fvociDebt.explain": "Explain this FVOCI debt investment",
  "fvociDebt.explainBlocked": "AI explains complete inputs only.",
  "fvociDebt.results": "Results",
  "fvociDebt.initial": "Initial measurement",
  "fvociDebt.measure.initialAmount": "Initial amount (price + transaction costs)",
  "fvociDebt.measure.interestAdjustment": "Interest adjustment (initial amount − face value)",
  "fvociDebt.measure.couponCash": "Coupon per period",
  "fvociDebt.measure.effectiveRatePercent": "Effective rate (per period)",
  "fvociDebt.scheduleTable": "Amortised cost and fair value (period 1 to disposal)",
  "fvociDebt.column.period": "Period",
  "fvociDebt.column.opening": "Opening amortised cost",
  "fvociDebt.column.interestIncome": "Interest income",
  "fvociDebt.column.amortisation": "Adjustment amortised",
  "fvociDebt.column.closing": "Closing amortised cost",
  "fvociDebt.column.fairValue": "Fair value",
  "fvociDebt.column.fairValueChange": "Change",
  "fvociDebt.column.accumulatedOci": "Accumulated OCI",
  "fvociDebt.scheduleNote":
    "Accumulated OCI = fair value − amortised cost; change = this period's accumulated − last period's. The disposal row's fair value is the sale price.",
  "fvociDebt.totalInterestIncome": "Interest income, period 1 to disposal",
  "fvociDebt.disposal": "Disposal (end of period {period})",
  "fvociDebt.disposal.price": "Sale price (fair value at disposal)",
  "fvociDebt.disposal.amortisedCost": "Amortised cost at disposal",
  "fvociDebt.disposal.carryingAmount": "Carrying amount at disposal (revalued = price)",
  "fvociDebt.disposal.ociReclassified": "OCI reclassified to investment income",
  "fvociDebt.disposal.totalGain": "Total gain on disposal (price − amortised cost)",
  "fvociDebt.disposalNote":
    "At disposal the bond is first revalued to the price, then derecognised; total gain = price − amortised cost, whatever the fair values in between.",
  "fvociDebt.refusal.rate_below_zero":
    "No effective rate: the initial amount {initialAmount} is above the undiscounted cash flows {undiscounted}, so the rate would be negative and there is no schedule or journal.",
  "fvociDebt.refusal.rate_above_limit":
    "No effective rate: the initial amount {initialAmount} is far below the undiscounted cash flows {undiscounted}, so the rate would exceed 100 % a period and there is no schedule or journal.",
  "fvociDebt.journal": "Journal preview",
  "fvociDebt.journalTable": "FVOCI debt journal (not posted)",
  "fvociDebt.column.step": "Step",
  "fvociDebt.column.account": "Account",
  "fvociDebt.column.debit": "Debit",
  "fvociDebt.column.credit": "Credit",
  "fvociDebt.step.initialRecognition": "Initial recognition",
  "fvociDebt.step.firstInterest": "Period 1 interest",
  "fvociDebt.step.firstCoupon": "Period 1 coupon received",
  "fvociDebt.step.firstFairValueChange": "Period 1 fair value change",
  "fvociDebt.step.disposalFairValueChange": "Revaluation at disposal",
  "fvociDebt.step.disposal": "Derecognition",
  "fvociDebt.step.ociReclassification": "OCI reclassified",
  "fvociDebt.account.fvociDebtCost": "Debt investment at FVOCI — cost",
  "fvociDebt.account.fvociDebtAdjustment": "Debt investment at FVOCI — interest adjustment",
  "fvociDebt.account.fvociDebtFairValueChange": "Debt investment at FVOCI — fair value change",
  "fvociDebt.account.interestReceivable": "Interest receivable",
  "fvociDebt.account.investmentIncome": "Investment income",
  "fvociDebt.account.bank": "Bank",
  "fvociDebt.account.otherComprehensiveIncome": "Other comprehensive income",
  "fvociDebt.previewOnly": "Preview only, not posted; zero lines and entries are left out.",
  "fvociDebt.otherPeriods": "The other periods' entries follow the same pattern; see the table.",
  "fvociDebt.principlesTitle": "Accounting principles",
  "fvociDebt.principlesClassification":
    "A debt instrument at fair value through other comprehensive income earns interest by the effective interest method exactly as at amortised cost; only the balance sheet shows it at fair value.",
  "fvociDebt.principlesAccumulated":
    "The accumulated method: at each period end, accumulated OCI = fair value − amortised cost and the change = this period's accumulated − last period's; fair value changes stay out of profit or loss.",
  "fvociDebt.principlesReclassification":
    "Disposal: revalue to the price, then derecognise; the whole accumulated OCI is reclassified to investment income, so total gain = price − amortised cost.",
  "fvociDebt.principlesEquity":
    "Compare FIN-3: equity designated at FVOCI moves its accumulated amount to retained earnings on sale, never to profit or loss; this debt instrument reclassifies it to investment income.",
  "fvociDebt.principlesScope":
    "Impairment (FIN-4), equity instruments and posting are not on this page.",
} as const;

export type FvociDebtKey = keyof typeof fvociDebtEn;
