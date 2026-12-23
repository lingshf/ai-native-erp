// FAMA-84 (D1326): the defined-benefit-plan page's English text, downloaded with its lazy chunk.
// The Chinese text is defined-benefit-plan-labels.ts; the entry adds only
// `shell.definedBenefitPlan`.
export const definedBenefitPlanEn = {
  "dbp.title": "Defined benefit plan",
  "dbp.description":
    "Roll a defined benefit plan forward over one period: interest on the opening obligation and plan assets, what profit or loss bears, the remeasurement in other comprehensive income and the closing net liability. Check every figure by hand.",
  "dbp.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "dbp.privacy":
    "Sent to AI: the opening and closing obligation and plan assets, the discount rate, service cost, contributions and benefits paid, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "dbp.teachingTitle": "Teaching tip",
  "dbp.teachingSummary":
    "Service cost and net interest go to profit or loss; the obligation's actuarial gains and losses and the plan assets' return beyond interest income are remeasurements in other comprehensive income, never reclassified.",
  "dbp.inputs": "Inputs",
  "dbp.group.opening": "Opening",
  "dbp.group.period": "During the period",
  "dbp.group.closing": "Closing (actuarial and valuation results)",
  "dbp.openingObligation": "Opening defined benefit obligation",
  "dbp.openingAssets": "Opening fair value of plan assets",
  "dbp.discountRate": "Discount rate (%)",
  "dbp.currentServiceCost": "Current service cost",
  "dbp.contributions": "Contributions to the plan",
  "dbp.benefitsPaid": "Benefits paid by the plan",
  "dbp.closingObligation": "Closing defined benefit obligation (actuarial)",
  "dbp.closingAssets": "Closing fair value of plan assets",
  "dbp.sample": "Load teaching sample FA-41",
  "dbp.explain": "Interpret the defined benefit plan",
  "dbp.pending": "Interpreting.",
  "dbp.outOfScope": "Outside this page; change the inputs first",
  "dbp.fixField": "Fix “{field}” first.",
  "dbp.missingField": "“{field}” is missing; fill in every input to see the result.",
  "dbp.stale": "Inputs changed; interpret again",
  "dbp.issue.required": "Enter a value.",
  "dbp.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "dbp.issue.range": "Must be between {min} and {max}.",
  "dbp.rule.benefits_exceed_balance":
    "Benefits paid cannot exceed the obligation or the plan assets before payment; change the inputs",
  "dbp.rule.plan_surplus":
    "Plan assets above the obligation make a net asset, which needs the asset ceiling and is outside this page; change the inputs",
  "dbp.results": "Results",
  "dbp.item": "Item",
  "dbp.amount": "Amount",
  "dbp.obligation": "Defined benefit obligation",
  "dbp.assets": "Plan assets",
  "dbp.netLiability": "Net liability",
  "dbp.row.openingObligation": "Opening",
  "dbp.row.currentServiceCost": "Current service cost",
  "dbp.row.addCurrentServiceCost": "Add: Current service cost",
  "dbp.row.interestCost": "Add: Interest cost",
  "dbp.row.benefitsPaid": "Less: Benefits paid",
  "dbp.row.expectedClosing": "Expected closing",
  "dbp.row.closingObligation": "Closing (actuarial)",
  "dbp.row.actuarialLoss": "Actuarial loss (gain negative)",
  "dbp.row.openingAssets": "Opening fair value",
  "dbp.row.interestIncome": "Add: Interest income",
  "dbp.row.addContributions": "Add: Contributions",
  "dbp.row.contributions": "Contributions",
  "dbp.row.closingAssets": "Closing fair value",
  "dbp.row.returnExcludingInterest": "Return excluding interest income (shortfall negative)",
  "dbp.row.openingNetLiability": "Opening net liability",
  "dbp.row.netInterest": "Net interest",
  "dbp.row.profitOrLoss": "Profit or loss",
  "dbp.row.otherComprehensiveIncome": "Other comprehensive income (gain positive)",
  "dbp.row.closingNetLiability": "Closing net liability",
  "dbp.scope": "How this page calculates:",
  "dbp.scope.period":
    "This page rolls one defined benefit plan forward over one accounting period; the closing obligation comes from the actuary and the closing plan assets from their valuation, both entered as inputs.",
  "dbp.scope.netLiability":
    "Net liability = present value of the defined benefit obligation − fair value of plan assets.",
  "dbp.scope.interest":
    "Interest cost = opening obligation × discount rate; interest income = opening plan assets × discount rate; net interest = interest cost − interest income. Each interest amount is rounded to the cent; for simplicity, contributions and benefits during the period earn no interest.",
  "dbp.scope.split":
    "Service cost and net interest go to profit or loss; actuarial gains and losses and the return on plan assets excluding interest income are remeasurements, in other comprehensive income and never reclassified.",
  "dbp.scope.flows":
    "The plan assets pay the benefits, reducing both the obligation and the plan assets; contributions increase the plan assets.",
  "dbp.scope.left":
    "Past service cost, settlement gains or losses, the asset ceiling (the page stops when plan assets exceed the obligation) and the actuarial assumptions themselves are left out.",
} as const;

export type DefinedBenefitPlanKey = keyof typeof definedBenefitPlanEn;
