// FAMA-39 (D1090): the variable and absorption costing page's English text, downloaded with its
// lazy chunk. The Chinese text is variable-costing-labels.ts; the entry adds only
// `shell.variableCosting`.
export const variableCostingEn = {
  "variableCosting.title": "Variable vs absorption costing",
  "variableCosting.description":
    "The same quantities and costs give two operating profits. Variable costing charges this period's fixed manufacturing overhead in full; absorption costing carries it with the product into inventory. The absorption profit less the variable profit equals, to the cent, the fixed overhead in ending inventory less that in beginning inventory.",
  "variableCosting.noJournal":
    "Calculated in the browser only: it reads nothing from the company's books and creates no journal.",
  "variableCosting.privacy":
    "✦ sends only the nine inputs you typed and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "variableCosting.teachingTitle": "Teaching tip",
  "variableCosting.teachingSummary":
    "Profit difference = fixed overhead in ending inventory − that in beginning inventory. Its sign alone says which profit is higher.",
  "variableCosting.principlesTitle": "Accounting principles",
  "variableCosting.teachingFormulas":
    "Variable costing: operating profit = revenue − variable cost of goods sold − variable selling and administrative − fixed manufacturing overhead − fixed selling and administrative. Absorption costing: cost of goods sold = variable cost of goods sold + fixed manufacturing overhead + fixed overhead in beginning inventory − fixed overhead in ending inventory. Fixed overhead in ending inventory = ending units from beginning inventory × beginning fixed overhead per unit + fixed manufacturing overhead × ending units from this period ÷ units made this period, rounded once.",
  "variableCosting.inputs": "Inputs",
  "variableCosting.assumptionsTitle": "Assumptions:",
  "variableCosting.assumption.fifo":
    "First in, first out: beginning inventory goes out before this period's units.",
  "variableCosting.assumption.beginningCost":
    "Beginning inventory's unit variable production cost equals this period's.",
  "variableCosting.assumption.scope": "One product, one period, no work in process.",
  "variableCosting.block.amounts": "Price and costs",
  "variableCosting.block.units": "Units",
  "variableCosting.field.unitPrice": "Unit price",
  "variableCosting.field.unitVariableProductionCost": "Unit variable production cost",
  "variableCosting.field.fixedManufacturingOverhead": "Fixed manufacturing overhead",
  "variableCosting.field.unitVariableSellingAdmin": "Unit variable selling and admin cost",
  "variableCosting.field.fixedSellingAdmin": "Fixed selling and admin cost",
  "variableCosting.field.beginningUnits": "Beginning units",
  "variableCosting.field.beginningFixedOverheadPerUnit": "Beginning fixed overhead per unit",
  "variableCosting.field.productionUnits": "Units made this period",
  "variableCosting.field.salesUnits": "Units sold this period",
  "variableCosting.sample": "Fill in teaching sample MA-16",
  "variableCosting.issue.invalid_decimal": "Enter a number with at most 2 decimal places.",
  "variableCosting.issue.invalid_integer": "Enter a whole number.",
  "variableCosting.issue.too_small": "Must be at least {min}.",
  "variableCosting.issue.too_large": "Must be at most {max}.",
  "variableCosting.issue.not_applicable": "Must be 0.00 while beginning units are 0.",
  "variableCosting.issue.aboveAvailable": "Must not exceed beginning units plus units made.",
  "variableCosting.incomplete": "Fill in every input to see the results.",
  "variableCosting.fixFields": "Fix the inputs first.",
  "variableCosting.explain": "Explain the profit difference",
  "variableCosting.explainBlocked": "AI explains complete inputs only.",
  "variableCosting.stale": "The results have changed; explain them again.",
  "variableCosting.results": "Results",
  "variableCosting.measure.variableProfit": "Operating profit, variable costing",
  "variableCosting.measure.absorptionProfit": "Operating profit, absorption costing",
  "variableCosting.measure.difference": "Difference (absorption − variable)",
  "variableCosting.direction.absorptionHigher": "Absorption costing profit is higher by {amount}.",
  "variableCosting.direction.variableHigher": "Variable costing profit is higher by {amount}.",
  "variableCosting.direction.equal": "The two profits are equal here: the difference is 0.00.",
  "variableCosting.variableTable": "Variable costing (contribution format)",
  "variableCosting.absorptionTable": "Absorption costing (functional format)",
  "variableCosting.column.item": "Item",
  "variableCosting.column.amount": "Amount",
  "variableCosting.line.revenue": "Revenue",
  "variableCosting.line.variableCostOfGoodsSold": "Variable cost of goods sold",
  "variableCosting.line.variableSellingAdmin": "Variable selling and admin",
  "variableCosting.line.contributionMargin": "Contribution margin",
  "variableCosting.line.fixedManufacturingOverhead": "Fixed manufacturing overhead",
  "variableCosting.line.fixedSellingAdmin": "Fixed selling and admin",
  "variableCosting.line.operatingProfit": "Operating profit",
  "variableCosting.line.costOfGoodsSold": "Cost of goods sold",
  "variableCosting.line.grossProfit": "Gross profit",
  "variableCosting.reconciliationTable": "Where the difference comes from",
  "variableCosting.check.difference": "Absorption profit − variable profit",
  "variableCosting.check.endingFixed": "Fixed overhead in ending inventory",
  "variableCosting.check.beginningFixed": "Fixed overhead in beginning inventory",
  "variableCosting.check.retainedCurrentFixed":
    "This period's fixed overhead kept in ending inventory",
  "variableCosting.check.releasedFixed": "Beginning inventory's fixed overhead released into cost",
  "variableCosting.check.identity":
    "Difference = ending − beginning = kept this period − released, to the cent.",
  "variableCosting.endingUnits":
    "Ending inventory: {units} units ({fromBeginning} from beginning inventory, {fromCurrent} from this period).",
  "variableCosting.unitFixed":
    "This period's fixed overhead per unit: {value} (display only; no calculation uses it).",
} as const;

export type VariableCostingKey = keyof typeof variableCostingEn;
