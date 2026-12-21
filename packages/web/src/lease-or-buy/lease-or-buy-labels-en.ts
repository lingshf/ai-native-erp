// FAMA-77 (D1311): the lease-or-buy page's English text, downloaded with its lazy chunk. The
// Chinese text is lease-or-buy-labels.ts; the entry adds only `shell.leaseOrBuy`.
export const leaseOrBuyEn = {
  "lb.title": "Lease or buy",
  "lb.description":
    "Compare buying a piece of equipment with borrowed money and leasing it, from the lessee's side, by the present value of their after-tax cash outflows; check every figure by hand.",
  "lb.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "lb.privacy":
    "Sent to AI: the purchase cost, tax depreciation life, lease term, annual rent, residual proceeds, income tax rate, pre-tax borrowing rate and residual discount rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "lb.teachingTitle": "Teaching tip",
  "lb.teachingSummary":
    "Net advantage of leasing = net cost of buying (PV) − PV of after-tax rent; lease if it is positive. Rent and tax shields use the after-tax borrowing rate; the residual uses the riskier project rate.",
  "lb.inputs": "Inputs",
  "lb.assume.scope":
    "This page takes the lessee's side and compares only the cash flows that differ between borrowing to buy the equipment and leasing it.",
  "lb.group.asset": "Equipment and term",
  "lb.group.cash": "Rent and residual",
  "lb.group.rates": "Tax and discount rates",
  "lb.purchaseCost": "Purchase cost",
  "lb.taxLife": "Tax depreciation life (years)",
  "lb.leaseTerm": "Lease term (years)",
  "lb.annualRent": "Annual rent (paid at year end)",
  "lb.residualProceeds": "Residual proceeds at lease end",
  "lb.taxRate": "Income tax rate (%)",
  "lb.borrowingRate": "Pre-tax borrowing rate (%)",
  "lb.residualRate": "Residual discount rate (%)",
  "lb.sample": "Load teaching sample MA-34",
  "lb.explain": "Interpret the lease-or-buy decision",
  "lb.pending": "Interpreting.",
  "lb.outOfScope": "Outside this page; change the inputs first",
  "lb.fixField": "Fix “{field}” first.",
  "lb.missingField": "“{field}” is missing; fill in every input to see the result.",
  "lb.stale": "Inputs changed; interpret again",
  "lb.issue.required": "Enter a value.",
  "lb.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "lb.issue.invalidWhole": "Enter a whole number of at most 20 characters.",
  "lb.issue.range": "Must be between {min} and {max}.",
  "lb.rule.lease_exceeds_tax_life":
    "The lease term is longer than the tax depreciation life; change the inputs",
  "lb.results": "Results",
  "lb.discount": "Discount factors",
  "lb.buying": "Buying",
  "lb.leasing": "Leasing",
  "lb.item": "Item",
  "lb.value": "Value",
  "lb.signNote": "Negative amounts carry a minus sign.",
  "lb.row.afterTaxBorrowingRate": "After-tax borrowing rate (%)",
  "lb.row.annuityFactor": "Annuity factor (after-tax rate, lease term)",
  "lb.row.discountFactor": "Discount factor (residual rate, lease term)",
  "lb.row.annualDepreciation": "Annual depreciation",
  "lb.row.depreciationTaxShield": "Annual depreciation tax shield",
  "lb.row.pvTaxShields": "PV of tax shields",
  "lb.row.bookValueAtEnd": "Book value at lease end",
  "lb.row.disposalGain": "Gain on disposal",
  "lb.row.gainTax": "Tax on gain (negative = tax saved)",
  "lb.row.afterTaxResidual": "After-tax residual cash flow",
  "lb.row.pvResidual": "PV of residual",
  "lb.row.netCostOfBuying": "Net cost of buying (PV)",
  "lb.row.afterTaxRent": "Annual after-tax rent",
  "lb.row.pvAfterTaxRent": "PV of after-tax rent",
  "lb.row.netAdvantageOfLeasing": "Net advantage of leasing (net cost of buying − PV of rent)",
  "lb.notes": "Teaching simplifications",
  "lb.note.rent": "Rent is paid at the end of each year and is fully deductible before tax.",
  "lb.note.depreciation":
    "The buyer depreciates straight-line over the tax depreciation life, with no tax residual value.",
  "lb.note.residual":
    "At the end of the lease the equipment is sold for the residual proceeds; the difference from its book value at that time is taxed or saves tax at the income tax rate.",
  "lb.note.excluded":
    "Maintenance, insurance and other costs borne alike by buyer and lessee are left out: they do not change the decision.",
  "lb.note.rates":
    "Rent and depreciation tax shields are discounted at the after-tax borrowing rate; the residual cash flow at the residual discount rate (the project's required return).",
  "lb.note.factors":
    "The annuity and discount factors are rounded to 4 decimal places, as in the textbook's tables, before they are used.",
} as const;

export type LeaseOrBuyKey = keyof typeof leaseOrBuyEn;
