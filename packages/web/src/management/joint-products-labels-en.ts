// FAMA-44 (D1130): the joint products page's English text, downloaded with its lazy chunk. The
// Chinese text is joint-products-labels.ts; the entry adds only `shell.jointProducts`.
export const jointProductsEn = {
  "joint.title": "Joint product costing",
  "joint.description":
    "One material and one process yield several main products at the split-off point. Split the joint cost by physical units, sales value at split-off and net realisable value side by side, and decide for each product whether to sell at split-off or process further; check every figure by hand.",
  "joint.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "joint.privacy":
    "Sent to AI: the joint cost, each product's quantity, prices and further processing data, and this page's results. No product names, company name, ledger balances, journals, register data or sample id.",
  "joint.teachingTitle": "Teaching tip",
  "joint.teachingSummary":
    "The three methods split the same joint cost by different weights, so they give different amounts, each adding up to the joint cost. Whether to process further depends only on the increment: revenue after processing less the further cost and the sales value at split-off. The joint cost is sunk, so it is irrelevant to that decision whichever method splits it.",
  "joint.inputs": "Inputs",
  "joint.jointCost": "Joint cost",
  "joint.products": "Joint products (2–3)",
  "joint.furtherNote":
    "Fill in both further-processing fields or neither; processing keeps the quantity.",
  "joint.field.name": "Name (this page only)",
  "joint.field.quantity": "Quantity at split-off",
  "joint.field.splitPrice": "Unit price at split-off",
  "joint.field.furtherCost": "Further processing cost",
  "joint.field.finalPrice": "Unit price after processing",
  "joint.remove": "Remove {code}",
  "joint.add": "Add joint product",
  "joint.sample": "Load teaching sample MA-18",
  "joint.issue.required": "Required.",
  "joint.issue.invalid_decimal": "Enter a number with at most 2 decimals.",
  "joint.issue.too_large": "Must be at most {max}.",
  "joint.issue.out_of_range": "Must be from {min} to {max}.",
  "joint.issue.quantity": "Must be a whole number from {min} to {max}.",
  "joint.issue.further_incomplete":
    "Fill in both the further processing cost and the price after processing, or neither.",
  "joint.issue.nrv_not_positive":
    "{code}'s net realisable value (quantity × price after processing − further cost) must be above 0.",
  "joint.results": "Three methods compared",
  "joint.explain": "Interpret joint cost allocation and processing decisions",
  "joint.incomplete": "Fill in every input to see the results.",
  "joint.fixFields": "Fix the inputs first",
  "joint.pending": "Interpreting.",
  "joint.stale": "Inputs changed; interpret again",
  "joint.column.product": "Product",
  "joint.column.physical": "Physical units",
  "joint.column.salesValue": "Sales value",
  "joint.column.netRealisable": "Net realisable value",
  "joint.total": "Total",
  "joint.identity": "Under each method the products receive {total} in total, the joint cost.",
  "joint.unitCosts": "Cost per unit",
  "joint.unitNote": "Each method's amount ÷ the quantity, rounded to the cent; for display only.",
  "joint.decisions": "Sell or process further",
  "joint.column.nrv": "Net realisable value",
  "joint.column.splitValue": "Sales value at split-off",
  "joint.column.increment": "Increment",
  "joint.column.choice": "Decision",
  "joint.choice.process": "Process further",
  "joint.choice.sell": "Sell at split-off",
  "joint.choice.indifferent": "No difference",
  "joint.noDecision": "No product has further processing data, so there is no decision.",
  "joint.irrelevant":
    "Increment = net realisable value − sales value at split-off. Processing or not does not change the joint cost, so it is irrelevant to the decision.",
  "joint.methods": "How each method splits the joint cost",
  "joint.method.physical": "Physical units: by each product's quantity at split-off.",
  "joint.method.salesValue": "Sales value at split-off: by quantity × unit price at split-off.",
  "joint.method.netRealisable":
    "Net realisable value: by quantity × price after processing − further cost; a product not processed uses its sales value.",
  "joint.rounding":
    "Amounts are in cents; the cents left over go one each to the largest remainders, ties in input order.",
} as const;

export type JointKey = keyof typeof jointProductsEn;
