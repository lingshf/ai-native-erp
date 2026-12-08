// FAMA-36 (D1070): the expected credit loss page's English text, downloaded with its lazy chunk.
// The Chinese text is expected-credit-loss-labels.ts; the entry adds only `shell.expectedCreditLoss`.
export const expectedCreditLossEn = {
  "expectedCreditLoss.title": "Debt investment impairment: three stages",
  "expectedCreditLoss.description":
    "The gross carrying amount follows FA-15's amortised cost table; impairment does not change it. The stage decides two things: whether the loss allowance covers 12 months or the whole life (you give it), and what the next period earns interest on: stages 1 and 2 on the gross carrying amount, stage 3 on amortised cost.",
  "expectedCreditLoss.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "expectedCreditLoss.teachingTitle": "Teaching tip",
  "expectedCreditLoss.teaching":
    "Read each row left to right: the stage at the end of the period before sets the interest basis; interest at the gross amount not recognised is added to the allowance, and the impairment is what the allowance's change leaves.",
  "expectedCreditLoss.inputs": "Inputs",
  "expectedCreditLoss.assumptionsTitle": "Assumptions:",
  "expectedCreditLoss.assumption.notImpaired":
    "Not credit-impaired at initial recognition (purchased or originated credit-impaired assets are out of scope), so period 1 earns interest on the gross carrying amount.",
  "expectedCreditLoss.assumption.coupons":
    "Every coupon is received; default, write-off, rescheduling and derecognition are out of scope.",
  "expectedCreditLoss.assumption.given":
    "You give the expected credit losses; this page does not estimate default probabilities or loss rates.",
  "expectedCreditLoss.assumption.maturity":
    "Up to the period before maturity only; collection at maturity is not covered.",
  "expectedCreditLoss.bond": "Bond (same as FA-15)",
  "expectedCreditLoss.assessmentBlock": "Period-end assessments",
  "expectedCreditLoss.field.faceValue": "Face value",
  "expectedCreditLoss.field.couponRatePercent": "Coupon rate per period (%)",
  "expectedCreditLoss.field.periods": "Periods",
  "expectedCreditLoss.field.price": "Price paid",
  "expectedCreditLoss.field.transactionCosts": "Transaction costs",
  "expectedCreditLoss.field.stage": "Stage at the end of period {period}",
  "expectedCreditLoss.field.expectedLoss": "Expected credit losses at the end of period {period}",
  "expectedCreditLoss.stage.1": "1: credit risk not significantly increased, 12-month losses",
  "expectedCreditLoss.stage.2": "2: significantly increased, lifetime losses",
  "expectedCreditLoss.stage.3":
    "3: credit-impaired, lifetime losses; interest on amortised cost from the next period",
  "expectedCreditLoss.periodCount": "{count} of at most {max} assessments.",
  "expectedCreditLoss.addPeriod": "Add a period",
  "expectedCreditLoss.removePeriod": "Remove the last period",
  "expectedCreditLoss.addBlocked":
    "Assessments reach period n − 1 = {max}: the last period matures and is not assessed here.",
  "expectedCreditLoss.onePeriod": "At least 2 periods are needed to assess before maturity.",
  "expectedCreditLoss.openingNote":
    "The opening loss allowance is taken as 0 and the first assessment is entered at the end of period 1. This simplifies the sample: 12-month expected credit losses are due at initial recognition.",
  "expectedCreditLoss.sample": "Fill in teaching sample FA-18",
  "expectedCreditLoss.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "expectedCreditLoss.issue.invalid_integer": "Enter a whole number.",
  "expectedCreditLoss.issue.too_small": "Must be at least {min}.",
  "expectedCreditLoss.issue.too_large": "Must be at most {max}.",
  "expectedCreditLoss.issue.above_carrying":
    "Must be at most this period's closing gross carrying amount, {max}.",
  "expectedCreditLoss.issue.count_mismatch":
    "Enter 1 to n − 1 assessments (n is the number of periods, at most {max}).",
  "expectedCreditLoss.incomplete": "The results appear once every input is filled in.",
  "expectedCreditLoss.fixFields": "Correct the marked fields first.",
  "expectedCreditLoss.explain": "Explain this impairment",
  "expectedCreditLoss.explainBlocked": "AI interprets complete inputs only.",
  "expectedCreditLoss.results": "Results",
  "expectedCreditLoss.initial": "Initial measurement (FA-15)",
  "expectedCreditLoss.measure.initialAmount": "Initial amount (price + transaction costs)",
  "expectedCreditLoss.measure.couponCash": "Coupon per period",
  "expectedCreditLoss.measure.effectiveRatePercent": "Effective rate per period",
  "expectedCreditLoss.scheduleTable": "Impairment table (periods 1 to m)",
  "expectedCreditLoss.column.period": "Period",
  "expectedCreditLoss.column.stage": "Closing stage",
  "expectedCreditLoss.column.interestBasis": "Interest basis follows the prior closing stage",
  "expectedCreditLoss.column.interestBasisAmount": "Basis amount",
  "expectedCreditLoss.column.grossInterest": "Interest at gross",
  "expectedCreditLoss.column.interestIncome": "Interest income",
  "expectedCreditLoss.column.allowanceUnwinding": "Added to allowance",
  "expectedCreditLoss.column.expectedLoss": "Closing allowance",
  "expectedCreditLoss.column.impairment": "Impairment loss",
  "expectedCreditLoss.column.closingGross": "Closing gross carrying amount",
  "expectedCreditLoss.column.amortisedCost": "Closing amortised cost",
  "expectedCreditLoss.basis.grossCarrying": "On gross carrying amount",
  "expectedCreditLoss.basis.amortisedCost": "On amortised cost",
  "expectedCreditLoss.scheduleNote":
    "Added to allowance = interest at gross − interest income; impairment loss = closing allowance − opening allowance − added to allowance; a negative impairment is a reversal.",
  "expectedCreditLoss.totals": "Totals",
  "expectedCreditLoss.total.totalGrossInterest": "Interest at gross",
  "expectedCreditLoss.total.totalInterestIncome": "Interest income",
  "expectedCreditLoss.total.totalImpairment": "Impairment losses",
  "expectedCreditLoss.total.profitOrLoss": "Profit or loss",
  "expectedCreditLoss.total.closingGross": "Closing gross carrying amount",
  "expectedCreditLoss.total.closingLossAllowance": "Closing loss allowance",
  "expectedCreditLoss.total.closingAmortisedCost": "Closing amortised cost",
  "expectedCreditLoss.totalsNote":
    "Profit or loss = total interest at gross − closing loss allowance. For the same change in the allowance, switching the interest basis only moves amounts between interest income and impairment losses.",
  "expectedCreditLoss.refusal.rate_below_zero":
    "No effective rate: the initial amount is above the undiscounted cash flows, so the rate would be negative; there is no table and no entry.",
  "expectedCreditLoss.refusal.rate_above_limit":
    "No effective rate: the initial amount is far below the undiscounted cash flows, so the rate would exceed 100 % a period; there is no table and no entry.",
  "expectedCreditLoss.journal": "Journal preview",
  "expectedCreditLoss.journalTable": "Impairment entries (not posted)",
  "expectedCreditLoss.column.step": "Step",
  "expectedCreditLoss.column.account": "Account",
  "expectedCreditLoss.column.debit": "Debit",
  "expectedCreditLoss.column.credit": "Credit",
  "expectedCreditLoss.step.firstInterest": "Period 1 interest",
  "expectedCreditLoss.step.firstImpairment": "Period 1 impairment",
  "expectedCreditLoss.step.lastInterest": "Period {period} interest",
  "expectedCreditLoss.step.lastImpairment": "Period {period} impairment",
  "expectedCreditLoss.account.interestReceivable": "Interest receivable",
  "expectedCreditLoss.account.debtInvestmentAdjustment": "Debt investment — interest adjustment",
  "expectedCreditLoss.account.investmentIncome": "Investment income",
  "expectedCreditLoss.account.lossAllowance": "Debt investment loss allowance",
  "expectedCreditLoss.account.creditImpairmentLoss": "Credit impairment losses",
  "expectedCreditLoss.previewOnly":
    "Preview only, nothing is posted; zero lines and entries are not listed. Initial recognition and coupon receipts are as in FA-15.",
  "expectedCreditLoss.otherPeriods":
    "Other periods' entries follow the same pattern; see the table.",
  "expectedCreditLoss.principlesTitle": "Accounting principles",
  "expectedCreditLoss.principlesBasis":
    "The interest basis follows the stage at the end of the period before: a period's interest is earned over the period, so a stage 3 assessed at its end changes interest only from the next period, and a return from stage 3 restores the gross basis one period later.",
  "expectedCreditLoss.principlesScope":
    "Purchased or originated credit-impaired assets, which use a credit-adjusted effective rate, are not on this page.",
} as const;

export type ExpectedCreditLossKey = keyof typeof expectedCreditLossEn;
