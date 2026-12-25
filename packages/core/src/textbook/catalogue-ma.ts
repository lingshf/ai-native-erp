// FAMA-24 (D992): the management-accounting samples' catalogue entries, moved from catalogue.ts
// unchanged; catalogue.ts puts them in FAMA §2.1 order.
import { about, calculator, fa1Steps, summaries } from "./catalogue-shared.ts";
import type { TextbookCatalogueEntry } from "./catalogue.ts";
import { ma10Figures } from "./figures-ma10.ts";
import { ma11Figures } from "./figures-ma11.ts";
import { ma12Figures } from "./figures-ma12.ts";
import { ma13Figures } from "./figures-ma13.ts";
import { ma14Figures } from "./figures-ma14.ts";
import { ma15Figures } from "./figures-ma15.ts";
import { ma16Figures } from "./figures-ma16.ts";
import { ma17Figures } from "./figures-ma17.ts";
import { ma18Figures } from "./figures-ma18.ts";
import { ma19Figures } from "./figures-ma19.ts";
import { ma20Figures } from "./figures-ma20.ts";
import { ma21Figures } from "./figures-ma21.ts";
import { ma22Figures } from "./figures-ma22.ts";
import { ma23Figures } from "./figures-ma23.ts";
import { ma24Figures } from "./figures-ma24.ts";
import { ma25Figures } from "./figures-ma25.ts";
import { ma26Figures } from "./figures-ma26.ts";
import { ma27Figures } from "./figures-ma27.ts";
import { ma28Figures } from "./figures-ma28.ts";
import { ma29Figures } from "./figures-ma29.ts";
import { ma30Figures } from "./figures-ma30.ts";
import { ma31Figures } from "./figures-ma31.ts";
import { ma32Figures } from "./figures-ma32.ts";
import { ma33Figures } from "./figures-ma33.ts";
import { ma34Figures } from "./figures-ma34.ts";
import { ma35Figures } from "./figures-ma35.ts";
import { ma36Figures } from "./figures-ma36.ts";
import { ma37Figures } from "./figures-ma37.ts";
import { ma38Figures } from "./figures-ma38.ts";
import { ma39Figures } from "./figures-ma39.ts";
import { ma40Figures } from "./figures-ma40.ts";
import { ma41Figures } from "./figures-ma41.ts";
import { ma42Figures } from "./figures-ma42.ts";
import { ma43Figures } from "./figures-ma43.ts";
import { ma44Figures } from "./figures-ma44.ts";
import { ma45Figures } from "./figures-ma45.ts";
import { ma46Figures } from "./figures-ma46.ts";
import {
  ma1Figures,
  ma2Figures,
  ma3Figures,
  ma4Figures,
  ma5Figures,
  ma6Figures,
  ma7Figures,
  ma8Figures,
  ma9Figures,
} from "./figures.ts";
import { ma1Cvp as ma1 } from "./ma1-cvp.ts";
import { ma2StandardCost as ma2 } from "./ma2-standard-cost.ts";
import { ma3Allocation as ma3 } from "./ma3-allocation.ts";
import { ma4Budget as ma4 } from "./ma4-budget.ts";
import { ma5FlexibleBudget as ma5 } from "./ma5-flexible-budget.ts";
import { ma6CapitalBudgeting as ma6 } from "./ma6-capital-budgeting.ts";
import { ma7ActivityCosting as ma7 } from "./ma7-activity-costing.ts";
import { ma8ProcessCosting as ma8 } from "./ma8-process-costing.ts";
import { ma9SpecialOrder as ma9 } from "./ma9-special-order.ts";
import { ma10MakeOrBuy as ma10 } from "./ma10-make-or-buy.ts";
import { ma11KeepOrDrop as ma11 } from "./ma11-keep-or-drop.ts";
import { ma12ProductMix as ma12 } from "./ma12-product-mix.ts";
import { ma13InvestmentCenter as ma13 } from "./ma13-investment-center.ts";
import { ma14TransferPricing as ma14 } from "./ma14-transfer-pricing.ts";
import { ma15JobCosting as ma15 } from "./ma15-job-costing.ts";
import { ma16VariableCosting as ma16 } from "./ma16-variable-costing.ts";
import { ma17SupportAllocation as ma17 } from "./ma17-support-allocation.ts";
import { ma18JointProducts as ma18 } from "./ma18-joint-products.ts";
import { ma19CashBudget as ma19 } from "./ma19-cash-budget.ts";
import { ma20EconomicOrderQuantity as ma20 } from "./ma20-economic-order-quantity.ts";
import { ma21HighLow as ma21 } from "./ma21-high-low.ts";
import { ma22SalesMix as ma22 } from "./ma22-sales-mix.ts";
import { ma23CostOfCapital as ma23 } from "./ma23-cost-of-capital.ts";
import { ma24EconomicValueAdded as ma24 } from "./ma24-economic-value-added.ts";
import { ma25CreditPolicy as ma25 } from "./ma25-credit-policy.ts";
import { ma26OptimalCashBalance as ma26 } from "./ma26-optimal-cash-balance.ts";
import { ma27FinancialLeverage as ma27 } from "./ma27-financial-leverage.ts";
import { ma28DividendPolicy as ma28 } from "./ma28-dividend-policy.ts";
import { ma29FundingNeedForecast as ma29 } from "./ma29-funding-need-forecast.ts";
import { ma30BondValuation as ma30 } from "./ma30-bond-valuation.ts";
import { ma31StockValuation as ma31 } from "./ma31-stock-valuation.ts";
import { ma32EnterpriseValuation as ma32 } from "./ma32-enterprise-valuation.ts";
import { ma33ProductPricing as ma33 } from "./ma33-product-pricing.ts";
import { ma34LeaseOrBuy as ma34 } from "./ma34-lease-or-buy.ts";
import { ma35OptionValuation as ma35 } from "./ma35-option-valuation.ts";
import { ma36SustainableGrowth as ma36 } from "./ma36-sustainable-growth.ts";
import { ma37ShortTermFinancing as ma37 } from "./ma37-short-term-financing.ts";
import { ma38PortfolioRisk as ma38 } from "./ma38-portfolio-risk.ts";
import { ma39ConvertibleBond as ma39 } from "./ma39-convertible-bond.ts";
import { ma40ProjectSensitivity as ma40 } from "./ma40-project-sensitivity.ts";
import { ma41ManagerialStatementAnalysis as ma41 } from "./ma41-managerial-statement-analysis.ts";
import { ma42WorkingCapitalFinancing as ma42 } from "./ma42-working-capital-financing.ts";
import { ma43SafetyStock as ma43 } from "./ma43-safety-stock.ts";
import { ma44GradualSupply as ma44 } from "./ma44-gradual-supply.ts";
import { ma45UnequalLifeProjects as ma45 } from "./ma45-unequal-life-projects.ts";
import { ma46CapitalStructure as ma46 } from "./ma46-capital-structure.ts";

/** The MA samples, in id order. */
export const managementEntries: readonly TextbookCatalogueEntry[] = [
  { ...about(ma1), ...calculator, route: "/management/cvp", figures: ma1Figures(ma1) },
  { ...about(ma2), ...calculator, route: "/management/variance", figures: ma2Figures(ma2) },
  {
    ...about(ma3),
    month: ma3.company.month,
    kind: "ledger",
    route: "/management/segments",
    host: "MA-3",
    steps: summaries(ma3.steps),
    figures: ma3Figures(ma3),
  },
  {
    ...about(ma4),
    month: ma4.month,
    kind: "ledger",
    route: "/management/budget",
    host: "FA-1",
    steps: fa1Steps,
    figures: ma4Figures(ma4),
  },
  {
    ...about(ma5),
    ...calculator,
    route: "/management/flexible-budget",
    figures: ma5Figures(ma5),
  },
  {
    ...about(ma6),
    ...calculator,
    route: "/management/capital-budgeting",
    figures: ma6Figures(ma6),
  },
  {
    ...about(ma7),
    ...calculator,
    route: "/management/activity-costing",
    figures: ma7Figures(ma7),
  },
  {
    ...about(ma8),
    ...calculator,
    route: "/management/process-costing",
    figures: ma8Figures(ma8),
  },
  { ...about(ma9), ...calculator, route: "/management/special-order", figures: ma9Figures(ma9) },
  { ...about(ma10), ...calculator, route: "/management/make-or-buy", figures: ma10Figures(ma10) },
  { ...about(ma11), ...calculator, route: "/management/keep-or-drop", figures: ma11Figures(ma11) },
  { ...about(ma12), ...calculator, route: "/management/product-mix", figures: ma12Figures(ma12) },
  {
    ...about(ma13),
    ...calculator,
    route: "/management/investment-center",
    figures: ma13Figures(ma13),
  },
  {
    ...about(ma14),
    ...calculator,
    route: "/management/transfer-pricing",
    figures: ma14Figures(ma14),
  },
  { ...about(ma15), ...calculator, route: "/management/job-costing", figures: ma15Figures(ma15) },
  {
    ...about(ma16),
    ...calculator,
    route: "/management/variable-costing",
    figures: ma16Figures(ma16),
  },
  {
    ...about(ma17),
    ...calculator,
    route: "/management/support-allocation",
    figures: ma17Figures(ma17),
  },
  {
    ...about(ma18),
    ...calculator,
    route: "/management/joint-products",
    figures: ma18Figures(ma18),
  },
  {
    ...about(ma19),
    ...calculator,
    route: "/management/cash-budget",
    figures: ma19Figures(ma19),
  },
  {
    ...about(ma20),
    ...calculator,
    route: "/management/economic-order-quantity",
    figures: ma20Figures(ma20),
  },
  { ...about(ma21), ...calculator, route: "/management/high-low", figures: ma21Figures(ma21) },
  { ...about(ma22), ...calculator, route: "/management/sales-mix", figures: ma22Figures(ma22) },
  {
    ...about(ma23),
    ...calculator,
    route: "/management/cost-of-capital",
    figures: ma23Figures(ma23),
  },
  {
    ...about(ma24),
    ...calculator,
    route: "/management/economic-value-added",
    figures: ma24Figures(ma24),
  },
  {
    ...about(ma25),
    ...calculator,
    route: "/management/credit-policy",
    figures: ma25Figures(ma25),
  },
  {
    ...about(ma26),
    ...calculator,
    route: "/management/optimal-cash-balance",
    figures: ma26Figures(ma26),
  },
  {
    ...about(ma27),
    ...calculator,
    route: "/management/financial-leverage",
    figures: ma27Figures(ma27),
  },
  {
    ...about(ma28),
    ...calculator,
    route: "/management/dividend-policy",
    figures: ma28Figures(ma28),
  },
  {
    ...about(ma29),
    ...calculator,
    route: "/management/funding-need-forecast",
    figures: ma29Figures(ma29),
  },
  {
    ...about(ma30),
    ...calculator,
    route: "/management/bond-valuation",
    figures: ma30Figures(ma30),
  },
  {
    ...about(ma31),
    ...calculator,
    route: "/management/stock-valuation",
    figures: ma31Figures(ma31),
  },
  {
    ...about(ma32),
    ...calculator,
    route: "/management/enterprise-valuation",
    figures: ma32Figures(ma32),
  },
  {
    ...about(ma33),
    ...calculator,
    route: "/management/product-pricing",
    figures: ma33Figures(ma33),
  },
  {
    ...about(ma34),
    ...calculator,
    route: "/management/lease-or-buy",
    figures: ma34Figures(ma34),
  },
  {
    ...about(ma35),
    ...calculator,
    route: "/management/option-valuation",
    figures: ma35Figures(ma35),
  },
  {
    ...about(ma36),
    ...calculator,
    route: "/management/sustainable-growth",
    figures: ma36Figures(ma36),
  },
  {
    ...about(ma37),
    ...calculator,
    route: "/management/short-term-financing",
    figures: ma37Figures(ma37),
  },
  {
    ...about(ma38),
    ...calculator,
    route: "/management/portfolio-risk",
    figures: ma38Figures(ma38),
  },
  {
    ...about(ma39),
    ...calculator,
    route: "/management/convertible-bond",
    figures: ma39Figures(ma39),
  },
  {
    ...about(ma40),
    ...calculator,
    route: "/management/project-sensitivity",
    figures: ma40Figures(ma40),
  },
  {
    ...about(ma41),
    ...calculator,
    route: "/management/managerial-statement-analysis",
    figures: ma41Figures(ma41),
  },
  {
    ...about(ma42),
    ...calculator,
    route: "/management/working-capital-financing",
    figures: ma42Figures(ma42),
  },
  {
    ...about(ma43),
    ...calculator,
    route: "/management/safety-stock",
    figures: ma43Figures(ma43),
  },
  {
    ...about(ma44),
    ...calculator,
    route: "/management/gradual-supply",
    figures: ma44Figures(ma44),
  },
  {
    ...about(ma45),
    ...calculator,
    route: "/management/unequal-life-projects",
    figures: ma45Figures(ma45),
  },
  {
    ...about(ma46),
    ...calculator,
    route: "/management/capital-structure",
    figures: ma46Figures(ma46),
  },
];
