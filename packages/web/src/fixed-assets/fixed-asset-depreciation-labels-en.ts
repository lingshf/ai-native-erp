// FAMA-38 (D1086): the depreciation methods page's English text, downloaded with its lazy chunk.
// The Chinese text is fixed-asset-depreciation-labels.ts; the entry adds only
// `shell.fixedAssetDepreciation`.
export const fixedAssetDepreciationEn = {
  "depreciation.title": "Depreciation methods",
  "depreciation.description":
    "All three methods depreciate the same total, cost less residual value; they differ only in how the years share it. Straight line is roughly equal by year. The sum of the years' digits weighs the remaining years, so the weights fall (rounded to the cent, shown amounts may reflect rounding and need not fall). Double declining charges the opening carrying amount × 2 / life in the early years (it may reach the cap and then charge 0), and the remaining at most two years share the rest evenly; with a long life the last year can jump, even above year 1.",
  "depreciation.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "depreciation.teachingTitle": "Teaching tip",
  "depreciation.teachingFormulas":
    'Let D = cost − residual value and n the life in years. Straight line: the running total for year k is D × k / n, rounded. Sum of the years\' digits: the denominator n(n+1)/2 stays fixed, the numerator is the years remaining, running totals rounded to the cent. Double declining: early years charge the opening carrying amount × 2 / n without deducting the residual value, never below it; the final at most two years share "opening carrying amount − residual value" evenly.',
  "depreciation.teachingSummary":
    "The total stays the same; only the split by year differs. The sum-of-the-years'-digits weights fall, but shown amounts reflect rounding. Double declining splits the rest over at most two final years; if some remains to depreciate at the switch, those years can jump above the years before.",
  "depreciation.principlesTitle": "Accounting principles",
  "depreciation.inputs": "Inputs",
  "depreciation.assumptionsTitle": "Assumptions:",
  "depreciation.assumption.timing": "Acquired at the start of a year; whole years only.",
  "depreciation.assumption.scope": "No impairment, improvement or disposal.",
  "depreciation.assumption.fixed": "Residual value and useful life do not change.",
  "depreciation.block.asset": "Asset",
  "depreciation.block.method": "Method",
  "depreciation.field.cost": "Cost",
  "depreciation.field.residualValue": "Residual value",
  "depreciation.field.usefulLifeYears": "Useful life (years)",
  "depreciation.method.straightLine": "Straight line",
  "depreciation.method.doubleDeclining": "Double declining",
  "depreciation.method.sumOfYears": "Sum of the years' digits",
  "depreciation.sample": "Fill in teaching sample FA-20",
  "depreciation.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "depreciation.issue.invalid_integer": "Enter a whole number.",
  "depreciation.issue.too_small": "Must be at least {min}.",
  "depreciation.issue.too_large": "Must be at most {max}.",
  "depreciation.issue.invalid_method": "Choose a depreciation method.",
  "depreciation.issue.belowCost": "Must be less than the cost.",
  "depreciation.incomplete": "Fill in every input to see the results.",
  "depreciation.fixFields": "Fix the marked fields first.",
  "depreciation.explain": "Explain this depreciation",
  "depreciation.explainBlocked": "AI explains complete inputs only.",
  "depreciation.results": "Results",
  "depreciation.measure.depreciableAmount": "Depreciable amount (cost − residual value)",
  "depreciation.measure.firstYear": "Year 1 depreciation ({method})",
  "depreciation.measure.switchYear": "Switch year",
  "depreciation.switchFrom": "Shared evenly from year {year}",
  "depreciation.section.comparison": "The three methods compared",
  "depreciation.comparisonTable": "Depreciation by year, three methods",
  "depreciation.column.year": "Year",
  "depreciation.total": "Total",
  "depreciation.section.detail": "Detail: {method}",
  "depreciation.detailTable": "{method} by year",
  "depreciation.column.opening": "Opening carrying amount",
  "depreciation.column.depreciation": "Depreciation",
  "depreciation.column.accumulated": "Accumulated",
  "depreciation.column.closing": "Closing carrying amount",
  "depreciation.mark.switch": "shared evenly",
  "depreciation.mark.capped": "residual reached",
  "depreciation.rule.straightLine":
    "Straight line rounds the running total, so years may differ by 0.01.",
  "depreciation.rule.sumOfYears":
    "Sum of the years' digits: the weights fall, running totals are rounded, and shown amounts may reflect rounding.",
  "depreciation.rule.doubleDeclining":
    "Double declining charges the opening carrying amount × 2 / life in the early years, without deducting the residual value, and may reach the cap and then charge 0; the remaining at most two years share the opening carrying amount less the residual value evenly.",
  "depreciation.section.entry": "First-year entry",
  "depreciation.entryTable": "Year 1 entry (not posted)",
  "depreciation.column.account": "Account",
  "depreciation.column.debit": "Debit",
  "depreciation.column.credit": "Credit",
  "depreciation.account.administrativeExpenses": "Administrative expenses",
  "depreciation.account.accumulatedDepreciation": "Accumulated depreciation",
  "depreciation.noEntry": "Year 1 depreciation is 0, so there is no entry.",
  "depreciation.previewOnly": "Preview only; nothing is posted.",
} as const;

export type DepreciationKey = keyof typeof fixedAssetDepreciationEn;
