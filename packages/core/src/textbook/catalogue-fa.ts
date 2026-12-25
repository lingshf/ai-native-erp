// FAMA-24 (D992): the financial-accounting samples' catalogue entries, moved from catalogue.ts
// unchanged; catalogue.ts puts them in FAMA §2.1 order.
import { about, calculator, fa1Steps, month, summaries } from "./catalogue-shared.ts";
import type { TextbookCatalogueEntry } from "./catalogue.ts";
import { fa1ServiceCycle as fa1 } from "./fa1-service-cycle.ts";
import { fa2Merchandising as fa2 } from "./fa2-merchandising.ts";
import { fa3CashFlow as fa3 } from "./fa3-cash-flow.ts";
import { fa4IndirectCashFlow as fa4 } from "./fa4-indirect-cash-flow.ts";
import { fa5RatioAnalysis as fa5 } from "./fa5-ratio-analysis.ts";
import { fa6BankReconciliation as fa6 } from "./fa6-bank-reconciliation.ts";
import { fa7BadDebtAllowance as fa7 } from "./fa7-bad-debt-allowance.ts";
import { fa8InventoryCosting as fa8 } from "./fa8-inventory-costing.ts";
import { fa9InventoryWriteDown as fa9 } from "./fa9-inventory-write-down.ts";
import { fa10ProfitAppropriation as fa10 } from "./fa10-profit-appropriation.ts";
import { fa11DeferredTax as fa11 } from "./fa11-deferred-tax.ts";
import { fa12EquityMethod as fa12 } from "./fa12-equity-method.ts";
import { fa13ConsolidationElimination as fa13 } from "./fa13-consolidation-elimination.ts";
import { fa14LeaseLiability as fa14 } from "./fa14-lease-liability.ts";
import { fa15DebtInvestment as fa15 } from "./fa15-debt-investment.ts";
import { fa16FvociDebt as fa16 } from "./fa16-fvoci-debt.ts";
import { fa17FairValueInvestment as fa17 } from "./fa17-fair-value-investment.ts";
import { fa18ExpectedCreditLoss as fa18 } from "./fa18-expected-credit-loss.ts";
import { fa19BondPayable as fa19 } from "./fa19-bond-payable.ts";
import { fa20FixedAssetDepreciation as fa20 } from "./fa20-fixed-asset-depreciation.ts";
import { fa21RevenueRecognition as fa21 } from "./fa21-revenue-recognition.ts";
import { fa22IntangibleAsset as fa22 } from "./fa22-intangible-asset.ts";
import { fa23EarningsPerShare as fa23 } from "./fa23-earnings-per-share.ts";
import { fa24Provisions as fa24 } from "./fa24-provisions.ts";
import { fa25BorrowingCosts as fa25 } from "./fa25-borrowing-costs.ts";
import { fa26GovernmentGrant as fa26 } from "./fa26-government-grant.ts";
import { fa27InvestmentProperty as fa27 } from "./fa27-investment-property.ts";
import { fa28AssetGroupImpairment as fa28 } from "./fa28-asset-group-impairment.ts";
import { fa29ShareBasedPayment as fa29 } from "./fa29-share-based-payment.ts";
import { fa30DebtRestructuring as fa30 } from "./fa30-debt-restructuring.ts";
import { fa31NonmonetaryExchange as fa31 } from "./fa31-nonmonetary-exchange.ts";
import { fa32FxStatementTranslation as fa32 } from "./fa32-fx-statement-translation.ts";
import { fa33HeldForSale as fa33 } from "./fa33-held-for-sale.ts";
import { fa34SubsequentEvents as fa34 } from "./fa34-subsequent-events.ts";
import { fa35ErrorCorrection as fa35 } from "./fa35-error-correction.ts";
import { fa36AccountingPolicyChange as fa36 } from "./fa36-accounting-policy-change.ts";
import { fa38LessorLease as fa38 } from "./fa38-lessor-lease.ts";
import { fa39BusinessCombination as fa39 } from "./fa39-business-combination.ts";
import { fa40FairValueMeasurement as fa40 } from "./fa40-fair-value-measurement.ts";
import { fa41DefinedBenefitPlan as fa41 } from "./fa41-defined-benefit-plan.ts";
import { fa42EquityMethodTransition as fa42 } from "./fa42-equity-method-transition.ts";
import { fa43SaleLeaseback as fa43 } from "./fa43-sale-leaseback.ts";
import { fa44VariableConsideration as fa44 } from "./fa44-variable-consideration.ts";
import { fa45CustomerLoyaltyPoints as fa45 } from "./fa45-customer-loyalty-points.ts";
import { fa46SalesWithRightOfReturn as fa46 } from "./fa46-sales-with-right-of-return.ts";
import { fa47ContractCosts as fa47 } from "./fa47-contract-costs.ts";
import { fa48SignificantFinancing as fa48 } from "./fa48-significant-financing.ts";
import { fa37EmployeeCompensation as fa37 } from "./fa37-employee-compensation.ts";
import { fa9Figures } from "./figures-fa9.ts";
import { fa10Figures } from "./figures-fa10.ts";
import { fa11Figures } from "./figures-fa11.ts";
import { fa12Figures } from "./figures-fa12.ts";
import { fa13Figures } from "./figures-fa13.ts";
import { fa14Figures } from "./figures-fa14.ts";
import { fa15Figures } from "./figures-fa15.ts";
import { fa16Figures } from "./figures-fa16.ts";
import { fa17Figures } from "./figures-fa17.ts";
import { fa18Figures } from "./figures-fa18.ts";
import { fa19Figures } from "./figures-fa19.ts";
import { fa20Figures } from "./figures-fa20.ts";
import { fa21Figures } from "./figures-fa21.ts";
import { fa22Figures } from "./figures-fa22.ts";
import { fa23Figures } from "./figures-fa23.ts";
import { fa24Figures } from "./figures-fa24.ts";
import { fa25Figures } from "./figures-fa25.ts";
import { fa26Figures } from "./figures-fa26.ts";
import { fa27Figures } from "./figures-fa27.ts";
import { fa28Figures } from "./figures-fa28.ts";
import { fa29Figures } from "./figures-fa29.ts";
import { fa30Figures } from "./figures-fa30.ts";
import { fa31Figures } from "./figures-fa31.ts";
import { fa32Figures } from "./figures-fa32.ts";
import { fa33Figures } from "./figures-fa33.ts";
import { fa34Figures } from "./figures-fa34.ts";
import { fa35Figures } from "./figures-fa35.ts";
import { fa36Figures } from "./figures-fa36.ts";
import { fa38Figures } from "./figures-fa38.ts";
import { fa39Figures } from "./figures-fa39.ts";
import { fa40Figures } from "./figures-fa40.ts";
import { fa41Figures } from "./figures-fa41.ts";
import { fa42Figures } from "./figures-fa42.ts";
import { fa43Figures } from "./figures-fa43.ts";
import { fa44Figures } from "./figures-fa44.ts";
import { fa45Figures } from "./figures-fa45.ts";
import { fa46Figures } from "./figures-fa46.ts";
import { fa47Figures } from "./figures-fa47.ts";
import { fa48Figures } from "./figures-fa48.ts";
import {
  fa1Figures,
  fa2Figures,
  fa3Figures,
  fa4Figures,
  fa5Figures,
  fa6Figures,
  fa7Figures,
  fa8Figures,
} from "./figures.ts";
import type { TextbookTradeStep } from "./trade-types.ts";

/** FA-2's trade steps have no description of their own; this one quotes the step's data. */
function tradeStepDescription(step: TextbookTradeStep): string {
  const party = (code: string) => fa2.parties.find((item) => item.code === code)?.name ?? code;
  const { name } = fa2.product;
  switch (step.kind) {
    case "invoice":
      return step.side === "AP"
        ? `向${party(step.party)}赊购${name} ${step.quantity}，单价 ${step.unitPrice}，价税合计 ${step.gross}`
        : `向${party(step.party)}赊销${name} ${step.quantity}，单价 ${step.unitPrice}，价税合计 ${step.gross}`;
    case "return":
      return `第 ${step.invoice} 步的销售退回 ${step.quantity}，价税合计 ${step.gross}`;
    case "apply":
      return `用第 ${step.source} 步的贷项冲抵第 ${step.target} 步的发票 ${step.gross}`;
    case "settlement":
      return `${step.side === "AP" ? "支付" : "收到"}第 ${step.invoice} 步发票的款项 ${step.gross}`;
  }
}

const fa2Steps = [
  ...summaries([fa2.opening]),
  ...fa2.steps.map((step) => ({ id: step.id, description: tradeStepDescription(step) })),
];

/** The FA samples, in id order. */
export const financialEntries: readonly TextbookCatalogueEntry[] = [
  {
    ...about(fa1),
    month,
    kind: "ledger",
    route: "/journals",
    host: "FA-1",
    steps: fa1Steps,
    figures: fa1Figures(fa1),
  },
  {
    ...about(fa2),
    month: fa2.company.month,
    kind: "ledger",
    route: "/trade-reports",
    host: "FA-2",
    steps: fa2Steps,
    figures: fa2Figures(fa2),
  },
  {
    ...about(fa3),
    month,
    kind: "ledger",
    route: "/ledger-reports",
    view: "cash-flow",
    host: "FA-1",
    steps: fa1Steps,
    figures: fa3Figures(fa1),
  },
  {
    ...about(fa4),
    month,
    kind: "ledger",
    route: "/ledger-reports",
    view: "cash-flow",
    host: "FA-1",
    steps: fa1Steps,
    figures: fa4Figures(fa4),
  },
  {
    ...about(fa5),
    month: fa2.company.month,
    kind: "ledger",
    route: "/ledger-reports",
    view: "ratios",
    host: "FA-2",
    steps: fa2Steps,
    figures: fa5Figures(fa5),
  },
  {
    ...about(fa6),
    ...calculator,
    route: "/bank-reconciliation",
    figures: fa6Figures(fa6),
  },
  { ...about(fa7), ...calculator, route: "/bad-debt-allowance", figures: fa7Figures(fa7) },
  { ...about(fa8), ...calculator, route: "/inventory-costing", figures: fa8Figures(fa8) },
  { ...about(fa9), ...calculator, route: "/inventory-write-down", figures: fa9Figures(fa9) },
  { ...about(fa10), ...calculator, route: "/profit-appropriation", figures: fa10Figures(fa10) },
  { ...about(fa11), ...calculator, route: "/deferred-tax", figures: fa11Figures(fa11) },
  { ...about(fa12), ...calculator, route: "/equity-method", figures: fa12Figures(fa12) },
  {
    ...about(fa13),
    ...calculator,
    route: "/consolidation-elimination",
    figures: fa13Figures(fa13),
  },
  { ...about(fa14), ...calculator, route: "/lease-liability", figures: fa14Figures(fa14) },
  { ...about(fa15), ...calculator, route: "/debt-investment", figures: fa15Figures(fa15) },
  { ...about(fa16), ...calculator, route: "/fvoci-debt", figures: fa16Figures(fa16) },
  {
    ...about(fa17),
    ...calculator,
    route: "/fair-value-investment",
    figures: fa17Figures(fa17),
  },
  {
    ...about(fa18),
    ...calculator,
    route: "/expected-credit-loss",
    figures: fa18Figures(fa18),
  },
  {
    ...about(fa19),
    ...calculator,
    route: "/bond-payable",
    figures: fa19Figures(fa19),
  },
  {
    ...about(fa20),
    ...calculator,
    route: "/fixed-asset-depreciation",
    figures: fa20Figures(fa20),
  },
  {
    ...about(fa21),
    ...calculator,
    route: "/revenue-recognition",
    figures: fa21Figures(fa21),
  },
  {
    ...about(fa22),
    ...calculator,
    route: "/intangible-assets",
    figures: fa22Figures(fa22),
  },
  {
    ...about(fa23),
    ...calculator,
    route: "/earnings-per-share",
    figures: fa23Figures(fa23),
  },
  { ...about(fa24), ...calculator, route: "/provisions", figures: fa24Figures(fa24) },
  { ...about(fa25), ...calculator, route: "/borrowing-costs", figures: fa25Figures(fa25) },
  { ...about(fa26), ...calculator, route: "/government-grants", figures: fa26Figures(fa26) },
  { ...about(fa27), ...calculator, route: "/investment-property", figures: fa27Figures(fa27) },
  { ...about(fa28), ...calculator, route: "/asset-group-impairment", figures: fa28Figures(fa28) },
  { ...about(fa29), ...calculator, route: "/share-based-payment", figures: fa29Figures(fa29) },
  { ...about(fa30), ...calculator, route: "/debt-restructuring", figures: fa30Figures(fa30) },
  { ...about(fa31), ...calculator, route: "/nonmonetary-exchange", figures: fa31Figures(fa31) },
  {
    ...about(fa32),
    ...calculator,
    route: "/fx-statement-translation",
    figures: fa32Figures(fa32),
  },
  {
    ...about(fa33),
    ...calculator,
    route: "/held-for-sale",
    figures: fa33Figures(fa33),
  },
  {
    ...about(fa34),
    ...calculator,
    route: "/subsequent-events",
    figures: fa34Figures(fa34),
  },
  {
    ...about(fa35),
    ...calculator,
    route: "/error-correction",
    figures: fa35Figures(fa35),
  },
  {
    ...about(fa36),
    ...calculator,
    route: "/accounting-policy-change",
    figures: fa36Figures(fa36),
  },
  {
    ...about(fa38),
    ...calculator,
    route: "/lessor-lease",
    figures: fa38Figures(fa38),
  },
  {
    ...about(fa39),
    ...calculator,
    route: "/business-combination",
    figures: fa39Figures(fa39),
  },
  {
    ...about(fa40),
    ...calculator,
    route: "/fair-value-measurement",
    figures: fa40Figures(fa40),
  },
  {
    ...about(fa41),
    ...calculator,
    route: "/defined-benefit-plan",
    figures: fa41Figures(fa41),
  },
  {
    ...about(fa42),
    ...calculator,
    route: "/equity-method-transition",
    figures: fa42Figures(fa42),
  },
  {
    ...about(fa43),
    ...calculator,
    route: "/sale-leaseback",
    figures: fa43Figures(fa43),
  },
  {
    ...about(fa44),
    ...calculator,
    route: "/variable-consideration",
    figures: fa44Figures(fa44),
  },
  {
    ...about(fa45),
    ...calculator,
    route: "/customer-loyalty-points",
    figures: fa45Figures(fa45),
  },
  {
    ...about(fa46),
    ...calculator,
    route: "/sales-with-right-of-return",
    figures: fa46Figures(fa46),
  },
  {
    ...about(fa47),
    ...calculator,
    route: "/contract-costs",
    figures: fa47Figures(fa47),
  },
  {
    ...about(fa48),
    ...calculator,
    route: "/significant-financing",
    figures: fa48Figures(fa48),
  },
  {
    ...about(fa37),
    month: fa37.company.month,
    kind: "ledger",
    route: "/journals",
    host: "FA-37",
    steps: summaries(fa37.steps),
    figures: fa1Figures(fa37),
  },
];
