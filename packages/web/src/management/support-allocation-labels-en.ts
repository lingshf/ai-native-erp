// FAMA-42 (D1120): the support allocation page's English text, downloaded with its lazy chunk.
// The Chinese text is support-allocation-labels.ts; the entry adds only `shell.supportAllocation`.
export const supportAllocationEn = {
  "support.title": "Support department cost allocation",
  "support.description":
    "Allocate the support departments' costs (maintenance, power, steam…) to the production departments by the direct, step-down and reciprocal methods, side by side for one set of inputs, so you can see why the three differ and check every figure by hand.",
  "support.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "support.privacy":
    "Sent to AI: each support department's cost and service shares, the number of production departments and this page's results. No department names, company name, ledger balances, journals, register data or sample id.",
  "support.teachingTitle": "Teaching tip",
  "support.teachingSummary":
    "The direct method ignores the services support departments give each other; the step-down method follows the input order and leaves out services to departments already allocated; the reciprocal method solves all mutual services exactly. Each method gives the production departments exactly the total support cost.",
  "support.inputs": "Inputs",
  "support.orderNote":
    "The support departments' order is the step-down order; use “Move up” to change it.",
  "support.services": "Support departments (2–3)",
  "support.production": "Production departments (2–3)",
  "support.field.name": "Name (this page only)",
  "support.field.cost": "Cost this period",
  "support.field.share": "{from} → {to} %",
  "support.moveUp": "Move up",
  "support.moveUpLabel": "Move up {code}",
  "support.remove": "Remove {code}",
  "support.addService": "Add support department",
  "support.addProduction": "Add production department",
  "support.sample": "Load teaching sample MA-17",
  "support.issue.required": "Required.",
  "support.issue.invalid_decimal": "Enter a number with at most 2 decimals.",
  "support.issue.too_small": "Must be at least {min}.",
  "support.issue.too_large": "Must be at most {max}.",
  "support.issue.sum_not_100": "{code}'s shares must add up to 100.00 %.",
  "support.issue.production_share_required":
    "{code} must serve at least one production department.",
  "support.results": "Three methods compared",
  "support.explain": "Interpret the three methods",
  "support.incomplete": "Fill in every input to see the results.",
  "support.fixFields": "Fix the inputs first",
  "support.pending": "Interpreting.",
  "support.stale": "Inputs changed; interpret again",
  "support.column.department": "Production department",
  "support.column.direct": "Direct",
  "support.column.stepDown": "Step-down",
  "support.column.reciprocal": "Reciprocal",
  "support.total": "Total",
  "support.identity":
    "Under each method the production departments receive {total} in total, the support departments' total cost.",
  "support.direct.title": "Direct method",
  "support.direct":
    "Each support department's cost is split only by its shares to the production departments; services between support departments are ignored.",
  "support.stepDown.title": "Step-down method",
  "support.stepDown":
    "In the order {order}, each department's pool is its cost plus what earlier steps gave it, split by its shares to the departments after it and to the production departments.",
  "support.stepDown.pool": "{code} pool {pool}",
  "support.stepDown.ignored": "{code}'s {share} % to departments already allocated is left out.",
  "support.reciprocal.title": "Reciprocal method (algebraic)",
  "support.reciprocal":
    "Solves Tᵢ = cᵢ + Σ Tⱼ × sⱼᵢ exactly, then splits the total cost among the production departments, rounding once.",
  "support.reciprocal.totalCost": "{code} total cost {amount}",
  "support.reciprocal.note":
    "Total costs count mutual services more than once, so they are not added up.",
  "support.rounding":
    "Amounts are in cents; the cents left over go one each to the largest remainders, ties in input order.",
} as const;

export type SupportKey = keyof typeof supportAllocationEn;
