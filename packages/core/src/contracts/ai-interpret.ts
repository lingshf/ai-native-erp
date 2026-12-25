import { z } from "zod";
import { companyCodeSchema, periodSchema } from "./master-data.ts";

// AI-04 (D836, D852): `POST /api/v1/ai/interpret`. A subpath export (D814): it stays out of the
// barrel and out of the first screen. Each scope kind is one member; an unknown kind is a 400.
const rowsAndStrings = z.record(
  z.string(),
  z.union([z.string(), z.array(z.record(z.string(), z.string()))]),
);
export const aiInterpretScopeSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("statements"),
    stage: z.enum(["unadjusted", "adjusted", "postClosing"]),
  }),
  z.strictObject({ kind: z.literal("scenario"), sample: z.string().min(1).max(20) }),
  // FAMA-03 (D857): a light shape keeps the CVP contract out of the panel; the server accepts
  // exactly the five well-formed inputs.
  z.strictObject({
    kind: z.literal("cvp"),
    inputs: z.record(z.string().max(40), z.string().max(40)),
  }),
  // AI-05 (D839): light too; the server accepts only a listed category and its currency.
  z.strictObject({
    kind: z.literal("insight"),
    category: z.string().max(40),
    currency: z.string().max(3).optional(),
  }),
  // FAMA-08 (D861): the saved budget against the month's actual; nothing else to choose.
  z.strictObject({ kind: z.literal("budget") }),
  // FAMA-06 (D862): the server checks the code and the 50-column limit.
  z.strictObject({ kind: z.literal("segment"), dimension: z.string().max(32) }),
  // FAMA-07 (D863): light like cvp; the server accepts exactly the nine well-formed inputs.
  z.strictObject({
    kind: z.literal("variance"),
    inputs: z.record(z.string().max(40), z.string().max(40)),
  }),
  // AI-06 (D864): the server checks the item id; an unknown one is the detail endpoint's 404.
  z.strictObject({ kind: z.literal("ageing"), side: z.enum(["AP", "AR"]).optional() }),
  z.strictObject({ kind: z.literal("reconciliation") }),
  z.strictObject({ kind: z.literal("tradeItem"), itemId: z.string().max(36) }),
  // AI-09 (D867): the request's month; the checklist is read on the server.
  z.strictObject({ kind: z.literal("close") }),
  // AI-12 (D893, D894): the month is the tax period; the server checks the run id, an unknown
  // run is the lines endpoint's 404.
  z.strictObject({ kind: z.literal("taxStatement") }),
  z.strictObject({ kind: z.literal("fxRevaluation"), runId: z.string().max(64) }),
  // FAMA-12 (D903): light like cvp, and only inputs: a result beside them is a 400; the server
  // accepts exactly the fourteen fields of contracts/flexible-budget.ts and recomputes.
  z.strictObject({
    kind: z.literal("flexibleBudget"),
    inputs: z.record(z.string().max(40), z.string().max(40)),
  }),
  // FAMA-13 (D904): light like flexibleBudget; the server swaps in contracts/capital-budgeting.ts.
  z.strictObject({
    kind: z.literal("capitalBudget"),
    inputs: z.strictObject({
      initialInvestment: z.string(),
      discountRate: z.string(),
      cashFlows: z.array(z.string()),
    }),
  }),
  // FAMA-15 (D923): light like capitalBudget; the server swaps in contracts/activity-costing.ts.
  z.strictObject({
    kind: z.literal("activityCosting"),
    inputs: z.strictObject({
      products: z.array(z.record(z.string(), z.string())),
      activities: z.array(z.record(z.string(), z.union([z.string(), z.array(z.string())]))),
    }),
  }),
  // FAMA-16 (D935): light like activityCosting; the server swaps in contracts/bank-reconciliation.ts.
  z.strictObject({ kind: z.literal("bankReconciliation"), inputs: rowsAndStrings }),
  // FAMA-17 (D937): nine strings; the server swaps in contracts/process-costing.ts.
  z.strictObject({ kind: z.literal("processCosting"), inputs: z.record(z.string(), z.string()) }),
  // FAMA-18 (D944): buckets and one balance; the server swaps in contracts/bad-debt-allowance.ts.
  z.strictObject({ kind: z.literal("badDebtAllowance"), inputs: rowsAndStrings }),
  // FAMA-19 (D945): eight strings; the server swaps in contracts/special-order.ts.
  z.strictObject({ kind: z.literal("specialOrder"), inputs: z.record(z.string(), z.string()) }),
  // FAMA-20 (D958): movements and three strings; the server swaps in contracts/inventory-costing.ts.
  z.strictObject({ kind: z.literal("inventoryCosting"), inputs: rowsAndStrings }),
  // FAMA-21 (D959): eight strings; the server swaps in contracts/make-or-buy.ts.
  z.strictObject({ kind: z.literal("makeOrBuy"), inputs: z.record(z.string(), z.string()) }),
  // FAMA-22 (D979): items only; the server swaps in contracts/inventory-write-down.ts.
  z.strictObject({ kind: z.literal("inventoryWriteDown"), inputs: rowsAndStrings }),
  // AI-14 (D981): the server checks the journal id; an unknown or draft one is the detail's 404.
  z.strictObject({ kind: z.literal("journalEntry"), journalId: z.string().max(36) }),
  // FAMA-23 (D980): six strings; the server swaps in contracts/keep-or-drop.ts.
  z.strictObject({ kind: z.literal("keepOrDrop"), inputs: z.record(z.string(), z.string()) }),
  // FAMA-24 (D993): products and two strings; the server swaps in contracts/product-mix.ts.
  z.strictObject({ kind: z.literal("productMix"), inputs: rowsAndStrings }),
  // FAMA-25 (D994): eight strings; the server swaps in contracts/profit-appropriation.ts.
  z.strictObject({
    kind: z.literal("profitAppropriation"),
    inputs: z.record(z.string(), z.string()),
  }),
  // AI-15 (D995): light; contracts/ai-interpret-request.ts holds the code and day rules.
  z.strictObject({
    kind: z.literal("inventoryItem"),
    product: z.string().max(60),
    asOf: z.string().max(10).optional(),
  }),
  // FAMA-26 (D1007): six strings; the server swaps in contracts/investment-center.ts.
  z.strictObject({ kind: z.literal("investmentCenter"), inputs: z.record(z.string(), z.string()) }),
  // AI-16 (D1008): light; contracts/ai-interpret-request.ts holds the order code rule.
  z.strictObject({ kind: z.literal("tradeOrder"), orderId: z.string().max(60) }),
  // AI-17 (D1012): light; contracts/ai-interpret-request.ts holds the code rule.
  z.strictObject({ kind: z.literal("tradeQuote"), quoteId: z.string().max(60) }),
  // FAMA-27 (D1017): seven strings; the server swaps in contracts/transfer-pricing.ts.
  z.strictObject({ kind: z.literal("transferPricing"), inputs: z.record(z.string(), z.string()) }),
  // AI-18 (D1021): light; contracts/ai-interpret-request.ts holds the list's filter rules.
  z.strictObject({
    kind: z.literal("tradeInvoiceList"),
    party: z.string().max(60).optional(),
    side: z.enum(["AP", "AR"]).optional(),
    from: z.string().max(10).optional(),
    to: z.string().max(10).optional(),
  }),
  // AI-19 (D1026): light; contracts/ai-interpret-request.ts holds the list's filter rules.
  z.strictObject({
    kind: z.literal("tradeOrderList"),
    party: z.string().max(60).optional(),
    side: z.enum(["AP", "AR"]).optional(),
    from: z.string().max(10).optional(),
    to: z.string().max(10).optional(),
    invoicing: z.enum(["none", "partial", "full"]).optional(),
  }),
  // AI-20 (D1032): the whole quote list; no filter or paging key is accepted.
  z.strictObject({ kind: z.literal("tradeQuoteList") }),
  // FAMA-28 (D1025): rows and four strings; the server swaps in contracts/deferred-tax.ts.
  z.strictObject({ kind: z.literal("deferredTax"), inputs: rowsAndStrings }),
  // AI-21 (D1038): light; contracts/ai-interpret-request.ts holds the document id rule.
  z.strictObject({ kind: z.literal("tradeInvoice"), documentId: z.string().max(36) }),
  // FAMA-29 (D1031): jobs and three strings; the server swaps in contracts/job-costing-schema.ts.
  z.strictObject({ kind: z.literal("jobCosting"), inputs: rowsAndStrings }),
  // FAMA-30 (D1042): six strings; the server swaps in contracts/equity-method-schema.ts.
  z.strictObject({ kind: z.literal("equityMethod"), inputs: z.record(z.string(), z.string()) }),
  // FAMA-31 (D1046): nine strings; the server swaps in contracts/consolidation-elimination-schema.ts.
  z.strictObject({
    kind: z.literal("consolidationElimination"),
    inputs: z.record(z.string(), z.string()),
  }),
  // FAMA-32 (D1047): five strings; the server swaps in contracts/lease-liability-schema.ts.
  z.strictObject({ kind: z.literal("leaseLiability"), inputs: z.record(z.string(), z.string()) }),
  // GL-COST-01 (D1051): the preview body; the server swaps in contracts/costing-posting-schema.ts.
  z.strictObject({ kind: z.literal("costingPosting"), inputs: z.record(z.string(), z.unknown()) }),
  // FAMA-33 (D1055): five strings; the server swaps in contracts/debt-investment-schema.ts.
  z.strictObject({ kind: z.literal("debtInvestment"), inputs: z.record(z.string(), z.string()) }),
  // FAMA-34 (D1059): strings and the fair-value array; the server swaps in fvoci-debt-schema.ts.
  z.strictObject({ kind: z.literal("fvociDebt"), inputs: z.record(z.string(), z.unknown()) }),
  // FAMA-35 (D1068): strings and the fair-value array; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("fairValueInvestment"),
    inputs: z.record(z.string(), z.unknown()),
  }),
  // AI-22 (D1067): a recorded cost posting run; contracts/ai-interpret-request.ts holds the id rule.
  z.strictObject({ kind: z.literal("costingRun"), runId: z.string().max(36) }),
  // AI-23 (D1072): a settlement preview; contracts/ai-interpret-request.ts holds the command rule.
  z.strictObject({
    kind: z.literal("tradeSettlement"),
    command: z.record(z.string(), z.unknown()),
    fingerprint: z.string().max(64),
  }),
  // FAMA-36 (D1070): strings and the assessment array; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("expectedCreditLoss"),
    inputs: z.record(z.string(), z.unknown()),
  }),
  // FAMA-37 (D1077): seven strings; the server swaps in its own schema.
  z.strictObject({ kind: z.literal("bondPayable"), inputs: z.record(z.string(), z.unknown()) }),
  // AI-24 (D1079): an adjustment preview; contracts/ai-interpret-request.ts holds the command rule.
  z.strictObject({
    kind: z.literal("tradeAction"),
    command: z.record(z.string(), z.unknown()),
    fingerprint: z.string().max(64),
  }),
  // FAMA-38 (D1086): four strings; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("fixedAssetDepreciation"),
    inputs: z.record(z.string(), z.unknown()),
  }),
  // FAMA-39 (D1090): nine strings; the server swaps in its own schema.
  z.strictObject({ kind: z.literal("variableCosting"), inputs: z.record(z.string(), z.unknown()) }),
  // FAMA-41 (D1103): one contract's input; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("revenueRecognition"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-42 (D1120): MA-17's departments; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("supportAllocation"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-43 (D1129): FA-22's spending and asset; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("intangibleAsset"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-44 (D1130): MA-18's joint products; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("jointProducts"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-46 (D1135): FA-23's earnings per share; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("earningsPerShare"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-47 (D1136): MA-19's four quarters; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("cashBudget"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-48 (D1141): FA-24's provisions; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("provisions"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-49 (D1142): MA-20's demand, costs and days; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("economicOrderQuantity"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-50 (D1149): FA-25's period, borrowings and expenditure; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("borrowingCosts"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-51 (D1166): MA-21's periods and forecast activity; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("highLow"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-53 (D1174): MA-22's products, fixed costs and target; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("salesMix"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-52 (D1173): FA-26's cost, residual value, life and grant; the server swaps in its own schema.
  z.strictObject({
    kind: z.literal("governmentGrant"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-54 (D1183): FA-27's cost, residual value, life and fair values; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("investmentProperty"),
    input: z.record(z.string(), z.unknown()),
  }),
  // AI-25 (D1088): one account's ledger snapshot; contracts/ai-interpret-request.ts holds the rules.
  z.strictObject({
    kind: z.literal("ledgerAccount"),
    account: z.string().max(4),
    stage: z.enum(["unadjusted", "adjusted", "postClosing"]),
    dimension: z.string().max(32).optional(),
    value: z.string().max(40).optional(),
    watermark: z.number(),
    accountRevision: z.number(),
  }),
  // AI-26 (D1092): one stored business event; the scope checks the id is a UUID v4.
  z.strictObject({ kind: z.literal("businessEvent"), eventId: z.string().max(36) }),
  // AI-28 (D1105): one rate version row; contracts/ai-interpret-request.ts holds the rules.
  z.strictObject({
    kind: z.literal("fxRate"),
    type: z.enum(["spot", "closing"]),
    currency: z.string().max(3),
    validFrom: z.string().max(10),
    version: z.number(),
    correctedByShown: z.number().nullable(),
  }),
  // AI-27 (D1104): one account row as the page shows it; ai-interpret-request.ts holds the rules.
  z.strictObject({
    kind: z.literal("chartAccount"),
    code: z.string().max(4),
    revision: z.number(),
  }),
  // AI-29 (D1121): one dimension configuration row; ai-interpret-request.ts holds the rules.
  z.strictObject({
    kind: z.literal("dimensionConfig"),
    configKind: z.enum(["dimension", "value", "defaults", "derivation", "structure", "balance"]),
    code: z.string().max(40),
    dimension: z.string().max(32).optional(),
    revision: z.number(),
  }),
  // AI-31 (D1167): one /trade master-data row; ai-interpret-request.ts holds the rules.
  z.strictObject({
    kind: z.literal("tradeConfig"),
    configKind: z.enum(["tradeParty", "tradeProduct", "tradeProfile", "tradeTerms", "taxCode"]),
    code: z.string().max(60),
    revision: z.number(),
  }),
  // FG27-A (D1185): the page's committed forecast; ai-interpret-request.ts holds the rules.
  z.strictObject({
    kind: z.literal("cashForecast"),
    weeks: z.number(),
    arDelay: z.number(),
    apDelay: z.number(),
    overdue: z.enum(["firstWeek", "exclude"]),
    snapshot: z.string().max(64),
  }),
  // FAMA-55 (D1192): FA-28's goodwill, group values and assets; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("assetGroupImpairment"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FG26-C (§10): one statement; ai-interpret-request.ts holds the id rule.
  z.strictObject({ kind: z.literal("bankStatement"), statementId: z.string().max(36) }),
  // FAMA-56 (D1195): MA-23's ten cost-of-capital inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("costOfCapital"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FG32-A (§10): one schedule; ai-interpret-request.ts holds the id rule.
  z.strictObject({ kind: z.literal("deferralSchedule"), scheduleId: z.string().max(36) }),
  // FAMA-57 (D1213): MA-24's eight economic value added inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("economicValueAdded"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-58 (D1217): FA-29's nine share-based payment inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("shareBasedPayment"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-59 (D1225): FA-30's debt restructuring inputs by method; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("debtRestructuring"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-60 (D1232): MA-25's credit policy inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("creditPolicy"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-61 (D1233): MA-26's optimal cash balance inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("optimalCashBalance"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-62 (D1240): FA-31's exchange inputs by boot direction; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("nonmonetaryExchange"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-63 (D1251): FA-32's nine translation inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("fxStatementTranslation"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-64 (D1256): FA-33's seven held-for-sale inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("heldForSale"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-65 (D1258): MA-27's eight financial-leverage inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("financialLeverage"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-66 (D1261): FA-34's five subsequent-events inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("subsequentEvents"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-67 (D1263): FA-35's five error-correction inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("errorCorrection"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-68 (D1265): MA-28's four dividend-policy inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("dividendPolicy"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-69 (D1271): FA-36's six accounting-policy-change inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("accountingPolicyChange"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-70 (D1278): MA-29's seven funding-need-forecast inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("fundingNeedForecast"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-71 (D1285): MA-30's five bond valuation inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("bondValuation"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-72 (D1290): MA-31's four stock valuation inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("stockValuation"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-73 (D1299): MA-32's six enterprise valuation inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("enterpriseValuation"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-76 (D1310): MA-33's nine product pricing inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("productPricing"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-75 (D1309): FA-38's five lessor lease inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("lessorLease"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-77 (D1311): MA-34's eight lease-or-buy inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("leaseOrBuy"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-78 (D1312): MA-35's five option valuation inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("optionValuation"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-79 (D1315): FA-39's six business combination inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("businessCombination"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-80 (D1316): MA-36's five sustainable growth inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("sustainableGrowth"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-81 (D1319): MA-37's five short-term financing inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("shortTermFinancing"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-82 (D1321): FA-40's seven fair value inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("fairValueMeasurement"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-83 (D1322): MA-38's six portfolio inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("portfolioRisk"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-84 (D1326): FA-41's eight defined benefit plan inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("definedBenefitPlan"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-85 (D1327): MA-39's twelve convertible bond inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("convertibleBond"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-86 (D1331): FA-42's ten cost-to-equity-method inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("equityMethodTransition"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-87 (D1332): MA-40's eight project sensitivity inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("projectSensitivity"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-88 (D1336): FA-43's seven sale-and-leaseback inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("saleLeaseback"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-89 (D1337): MA-41's ten managerial statement inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("managerialStatementAnalysis"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-90 (D1340): FA-44's nine variable-consideration inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("variableConsideration"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-91 (D1341): MA-42's six working capital financing inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("workingCapitalFinancing"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-92 (D1347): FA-45's eight loyalty-points inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("customerLoyaltyPoints"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-93 (D1348): MA-43's thirteen safety stock inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("safetyStock"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-94 (D1352): FA-46's six right-of-return inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("salesWithRightOfReturn"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-95 (D1353): MA-44's eight gradual supply and make-or-buy inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("gradualSupply"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-96 (D1361): FA-47's eight contract cost inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("contractCosts"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-97 (D1362): MA-45's seven unequal-life project inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("unequalLifeProjects"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-98 (D1364): FA-48's four significant financing inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("significantFinancing"),
    input: z.record(z.string(), z.unknown()),
  }),
  // FAMA-99 (D1365): MA-46's thirteen capital structure inputs; the server swaps in its schema.
  z.strictObject({
    kind: z.literal("capitalStructure"),
    input: z.record(z.string(), z.unknown()),
  }),
]);
export const aiInterpretRequestSchema = z.strictObject({
  company: companyCodeSchema,
  month: periodSchema.shape.month,
  scope: aiInterpretScopeSchema,
  question: z.string().trim().max(500).optional(),
  teaching: z.boolean(),
  language: z.enum(["zh", "en"]),
});
export const aiInterpretResultSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("answer"), text: z.string().min(1).max(1200) }),
  z.strictObject({
    status: z.literal("invalid"),
    issues: z
      .array(
        z.strictObject({ path: z.array(z.string().max(60)).max(8), code: z.string().max(100) }),
      )
      .min(1)
      .max(10),
  }),
]);
export type AiInterpretRequestDto = z.infer<typeof aiInterpretRequestSchema>;
export type AiInterpretResultDto = z.infer<typeof aiInterpretResultSchema>;
