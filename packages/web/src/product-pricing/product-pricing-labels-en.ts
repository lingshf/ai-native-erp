// FAMA-76 (D1310): the product-pricing page's English text, downloaded with its lazy chunk. The
// Chinese text is product-pricing-labels.ts; the entry adds only `shell.productPricing`.
export const productPricingEn = {
  "pp.title": "Product pricing",
  "pp.results": "Results",
  "pp.description":
    "Three pricing references for one product: full-cost-plus, variable-cost-plus and target costing. Check every figure by hand.",
  "pp.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "pp.privacy":
    "Sent to AI: the unit direct materials, direct labour and variable overhead, the total fixed overhead, the units produced, the two markups, the target price and target margin, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "pp.teachingTitle": "Teaching tip",
  "pp.teachingSummary":
    "Cost-plus pricing starts from the cost and adds a profit; target costing starts from the market price and deducts the target profit to find the cost allowed.",
  "pp.inputs": "Inputs",
  "pp.assume.scope":
    "Three pricing references for one product: full-cost-plus, variable-cost-plus and target costing. Only the unit manufacturing cost is used; selling and administrative costs are not in the unit cost and are covered by the full-cost markup.",
  "pp.assume.cost":
    "Unit variable cost VMC = unit direct materials + unit direct labour + unit variable overhead; unit fixed overhead = total fixed overhead ÷ units produced; unit manufacturing cost UMC = VMC + unit fixed overhead (absorption costing).",
  "pp.assume.markup":
    "Full-cost-plus price P1 = UMC × (1 + full-cost markup); variable-cost-plus price P2 = VMC × (1 + variable-cost markup).",
  "pp.assume.target":
    "Target cost TC = target price − unit target profit, where unit target profit = target price × target profit margin (on the selling price); cost gap = UMC − TC, and a positive gap is the cost to cut.",
  "pp.assume.excluded":
    "This page does not judge which price is right and does not recommend a selling price.",
  "pp.group.unitCost": "Unit cost",
  "pp.group.costPlus": "Cost-plus",
  "pp.group.targetCosting": "Target costing",
  "pp.directMaterials": "Unit direct materials",
  "pp.directLabour": "Unit direct labour",
  "pp.variableOverhead": "Unit variable overhead",
  "pp.fixedOverhead": "Total fixed overhead",
  "pp.quantity": "Units produced",
  "pp.fullCostMarkup": "Full-cost markup (%)",
  "pp.variableCostMarkup": "Variable-cost markup (%)",
  "pp.targetPrice": "Target price",
  "pp.targetMargin": "Target profit margin (%)",
  "pp.sample": "Load teaching sample MA-33",
  "pp.explain": "Interpret the product pricing",
  "pp.pending": "Interpreting.",
  "pp.fixField": "Fix “{field}” first.",
  "pp.missingField": "“{field}” is missing; fill in every input to see the result.",
  "pp.stale": "Inputs changed; interpret again",
  "pp.issue.required": "Enter a value.",
  "pp.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "pp.issue.invalidWhole": "Enter a whole number of at most 20 characters.",
  "pp.issue.range": "Must be between {min} and {max}.",
  "pp.costPlus": "Cost-plus pricing",
  "pp.targetCosting": "Target costing",
  "pp.item": "Item",
  "pp.amount": "Amount",
  "pp.signNote": "Negative amounts carry a minus sign.",
  "pp.row.unitVariableCost": "Unit variable cost",
  "pp.row.unitFixedOverhead": "Unit fixed overhead",
  "pp.row.unitManufacturingCost": "Unit manufacturing cost",
  "pp.row.fullCostPlusPrice": "Full-cost-plus price",
  "pp.row.variableCostPlusPrice": "Variable-cost-plus price",
  "pp.row.targetPrice": "Target price",
  "pp.row.unitTargetProfit": "Less: unit target profit",
  "pp.row.targetCost": "Target cost",
  "pp.row.costGap": "Cost gap (unit manufacturing cost − target cost)",
  "pp.simplified":
    "Selling and administrative costs are not counted in the unit cost — a teaching simplification: the variable-cost-plus base is also only the unit variable manufacturing cost, without variable selling and administrative costs (textbooks sometimes include them).",
} as const;

export type ProductPricingKey = keyof typeof productPricingEn;
