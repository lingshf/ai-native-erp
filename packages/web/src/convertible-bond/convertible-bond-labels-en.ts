// FAMA-85 (D1327): the convertible-bond page's English text, downloaded with its lazy chunk.
// The Chinese text is convertible-bond-labels.ts; the entry adds only `shell.convertibleBond`.
export const convertibleBondEn = {
  "cvb.title": "Convertible bond financing",
  "cvb.description":
    "Follow the investor's cash flows to find the straight-bond, conversion and floor values at each year end, whether the investor converts at the call year, and the pre-tax cost of financing against the straight-bond rate and the pre-tax cost of equity. Check every figure by hand.",
  "cvb.noJournal":
    "Calculated in your browser only: nothing is read from the company's books and no journal is created.",
  "cvb.privacy":
    "Sent to AI: the bond's terms, the conversion and call terms, the straight-bond rate, the tax rate and the cost of equity, and this page's results. No company name, ledger balances, journals, register data or sample id.",
  "cvb.teachingTitle": "Teaching tip",
  "cvb.teachingSummary":
    "Investors buy a convertible bond only if its pre-tax cost is above the straight-bond rate, and the issuer issues it only if that cost is below the pre-tax cost of equity.",
  "cvb.inputs": "Inputs",
  "cvb.assume.scope":
    "This page follows the investor's cash flows: a coupon at each year end, then at the call year the larger of the conversion value and the call price.",
  "cvb.assume.units":
    "Enter rates as percentages (“10%” is 10), amounts per bond, and the term, conversion ratio and call year as whole numbers.",
  "cvb.faceValue": "Face value per bond",
  "cvb.issuePrice": "Issue price per bond",
  "cvb.couponRate": "Coupon rate (%)",
  "cvb.term": "Term (years)",
  "cvb.conversionRatio": "Conversion ratio (shares per bond)",
  "cvb.sharePrice": "Current share price",
  "cvb.growthRate": "Share price growth a year (%)",
  "cvb.callYear": "Call at the end of year",
  "cvb.callPrice": "Call price per bond",
  "cvb.straightRate": "Straight-bond market rate (%)",
  "cvb.taxRate": "Income tax rate (%)",
  "cvb.equityCost": "Cost of equity (%)",
  "cvb.sample": "Load teaching sample MA-39",
  "cvb.explain": "Interpret the convertible bond financing",
  "cvb.pending": "Interpreting.",
  "cvb.outOfScope": "Outside this page; change the inputs first",
  "cvb.fixField": "Fix “{field}” first.",
  "cvb.missingField": "“{field}” is missing; fill in every input to see the result.",
  "cvb.stale": "Inputs changed; interpret again",
  "cvb.issue.required": "Enter a value.",
  "cvb.issue.invalid": "Enter a number with at most 2 decimal places and 20 characters.",
  "cvb.issue.whole": "Enter a whole number of at most 20 characters.",
  "cvb.issue.range": "Must be between {min} and {max}.",
  "cvb.rule.call_after_term": "The call year is after the term; change the inputs",
  "cvb.rule.range_empty":
    "The pre-tax cost of equity is not above the straight-bond rate, so there is no acceptable range; change the inputs",
  "cvb.rule.irr_not_positive":
    "The investor's cash flows total no more than the issue price, so the pre-tax cost is not positive; change the inputs",
  "cvb.rule.irr_out_of_range":
    "The pre-tax cost is above 1,000%, outside this page; change the inputs",
  "cvb.results": "Results",
  "cvb.years": "Values at each year end",
  "cvb.yearEnd": "Year end",
  "cvb.straightValue": "Straight-bond value",
  "cvb.conversionValue": "Conversion value",
  "cvb.floorValue": "Floor value",
  "cvb.financing": "Financing cost",
  "cvb.item": "Item",
  "cvb.value": "Value",
  "cvb.row.coupon": "Annual coupon",
  "cvb.row.investorReceives": "Investor receives at the call year",
  "cvb.row.preTaxCost": "Pre-tax cost of financing (%)",
  "cvb.row.preTaxEquityCost": "Pre-tax cost of equity (%)",
  "cvb.simplified": "Teaching simplifications:",
  "cvb.simplified.timing":
    "Interest is paid once at each year end; at the end of year k the issuer calls the bond at the call price and the investor takes the larger of converting and the call price, with no cash flows after that; issue costs and early conversion are left out.",
  "cvb.simplified.growth":
    "The share price grows at a fixed yearly rate: the price at the end of year t = the current price × (1 + g)^t.",
  "cvb.simplified.tie":
    "When the conversion value is not above the call price the investor takes the call price (a tie takes the call price too).",
  "cvb.simplified.floor":
    "The straight-bond value discounts the remaining coupons and the face value at the straight-bond market rate; the floor value is the larger of the straight-bond value and the conversion value.",
  "cvb.simplified.rounding":
    "The pre-tax cost is the internal rate of return of the investor's cash flows, shown to 0.01%; the acceptable range compares exact values, so a cost that shows the same as the straight-bond rate or the pre-tax cost of equity may still fall inside or outside the range.",
  "cvb.simplified.equity": "Pre-tax cost of equity = cost of equity ÷ (1 − income tax rate).",
  "cvb.simplified.left":
    "The liability and equity components are not split and no journal is made (the issuer's accounting is FA-19), and diluted earnings per share are left out (see FA-23).",
} as const;

export type ConvertibleBondKey = keyof typeof convertibleBondEn;
