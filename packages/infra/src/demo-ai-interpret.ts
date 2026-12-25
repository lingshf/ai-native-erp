import type { AiInterpretContext } from "@erp/core/application";
import { demoBudgetInterpret } from "./demo-ai-budget-interpret.ts";
import { demoCvp } from "./demo-ai-cvp.ts";
import { demoTradeAnswer } from "./demo-ai-trade.ts";
import { demoVariance } from "./demo-ai-variance.ts";
import { demoFlexibleBudget } from "./demo-ai-flexible-budget.ts";
import { demoCapitalBudget } from "./demo-ai-capital-budget.ts";
import { demoActivityCosting } from "./demo-ai-activity-costing.ts";
import { demoBankReconciliation } from "./demo-ai-bank-reconciliation.ts";
import { demoProcessCosting } from "./demo-ai-process-costing.ts";
import { demoBadDebtAllowance } from "./demo-ai-bad-debt-allowance.ts";
import { demoSpecialOrder } from "./demo-ai-special-order.ts";
import { demoInventoryCosting } from "./demo-ai-inventory-costing.ts";
import { demoMakeOrBuy } from "./demo-ai-make-or-buy.ts";
import { demoInventoryWriteDown } from "./demo-ai-inventory-write-down.ts";
import { demoJournalEntry } from "./demo-ai-journal-entry.ts";
import { demoInventoryItem } from "./demo-ai-inventory-item.ts";
import { demoTradeOrder } from "./demo-ai-trade-order.ts";
import { demoTradeQuote } from "./demo-ai-trade-quote.ts";
import { demoTradeInvoiceList } from "./demo-ai-trade-invoice-list.ts";
import { demoTradeOrderList } from "./demo-ai-trade-order-list.ts";
import { demoTradeQuoteList } from "./demo-ai-trade-quote-list.ts";
import { demoKeepOrDrop } from "./demo-ai-keep-or-drop.ts";
import { demoProductMix } from "./demo-ai-product-mix.ts";
import { demoProfitAppropriation } from "./demo-ai-profit-appropriation.ts";
import { demoInvestmentCenter } from "./demo-ai-investment-center.ts";
import { demoTransferPricing } from "./demo-ai-transfer-pricing.ts";
import { demoDeferredTax } from "./demo-ai-deferred-tax.ts";
import { demoTradeInvoice } from "./demo-ai-trade-invoice.ts";
import { demoJobCosting } from "./demo-ai-job-costing.ts";
import { demoEquityMethod } from "./demo-ai-equity-method.ts";
import { demoConsolidationElimination } from "./demo-ai-consolidation-elimination.ts";
import { demoLeaseLiability } from "./demo-ai-lease-liability.ts";
import { demoCostingPosting } from "./demo-ai-costing-posting.ts";
import { demoDebtInvestment } from "./demo-ai-debt-investment.ts";
import { demoFvociDebt } from "./demo-ai-fvoci-debt.ts";
import { demoFairValueInvestment } from "./demo-ai-fair-value-investment.ts";
import { demoCostingRun } from "./demo-ai-costing-run.ts";
import { demoTradeSettlement } from "./demo-ai-trade-settlement.ts";
import { demoExpectedCreditLoss } from "./demo-ai-expected-credit-loss.ts";
import { demoBondPayable } from "./demo-ai-bond-payable.ts";
import { demoFixedAssetDepreciation } from "./demo-ai-fixed-asset-depreciation.ts";
import { demoVariableCosting } from "./demo-ai-variable-costing.ts";
import { demoRevenueRecognition } from "./demo-ai-revenue-recognition.ts";
import { demoSupportAllocation } from "./demo-ai-support-allocation.ts";
import { demoIntangibleAsset } from "./demo-ai-intangible-asset.ts";
import { demoJointProducts } from "./demo-ai-joint-products.ts";
import { demoEarningsPerShare } from "./demo-ai-earnings-per-share.ts";
import { demoCashBudget } from "./demo-ai-cash-budget.ts";
import { demoProvisions } from "./demo-ai-provisions.ts";
import { demoEconomicOrderQuantity } from "./demo-ai-economic-order-quantity.ts";
import { demoBorrowingCosts } from "./demo-ai-borrowing-costs.ts";
import { demoHighLow } from "./demo-ai-high-low.ts";
import { demoSalesMix } from "./demo-ai-sales-mix.ts";
import { demoGovernmentGrant } from "./demo-ai-government-grant.ts";
import { demoInvestmentProperty } from "./demo-ai-investment-property.ts";
import { demoTradeAction } from "./demo-ai-trade-action.ts";
import { demoLedgerAccount } from "./demo-ai-ledger-account.ts";
import { demoBusinessEvent } from "./demo-ai-business-event.ts";
import { demoFxRate } from "./demo-ai-fx-rate.ts";
import { demoChartAccount } from "./demo-ai-chart-account.ts";
import { demoDimensionConfig } from "./demo-ai-dimension-config.ts";
import { demoTradeConfig } from "./demo-ai-trade-config.ts";
import { demoCashForecast } from "./demo-ai-cash-forecast.ts";
import { demoAssetGroupImpairment } from "./demo-ai-asset-group-impairment.ts";
import { demoBankStatement } from "./demo-ai-bank-statement.ts";
import { demoCostOfCapital } from "./demo-ai-cost-of-capital.ts";
import { demoEconomicValueAdded } from "./demo-ai-economic-value-added.ts";
import { demoShareBasedPayment } from "./demo-ai-share-based-payment.ts";
import { demoDebtRestructuring } from "./demo-ai-debt-restructuring.ts";
import { demoCreditPolicy } from "./demo-ai-credit-policy.ts";
import { demoOptimalCashBalance } from "./demo-ai-optimal-cash-balance.ts";
import { demoNonmonetaryExchange } from "./demo-ai-nonmonetary-exchange.ts";
import { demoFxStatementTranslation } from "./demo-ai-fx-statement-translation.ts";
import { demoHeldForSale } from "./demo-ai-held-for-sale.ts";
import { demoFinancialLeverage } from "./demo-ai-financial-leverage.ts";
import { demoSubsequentEvents } from "./demo-ai-subsequent-events.ts";
import { demoErrorCorrection } from "./demo-ai-error-correction.ts";
import { demoDividendPolicy } from "./demo-ai-dividend-policy.ts";
import { demoAccountingPolicyChange } from "./demo-ai-accounting-policy-change.ts";
import { demoFundingNeedForecast } from "./demo-ai-funding-need-forecast.ts";
import { demoBondValuation } from "./demo-ai-bond-valuation.ts";
import { demoEnterpriseValuation } from "./demo-ai-enterprise-valuation.ts";
import { demoProductPricing } from "./demo-ai-product-pricing.ts";
import { demoLessorLease } from "./demo-ai-lessor-lease.ts";
import { demoLeaseOrBuy } from "./demo-ai-lease-or-buy.ts";
import { demoOptionValuation } from "./demo-ai-option-valuation.ts";
import { demoBusinessCombination } from "./demo-ai-business-combination.ts";
import { demoSustainableGrowth } from "./demo-ai-sustainable-growth.ts";
import { demoShortTermFinancing } from "./demo-ai-short-term-financing.ts";
import { demoFairValueMeasurement } from "./demo-ai-fair-value-measurement.ts";
import { demoPortfolioRisk } from "./demo-ai-portfolio-risk.ts";
import { demoDefinedBenefitPlan } from "./demo-ai-defined-benefit-plan.ts";
import { demoConvertibleBond } from "./demo-ai-convertible-bond.ts";
import { demoEquityMethodTransition } from "./demo-ai-equity-method-transition.ts";
import { demoProjectSensitivity } from "./demo-ai-project-sensitivity.ts";
import { demoSaleLeaseback } from "./demo-ai-sale-leaseback.ts";
import { demoManagerialStatementAnalysis } from "./demo-ai-managerial-statement-analysis.ts";
import { demoVariableConsideration } from "./demo-ai-variable-consideration.ts";
import { demoWorkingCapitalFinancing } from "./demo-ai-working-capital-financing.ts";
import { demoCustomerLoyaltyPoints } from "./demo-ai-customer-loyalty-points.ts";
import { demoSafetyStock } from "./demo-ai-safety-stock.ts";
import { demoSalesWithRightOfReturn } from "./demo-ai-sales-with-right-of-return.ts";
import { demoGradualSupply } from "./demo-ai-gradual-supply.ts";
import { demoContractCosts } from "./demo-ai-contract-costs.ts";
import { demoUnequalLifeProjects } from "./demo-ai-unequal-life-projects.ts";
import { demoSignificantFinancing } from "./demo-ai-significant-financing.ts";
import { demoCapitalStructure } from "./demo-ai-capital-structure.ts";
import { demoStockValuation } from "./demo-ai-stock-valuation.ts";
import { demoDeferralSchedule } from "./demo-ai-deferral-schedule.ts";
import { demoCloseAnswer } from "./demo-ai-close.ts";
import { demoScenarioAnswer } from "./demo-ai-scenario.ts";
import { demoSegment } from "./demo-ai-segment.ts";
import { demoStatements } from "./demo-ai-statements.ts";
import { demoTaxFxAnswer } from "./demo-ai-tax-fx.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

// SPLIT-S44 (D977): the demo interpretation answers, moved out of demo-ai-scripts.ts.

type DemoInterpretScript = Record<DemoLanguage, { text: string; principles: string }>;
/** FAMA-02b (D842): the fixed demo explanation of a teaching sample. */
const demoScenario: DemoInterpretScript = {
  zh: {
    text: "演示讲解：这是演示模式的固定文字，不是对这个样例的真实分析。样例按顺序记录一个月的业务：每一步都是一张借贷相等的凭证，月末再做调整分录，让收入和费用落在它们所属的月份。把调整后试算的借、贷合计和样例的手算数字对比：相等只说明这两个合计与手算数字一致，不能证明每张凭证都对（同样的金额记到不同科目，合计也可能相同）；不等说明数字有出入，演示 AI 不知道是哪处改动造成的。",
    principles:
      "会计原理：配比原则——当月的费用与当月赚取的收入一起确认；调整分录把预付、应计和折旧分摊到正确的期间，再由结账把损益结转到留存收益。",
  },
  en: {
    text: "Demo explanation: this is fixed demo text, not a real analysis of this sample. The sample records one month of business in order: every step is a journal whose debits equal its credits, and month-end adjusting entries put revenue and expenses in the month they belong to. Compare the adjusted trial debit and credit totals with the sample's hand-calculated figures: equal totals only mean these two totals agree with the hand-calculated figures, not that every journal is right (the same amounts in different accounts can give the same totals); different totals mean the numbers differ, and the demo AI does not know which change caused it.",
    principles:
      "Accounting principles: matching — a month's expenses are recognised with the revenue they helped earn; adjusting entries spread prepayments, accruals and depreciation into the right period, and closing then moves profit into retained earnings.",
  },
};
/** AI-05 (D839): the fixed demo explanation of one home-page attention item. */
const demoInsight: DemoInterpretScript = {
  zh: {
    text: "演示讲解：这是演示模式的固定文字，不是对这一条的真实分析。首页列出的是本月需要处理的事项：逾期的应收要催收，逾期的应付要安排付款，草稿和待转队列要过账或撤回，结账阻塞项清掉后才能结账，零成本库存要核对入库成本，外币敞口说明汇率变动会影响利润。点进链接可以看到明细并在对应页面处理。",
    principles:
      "会计原理：权责发生制与期间配比——本月的业务要在本月入账、核对完毕，结账前的每个未决事项都会影响这个月报表的完整与准确。",
  },
  en: {
    text: "Demo explanation: this is fixed demo text, not a real analysis of this item. The home list shows what needs handling this month: overdue receivables to collect, overdue payables to schedule, drafts and queued events to post or withdraw, close blockers to clear before closing, zero-cost stock to check against its receipt cost, and foreign-currency exposure that exchange-rate moves will turn into gains or losses. Follow the link to see the detail and resolve it on that page.",
    principles:
      "Accounting principles: accrual and period matching — the month's business must be recorded and checked within the month; every open item left before closing affects the completeness and accuracy of that month's statements.",
  },
};
const interpretScripts: Record<string, DemoInterpretScript> = {
  scenario: demoScenario,
  insight: demoInsight,
};
/** The scopes whose demo text quotes the context's own numbers (D863, D892), else the fixed text. */
function scopeScript(context: AiInterpretContext): DemoInterpretScript {
  if (context.scope === "statements") return demoStatements(context);
  if (context.scope === "variance") return demoVariance(context);
  if (context.scope === "cvp") return demoCvp(context);
  if (context.scope === "segment") return demoSegment(context);
  if (context.scope === "budget") return demoBudgetInterpret(context);
  if (context.scope === "flexibleBudget") return demoFlexibleBudget(context);
  if (context.scope === "capitalBudget") return demoCapitalBudget(context);
  if (context.scope === "activityCosting") return demoActivityCosting(context);
  if (context.scope === "bankReconciliation") return demoBankReconciliation(context);
  if (context.scope === "processCosting") return demoProcessCosting(context);
  if (context.scope === "badDebtAllowance") return demoBadDebtAllowance(context);
  if (context.scope === "specialOrder") return demoSpecialOrder(context);
  if (context.scope === "inventoryCosting") return demoInventoryCosting(context);
  if (context.scope === "makeOrBuy") return demoMakeOrBuy(context);
  if (context.scope === "inventoryWriteDown") return demoInventoryWriteDown(context);
  if (context.scope === "journalEntry") return demoJournalEntry(context);
  if (context.scope === "inventoryItem") return demoInventoryItem(context);
  if (context.scope === "tradeOrder") return demoTradeOrder(context);
  if (context.scope === "tradeQuote") return demoTradeQuote(context);
  if (context.scope === "tradeInvoiceList") return demoTradeInvoiceList(context);
  if (context.scope === "tradeOrderList") return demoTradeOrderList(context);
  if (context.scope === "tradeQuoteList") return demoTradeQuoteList(context);
  if (context.scope === "keepOrDrop") return demoKeepOrDrop(context);
  if (context.scope === "productMix") return demoProductMix(context);
  if (context.scope === "profitAppropriation") return demoProfitAppropriation(context);
  if (context.scope === "investmentCenter") return demoInvestmentCenter(context);
  if (context.scope === "transferPricing") return demoTransferPricing(context);
  if (context.scope === "deferredTax") return demoDeferredTax(context);
  if (context.scope === "tradeInvoice") return demoTradeInvoice(context);
  if (context.scope === "jobCosting") return demoJobCosting(context);
  if (context.scope === "equityMethod") return demoEquityMethod(context);
  if (context.scope === "consolidationElimination") return demoConsolidationElimination(context);
  if (context.scope === "leaseLiability") return demoLeaseLiability(context);
  if (context.scope === "costingPosting" && !("refused" in context))
    return demoCostingPosting(context);
  if (context.scope === "debtInvestment") return demoDebtInvestment(context);
  if (context.scope === "fvociDebt") return demoFvociDebt(context);
  if (context.scope === "fairValueInvestment") return demoFairValueInvestment(context);
  if (context.scope === "costingRun") return demoCostingRun(context);
  if (context.scope === "tradeSettlement") return demoTradeSettlement(context);
  if (context.scope === "expectedCreditLoss") return demoExpectedCreditLoss(context);
  if (context.scope === "bondPayable") return demoBondPayable(context);
  if (context.scope === "fixedAssetDepreciation") return demoFixedAssetDepreciation(context);
  if (context.scope === "variableCosting") return demoVariableCosting(context);
  if (context.scope === "revenueRecognition") return demoRevenueRecognition(context);
  if (context.scope === "supportAllocation") return demoSupportAllocation(context);
  if (context.scope === "intangibleAsset") return demoIntangibleAsset(context);
  if (context.scope === "jointProducts") return demoJointProducts(context);
  if (context.scope === "earningsPerShare") return demoEarningsPerShare(context);
  if (context.scope === "cashBudget") return demoCashBudget(context);
  if (context.scope === "provisions") return demoProvisions(context);
  if (context.scope === "economicOrderQuantity") return demoEconomicOrderQuantity(context);
  if (context.scope === "borrowingCosts") return demoBorrowingCosts(context);
  if (context.scope === "highLow") return demoHighLow(context);
  if (context.scope === "salesMix") return demoSalesMix(context);
  if (context.scope === "governmentGrant") return demoGovernmentGrant(context);
  if (context.scope === "investmentProperty") return demoInvestmentProperty(context);
  if (context.scope === "tradeAction") return demoTradeAction(context);
  if (context.scope === "ledgerAccount") return demoLedgerAccount(context);
  if (context.scope === "businessEvent") return demoBusinessEvent(context);
  if (context.scope === "fxRate") return demoFxRate(context);
  if (context.scope === "chartAccount") return demoChartAccount(context);
  if (context.scope === "dimensionConfig") return demoDimensionConfig(context);
  if (context.scope === "tradeConfig") return demoTradeConfig(context);
  if (context.scope === "cashForecast") return demoCashForecast(context);
  if (context.scope === "assetGroupImpairment") return demoAssetGroupImpairment(context);
  if (context.scope === "bankStatement") return demoBankStatement(context);
  if (context.scope === "costOfCapital") return demoCostOfCapital(context);
  if (context.scope === "economicValueAdded") return demoEconomicValueAdded(context);
  if (context.scope === "shareBasedPayment") return demoShareBasedPayment(context);
  if (context.scope === "debtRestructuring") return demoDebtRestructuring(context);
  if (context.scope === "creditPolicy") return demoCreditPolicy(context);
  if (context.scope === "optimalCashBalance") return demoOptimalCashBalance(context);
  if (context.scope === "nonmonetaryExchange") return demoNonmonetaryExchange(context);
  if (context.scope === "fxStatementTranslation") return demoFxStatementTranslation(context);
  if (context.scope === "heldForSale") return demoHeldForSale(context);
  if (context.scope === "financialLeverage") return demoFinancialLeverage(context);
  if (context.scope === "subsequentEvents") return demoSubsequentEvents(context);
  if (context.scope === "errorCorrection") return demoErrorCorrection(context);
  if (context.scope === "dividendPolicy") return demoDividendPolicy(context);
  if (context.scope === "accountingPolicyChange") return demoAccountingPolicyChange(context);
  if (context.scope === "fundingNeedForecast") return demoFundingNeedForecast(context);
  if (context.scope === "bondValuation") return demoBondValuation(context);
  if (context.scope === "stockValuation") return demoStockValuation(context);
  if (context.scope === "enterpriseValuation") return demoEnterpriseValuation(context);
  if (context.scope === "productPricing") return demoProductPricing(context);
  if (context.scope === "lessorLease") return demoLessorLease(context);
  if (context.scope === "leaseOrBuy") return demoLeaseOrBuy(context);
  if (context.scope === "optionValuation") return demoOptionValuation(context);
  if (context.scope === "businessCombination") return demoBusinessCombination(context);
  if (context.scope === "sustainableGrowth") return demoSustainableGrowth(context);
  if (context.scope === "shortTermFinancing") return demoShortTermFinancing(context);
  if (context.scope === "fairValueMeasurement") return demoFairValueMeasurement(context);
  if (context.scope === "portfolioRisk") return demoPortfolioRisk(context);
  if (context.scope === "definedBenefitPlan") return demoDefinedBenefitPlan(context);
  if (context.scope === "convertibleBond") return demoConvertibleBond(context);
  if (context.scope === "equityMethodTransition") return demoEquityMethodTransition(context);
  if (context.scope === "projectSensitivity") return demoProjectSensitivity(context);
  if (context.scope === "saleLeaseback") return demoSaleLeaseback(context);
  if (context.scope === "managerialStatementAnalysis")
    return demoManagerialStatementAnalysis(context);
  if (context.scope === "variableConsideration") return demoVariableConsideration(context);
  if (context.scope === "workingCapitalFinancing") return demoWorkingCapitalFinancing(context);
  if (context.scope === "customerLoyaltyPoints") return demoCustomerLoyaltyPoints(context);
  if (context.scope === "safetyStock") return demoSafetyStock(context);
  if (context.scope === "salesWithRightOfReturn") return demoSalesWithRightOfReturn(context);
  if (context.scope === "gradualSupply") return demoGradualSupply(context);
  if (context.scope === "contractCosts") return demoContractCosts(context);
  if (context.scope === "unequalLifeProjects") return demoUnequalLifeProjects(context);
  if (context.scope === "significantFinancing") return demoSignificantFinancing(context);
  if (context.scope === "capitalStructure") return demoCapitalStructure(context);
  if (context.scope === "deferralSchedule") return demoDeferralSchedule(context);
  const kind = typeof context.scope === "string" ? context.scope : "";
  return (
    (Object.hasOwn(interpretScripts, kind) ? interpretScripts[kind] : undefined) ?? demoInsight
  );
}
export function demoInterpretAnswer(context: AiInterpretContext): string {
  if (context.scope === "scenario") {
    const { text, principles } = demoScenarioAnswer(context)[context.language];
    return context.teaching ? `${text}\n\n${principles}` : text;
  }
  const { text, principles } =
    demoTradeAnswer(context) ??
    demoCloseAnswer(context) ??
    demoTaxFxAnswer(context) ??
    scopeScript(context)[context.language];
  return context.teaching ? `${text}\n\n${principles}` : text;
}
