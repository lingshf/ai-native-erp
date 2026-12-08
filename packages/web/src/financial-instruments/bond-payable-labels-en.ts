// FAMA-37 (D1077): the convertible bond page's English text, downloaded with its lazy chunk.
// The Chinese text is bond-payable-labels.ts; the entry adds only `shell.bondPayable`.
export const bondPayableEn = {
  "bondPayable.title": "Convertible bonds: issuer",
  "bondPayable.description":
    "The proceeds are first split in two: the liability component is the bond's cash flows discounted at the market rate of a similar bond without the conversion right, and the rest is the equity component. The liability is amortised at the effective rate; on conversion it goes to share capital and the capital reserve together with the equity component.",
  "bondPayable.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "bondPayable.teachingTitle": "Teaching tip",
  "bondPayable.teaching":
    "With a zero equity component this is an ordinary bond payable, the issuer's mirror of FA-15. On conversion the right is exercised, so the equity component no longer stands for anything and moves to share capital and the capital reserve with the liability.",
  "bondPayable.inputs": "Inputs",
  "bondPayable.assumptionsTitle": "Assumptions:",
  "bondPayable.assumption.timing":
    "Coupons are paid at each period end; the whole issue converts at the end of period c, after that period's coupon is paid.",
  "bondPayable.assumption.expense":
    "All interest expense goes to finance costs (none is capitalised).",
  "bondPayable.assumption.costs": "Issue costs are not considered.",
  "bondPayable.assumption.mirror":
    "An ordinary bond payable is the case of a zero equity component, the mirror of FA-15.",
  "bondPayable.block.bond": "Bond",
  "bondPayable.block.split": "Basis of the split",
  "bondPayable.block.conversion": "Conversion",
  "bondPayable.marketNote": "Use the rate of a similar bond without the conversion right.",
  "bondPayable.field.faceValue": "Face value",
  "bondPayable.field.couponRatePercent": "Coupon rate per period (%)",
  "bondPayable.field.periods": "Periods",
  "bondPayable.field.marketRatePercent": "Market rate per period (%)",
  "bondPayable.field.proceeds": "Proceeds",
  "bondPayable.field.conversionPeriod": "Conversion at the end of period c",
  "bondPayable.field.shareCapital": "Par value of shares issued S",
  "bondPayable.sample": "Fill in teaching sample FA-19",
  "bondPayable.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "bondPayable.issue.invalid_integer": "Enter a whole number.",
  "bondPayable.issue.too_small": "Must be at least {min}.",
  "bondPayable.issue.too_large": "Must be at most {max}.",
  "bondPayable.incomplete": "Fill in every input to see the results.",
  "bondPayable.fixFields": "Correct the marked fields first.",
  "bondPayable.explain": "Explain this convertible bond",
  "bondPayable.explainBlocked": "AI interprets complete inputs only.",
  "bondPayable.results": "Results",
  "bondPayable.section.split": "Split",
  "bondPayable.section.amortisation": "Amortisation",
  "bondPayable.section.conversion": "Conversion",
  "bondPayable.measure.liabilityComponent": "Liability component",
  "bondPayable.measure.equityComponent": "Equity component (other equity instruments)",
  "bondPayable.measure.interestAdjustment": "Initial interest adjustment",
  "bondPayable.measure.couponCash": "Coupon per period",
  "bondPayable.measure.marketRatePercent": "Market rate per period",
  "bondPayable.measure.totalInterestExpense": "Interest expense to conversion",
  "bondPayable.measure.carryingAtConversion": "Amortised cost at conversion",
  "bondPayable.measure.interestAdjustmentAtConversion": "Interest adjustment left at conversion",
  "bondPayable.measure.shareCapital": "Share capital",
  "bondPayable.measure.capitalReserve": "Capital reserve (share premium)",
  "bondPayable.side.debit": "Debit {amount}",
  "bondPayable.side.credit": "Credit {amount}",
  "bondPayable.scheduleTable": "Amortised cost, periods 1 to c",
  "bondPayable.column.period": "Period",
  "bondPayable.column.opening": "Opening amortised cost",
  "bondPayable.column.interestExpense": "Interest expense",
  "bondPayable.column.coupon": "Coupon",
  "bondPayable.column.amortisation": "Adjustment amortised",
  "bondPayable.column.closing": "Closing amortised cost",
  "bondPayable.scheduleNote":
    "Interest expense = opening amortised cost × market rate, not the coupon rate. Each amortised cost is the remaining cash flows' present value rounded to the cent, so the shown expense = rounded closing − opening + coupon, not the shown opening multiplied directly.",
  "bondPayable.refusal.noEquity":
    "No equity component: this is an ordinary bond without the conversion right, treated as the mirror of FA-15.",
  "bondPayable.refusal.splitFails":
    "The proceeds are below the liability component, so the split fails: check the market rate (is it that of a similar bond without the conversion right?), the coupon rate, the periods and the proceeds.",
  "bondPayable.refusal.shareCapitalExceeds":
    "The share capital exceeds the amortised cost at conversion {carrying} plus the equity component {equity}, so the capital reserve would be negative: reduce the share capital.",
  "bondPayable.journal": "Journal preview",
  "bondPayable.journalTable": "Entries (not posted)",
  "bondPayable.column.step": "Step",
  "bondPayable.column.account": "Account",
  "bondPayable.column.debit": "Debit",
  "bondPayable.column.credit": "Credit",
  "bondPayable.step.issue": "Issue",
  "bondPayable.step.firstInterest": "Period 1 interest",
  "bondPayable.step.firstCoupon": "Period 1 coupon paid",
  "bondPayable.step.conversion": "Conversion, end of period {period}",
  "bondPayable.account.bank": "Bank",
  "bondPayable.account.bondFace": "Bonds payable – face value",
  "bondPayable.account.bondAdjustment": "Bonds payable – interest adjustment",
  "bondPayable.account.otherEquityInstruments": "Other equity instruments",
  "bondPayable.account.financeCosts": "Finance costs",
  "bondPayable.account.interestPayable": "Interest payable",
  "bondPayable.account.shareCapital": "Share capital",
  "bondPayable.account.capitalReserve": "Capital reserve – share premium",
  "bondPayable.previewOnly": "Preview only, nothing is posted; zero lines are not listed.",
  "bondPayable.otherPeriods": "The other periods' interest entries follow the table above.",
  "bondPayable.noInterestEntry":
    "Period 1's interest expense and coupon are both 0, so there is no interest entry.",
  "bondPayable.principlesTitle": "Accounting principles",
  "bondPayable.principlesSplit":
    "Split: the issuer measures the liability component first, at the market rate of a similar bond without the conversion right; what the proceeds leave is equity.",
  "bondPayable.principlesEffective":
    "Effective interest: the expense is the exact opening amortised cost × the market rate, not the coupon; in whole cents the table's expense = closing − opening + coupon, and its difference from the coupon amortises the interest adjustment.",
  "bondPayable.principlesConversion":
    "Conversion: the right is exercised, so the equity component is carried out with the liability; share capital takes the par value, the capital reserve the rest.",
  "bondPayable.principlesMirror":
    "An ordinary bond payable is the zero-equity case, the issuer's mirror of FA-15's debt investment.",
} as const;

export type BondPayableKey = keyof typeof bondPayableEn;
