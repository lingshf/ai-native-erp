// FAMA-35 (D1068): the FVTPL vs FVOCI equity page's English text, downloaded with its lazy chunk.
// The Chinese text is fair-value-investment-labels.ts; the entry adds only
// `shell.fairValueInvestment`.
export const fairValueInvestmentEn = {
  "fairValueInvestment.title": "Equity investments: FVTPL vs FVOCI",
  "fairValueInvestment.description":
    "One share investment, two classifications with the same fair values; the only difference is where the money is booked. At fair value through profit or loss, transaction costs and fair-value changes go to profit or loss. An equity instrument designated at FVOCI puts transaction costs into cost and fair-value changes into other comprehensive income; on sale the accumulated amount moves to retained earnings and never reaches profit or loss.",
  "fairValueInvestment.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "fairValueInvestment.teachingTitle": "Teaching note",
  "fairValueInvestment.teaching":
    "Compare the two columns row by row: each row gives the same question's two answers. The difference in profit or loss is exactly what FVOCI puts into retained earnings.",
  "fairValueInvestment.inputs": "Inputs",
  "fairValueInvestment.assumptionsTitle": "Assumptions:",
  "fairValueInvestment.assumption.once":
    "One purchase and one sale of the whole holding; each period end is measured at the fair value you give — this page does not value shares.",
  "fairValueInvestment.assumption.dividends":
    "Enter only the total cash dividends of the holding; declaration and receipt are one entry.",
  "fairValueInvestment.assumption.sale": "No selling costs on disposal.",
  "fairValueInvestment.assumption.fvtplDisposal":
    "On an FVTPL sale, the price less the carrying amount is investment income; the accumulated fair-value gains are not moved to investment income (current standards).",
  "fairValueInvestment.assumption.retainedEarnings":
    "Retained earnings are not split into surplus reserve and undistributed profit (a teaching simplification).",
  "fairValueInvestment.assumption.scope":
    "No income tax and no impairment (equity instruments are not impaired).",
  "fairValueInvestment.buyBlock": "Purchase",
  "fairValueInvestment.holdBlock": "Holding",
  "fairValueInvestment.sellBlock": "Sale",
  "fairValueInvestment.field.purchasePrice": "Purchase price (without costs)",
  "fairValueInvestment.field.transactionCosts": "Transaction costs",
  "fairValueInvestment.field.fairValue": "Fair value at end of period {period}",
  "fairValueInvestment.field.dividends": "Total cash dividends while held",
  "fairValueInvestment.field.disposalPrice": "Sale price",
  "fairValueInvestment.addPeriod": "Add a period",
  "fairValueInvestment.removePeriod": "Remove the last period",
  "fairValueInvestment.noFairValues": "Sold in the period of purchase: no closing fair value.",
  "fairValueInvestment.periodCount":
    "{count} closing fair values (at most {max}); sold in period {sale}.",
  "fairValueInvestment.sample": "Fill in teaching sample FA-17",
  "fairValueInvestment.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "fairValueInvestment.issue.too_small": "Must be at least {min}.",
  "fairValueInvestment.issue.too_large": "Must be at most {max}.",
  "fairValueInvestment.issue.count_mismatch": "At most {max} closing fair values.",
  "fairValueInvestment.incomplete": "Fill in every input to see the results.",
  "fairValueInvestment.fixFields": "Some fields need correcting; see the notes below them.",
  "fairValueInvestment.explain": "Explain both treatments",
  "fairValueInvestment.explainBlocked": "AI interprets complete, valid inputs only.",
  "fairValueInvestment.results": "Results",
  "fairValueInvestment.fvtplTitle": "At fair value through profit or loss (FVTPL)",
  "fairValueInvestment.fvociTitle": "Equity instrument designated at FVOCI",
  "fairValueInvestment.stage.initial": "Initial recognition",
  "fairValueInvestment.stage.change": "Fair-value changes and where they go",
  "fairValueInvestment.stage.dividends": "Dividends",
  "fairValueInvestment.stage.disposal": "Disposal",
  "fairValueInvestment.stage.total": "Totals",
  "fairValueInvestment.fvtpl.initialAmount": "Initial amount (price)",
  "fairValueInvestment.fvtpl.transactionCostExpense":
    "Transaction costs (investment income, reduce profit)",
  "fairValueInvestment.fvtpl.fairValueChangeTotal": "Fair-value changes (to profit or loss)",
  "fairValueInvestment.fvtpl.dividendIncome": "Cash dividends (investment income)",
  "fairValueInvestment.fvtpl.disposalGain": "Gain on sale (investment income)",
  "fairValueInvestment.fvtpl.investmentIncomeTotal": "Total investment income",
  "fairValueInvestment.fvtpl.profitOrLoss": "Profit or loss (FVTPL)",
  "fairValueInvestment.fvoci.initialAmount": "Initial amount (price + costs)",
  "fairValueInvestment.fvoci.ociTotal": "Accumulated OCI (to other comprehensive income)",
  "fairValueInvestment.fvoci.dividendIncome": "Cash dividends (investment income)",
  "fairValueInvestment.fvoci.disposalDifference": "Difference on sale (to retained earnings)",
  "fairValueInvestment.fvoci.ociTransferred": "OCI transferred",
  "fairValueInvestment.fvoci.retainedEarnings": "Total to retained earnings",
  "fairValueInvestment.fvoci.profitOrLoss": "Profit or loss (FVOCI equity)",
  "fairValueInvestment.difference": "Difference in profit or loss",
  "fairValueInvestment.differenceNote":
    "The difference = what FVOCI moves to retained earnings: the same money, one side through profit or loss, the other around it into retained earnings.",
  "fairValueInvestment.scheduleTable": "Closing fair values and changes",
  "fairValueInvestment.column.period": "Period",
  "fairValueInvestment.column.fairValue": "Fair value",
  "fairValueInvestment.column.fvtplChange": "FVTPL change (profit or loss)",
  "fairValueInvestment.column.fvociChange": "FVOCI change (OCI)",
  "fairValueInvestment.column.accumulatedOci": "FVOCI accumulated OCI",
  "fairValueInvestment.scheduleNote":
    "In period 1 the columns differ by the transaction costs, which FVOCI puts into cost; later changes are equal.",
  "fairValueInvestment.journal": "Journal preview",
  "fairValueInvestment.fvtplJournal": "FVTPL entries (not posted)",
  "fairValueInvestment.fvociJournal": "FVOCI equity entries (not posted)",
  "fairValueInvestment.column.step": "Step",
  "fairValueInvestment.column.account": "Account",
  "fairValueInvestment.column.debit": "Debit",
  "fairValueInvestment.column.credit": "Credit",
  "fairValueInvestment.step.initialRecognition": "Initial recognition",
  "fairValueInvestment.step.firstFairValueChange": "Period 1 fair-value change",
  "fairValueInvestment.step.dividends": "Cash dividends",
  "fairValueInvestment.step.disposal": "Sale",
  "fairValueInvestment.step.ociTransfer": "OCI to retained earnings",
  "fairValueInvestment.account.tradingAssetCost": "Trading financial assets — cost",
  "fairValueInvestment.account.tradingAssetFairValueChange":
    "Trading financial assets — fair-value change",
  "fairValueInvestment.account.fairValueChangeGain": "Gains on fair-value changes",
  "fairValueInvestment.account.investmentIncome": "Investment income",
  "fairValueInvestment.account.bank": "Bank",
  "fairValueInvestment.account.fvociEquityCost": "Other equity instrument investments — cost",
  "fairValueInvestment.account.fvociEquityFairValueChange":
    "Other equity instrument investments — fair-value change",
  "fairValueInvestment.account.otherComprehensiveIncome": "Other comprehensive income",
  "fairValueInvestment.account.retainedEarnings": "Retained earnings",
  "fairValueInvestment.previewOnly":
    "Preview only, not posted; zero lines and entries are omitted.",
  "fairValueInvestment.otherPeriods":
    "Later periods' entries follow the same pattern; see the table above.",
  "fairValueInvestment.principlesTitle": "Accounting principles",
  "fairValueInvestment.principlesDesignation":
    "FVOCI equity is an irrevocable designation at initial recognition: once designated, it cannot be moved back to FVTPL.",
  "fairValueInvestment.principlesImpairment":
    "Equity instruments are not impaired: a fall in fair value goes to other comprehensive income only.",
  "fairValueInvestment.principlesDebtContrast":
    "The opposite of FIN-2's debt instruments: a debt investment at FVOCI moves its accumulated amount to investment income on sale; this equity instrument moves it to retained earnings.",
} as const;

export type FairValueInvestmentKey = keyof typeof fairValueInvestmentEn;
