// FAMA-88 (D1336): the sale-and-leaseback page's English text, downloaded with its lazy chunk.
// The Chinese text is sale-leaseback-labels.ts; the entry adds only `shell.saleLeaseback`.
export const saleLeasebackEn = {
  "slb.title": "Sale and leaseback (seller-lessee)",
  "slb.description":
    "When the seller transfers its own asset and leases it back: by whether the transfer is a sale, the leaseback's present value, the right-of-use asset, the gain recognised and retained, and the journal entry; without a sale the asset stays and the cash is a financial liability. Check every figure by hand.",
  "slb.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "slb.privacy":
    "Sent to AI: whether the transfer is a sale, the asset's carrying amount and fair value, the sale price, the annual rent, the leaseback term and the discount rate, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "slb.teachingTitle": "Teaching tip",
  "slb.teachingSummary":
    "If the transfer is a sale, the right-of-use asset is the share of the carrying amount kept by the leaseback and only the gain on the rights passed to the lessor is recognised; if it is not a sale, the asset stays and the cash received is a financial liability.",
  "slb.inputs": "Inputs",
  "slb.group.transfer": "The transfer",
  "slb.group.leaseback": "The leaseback",
  "slb.transfer": "Is the transfer a sale?",
  "slb.transfer.sale": "Is a sale",
  "slb.transfer.notSale": "Is not a sale",
  "slb.carryingAmount": "Carrying amount of the asset",
  "slb.fairValue": "Fair value of the asset",
  "slb.price": "Sale price",
  "slb.annualRent": "Annual rent (paid at each year-end)",
  "slb.term": "Leaseback term (years)",
  "slb.discountRate": "Discount rate (%)",
  "slb.sample": "Load teaching sample FA-43",
  "slb.explain": "Interpret the sale and leaseback",
  "slb.pending": "Interpreting.",
  "slb.outOfScope": "Outside this page; change the inputs first",
  "slb.fixField": "Fix “{field}” first.",
  "slb.missingField": "“{field}” is missing; fill in every input to see the result.",
  "slb.stale": "Inputs changed; interpret again",
  "slb.issue.required": "Enter a value.",
  "slb.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "slb.issue.range": "Must be between {min} and {max}.",
  "slb.rule.fair_value_below_carrying":
    "Fair value is below the carrying amount, so the asset needs an impairment first, which is outside this page; change the inputs",
  "slb.rule.leaseback_not_positive":
    "The extra financing is at least the lease present value, so the market-terms lease value is not positive, which is outside this page; change the inputs",
  "slb.rule.leaseback_whole_asset":
    "The market-terms lease value is not below fair value, so the seller keeps almost every right, which usually means the transfer is not a sale and is outside this page; change the inputs",
  "slb.results": "Results",
  "slb.item": "Item",
  "slb.amount": "Amount",
  "slb.account": "Account",
  "slb.debit": "Debit",
  "slb.credit": "Credit",
  "slb.leasebackValue": "Leaseback present value",
  "slb.rightOfUse": "Right-of-use asset and gain",
  "slb.journal": "Journal entry",
  "slb.assetKept": "Asset kept",
  "slb.notSaleNote": "No lease present value or right-of-use asset is computed.",
  "slb.row.annuityFactor": "Annuity factor",
  "slb.row.presentValue": "Present value of lease payments",
  "slb.row.lessExtraFinancing": "Less: extra financing (price above fair value)",
  "slb.row.addPrepaidRent": "Add: prepaid rent (price below fair value)",
  "slb.row.marketValue": "Leaseback value at market terms",
  "slb.row.carryingAmount": "Carrying amount of the asset",
  "slb.row.rightOfUseAsset": "Right-of-use asset (carrying amount × leaseback value ÷ fair value)",
  "slb.row.fairValue": "Fair value of the asset",
  "slb.row.lessCarryingAmount": "Less: carrying amount of the asset",
  "slb.row.totalGain": "Total gain on the transfer",
  "slb.row.recognisedGain": "Of which: gain recognised (rights passed to the lessor)",
  "slb.row.retainedGain": "Of which: retained (not recognised)",
  "slb.row.assetKept": "Carrying amount of the asset (still recognised)",
  "slb.row.financialLiability": "Financial liability (price received)",
  "slb.account.cash": "Cash at bank",
  "slb.account.rightOfUseAsset": "Right-of-use asset",
  "slb.account.fixedAsset": "Property, plant and equipment (carrying amount)",
  "slb.account.leaseLiability": "Lease liability",
  "slb.account.extraFinancing": "Long-term payable (extra financing)",
  "slb.account.disposalGain": "Gain on asset disposal",
  "slb.account.financialLiability": "Long-term payable (financial liability)",
  "slb.account.total": "Total",
  "slb.scope": "How this page calculates:",
  "slb.scope.transfer":
    "The seller (lessee) transfers its own asset to the buyer (lessor) and leases it back. Whether the transfer is a sale follows the revenue standard's test of whether control passes; you choose it, this page does not judge it.",
  "slb.scope.notSale":
    "Not a sale: the seller keeps recognising the asset at an unchanged carrying amount, and the price received is a financial liability (long-term payable). No right-of-use asset and no gain on disposal is recognised.",
  "slb.scope.sale": "A sale:",
  "slb.scope.sale.presentValue":
    "Equal rent is paid at each year-end of the term and discounted at the rate, giving the present value of lease payments L. The annuity factor is exact, shown to four places; L uses the exact factor, rounded to the cent, so it may differ from “table factor × rent” by cents to tens of yuan.",
  "slb.scope.sale.offMarket":
    "A price above fair value is extra financing from the lessor, a financial liability; a price below it is prepaid rent, added to the right-of-use asset.",
  "slb.scope.sale.marketValue":
    "This gives the leaseback value at market terms M (L less the difference above, L plus it below, M = L when equal).",
  "slb.scope.sale.rightOfUse":
    "Right-of-use asset = carrying amount × M ÷ fair value, rounded to the cent.",
  "slb.scope.sale.gain":
    "Total gain = fair value − carrying amount; only the part for the rights passed to the lessor is recognised (gain on asset disposal), the rest is kept by the leaseback and not recognised.",
  "slb.scope.sale.leaseLiability":
    "Lease liability: M above fair value, with the extra financing shown as a long-term payable; otherwise L.",
  "slb.scope.rounding":
    "Amounts are in cents; only L and the right-of-use asset are rounded, each half away from zero (amounts are non-negative, so half up). The gain recognised balances the entry, so its debits equal its credits exactly.",
  "slb.scope.initialOnly":
    "Only the initial recognition on the transfer date. Later depreciation of the right-of-use asset, interest on the lease liability and the financial liability's effective-rate amortisation are not on this page.",
  "slb.scope.left":
    "The buyer's (lessor's) accounting, payments in advance, variable lease payments, impairment and income tax are left out.",
} as const;

export type SaleLeasebackKey = keyof typeof saleLeasebackEn;
