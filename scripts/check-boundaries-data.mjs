// Data for check-boundaries.mjs: project roots, allowed edges and import allow lists. No logic or I/O.
export const projects = {
  domain: "packages/core/src/domain/",
  application: "packages/core/src/application/",
  contracts: "packages/core/src/contracts/",
  textbook: "packages/core/src/textbook/",
  infra: "packages/infra/src/",
  web: "packages/web/src/",
};
export const edges = {
  core: [],
  domain: ["domain"],
  contracts: ["contracts"],
  // FAMA (D841): teaching sample data is pure and server-only (the FAMA-02b generator lives
  // in application); web cannot reach it.
  textbook: ["textbook"],
  application: ["application", "domain", "textbook"],
  infra: ["infra", "application", "domain", "contracts", "textbook"],
  web: ["web", "contracts"],
};
export const external = {
  core: [],
  domain: [],
  application: [],
  contracts: ["zod"],
  textbook: [],
  infra: ["better-sqlite3", "fastify", "@fastify/static", "@github/copilot-sdk"],
  web: [
    "react",
    "react-dom",
    "react-router-dom",
    "@tanstack/react-query",
    "@tanstack/react-virtual",
  ],
};
export const browser = new Set([
  "document",
  "window",
  "navigator",
  "localStorage",
  "sessionStorage",
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "HTMLElement",
  "Request",
  "Response",
  "process",
]);
export const coreEntries = Object.assign(Object.create(null), {
  "@erp/core/domain": "domain",
  "@erp/core/application": "application",
  "@erp/core/contracts": "contracts",
  "@erp/core/application/storage": "application",
  "@erp/core/application/inventory-counts": "application",
  "@erp/core/application/fx-errors": "application",
  "@erp/core/application/trade-inventory-repository": "application",
  "@erp/core/contracts/master-data": "contracts",
  "@erp/core/contracts/migration": "contracts",
  "@erp/core/contracts/shell": "contracts",
  "@erp/core/contracts/inventory-counts": "contracts",
  "@erp/core/contracts/ai-assistant": "contracts",
  "@erp/core/contracts/ai-intent": "contracts",
  "@erp/core/contracts/ai-interpret": "contracts",
  "@erp/core/contracts/ai-settlement-suggest": "contracts",
  "@erp/core/contracts/ai-settlement-suggest-view": "contracts",
  "@erp/core/contracts/demo-textbook": "contracts",
  "@erp/core/contracts/business-events": "contracts",
  "@erp/core/contracts/dimensions": "contracts",
  "@erp/core/contracts/fx": "contracts",
  "@erp/core/contracts/fx-revaluation": "contracts",
  "@erp/core/contracts/inventory": "contracts",
  "@erp/core/contracts/journals": "contracts",
  "@erp/core/contracts/legacy": "contracts",
  "@erp/core/contracts/management-accounting": "contracts",
  "@erp/core/contracts/budgets": "contracts",
  "@erp/core/contracts/management-segments": "contracts",
  "@erp/core/contracts/variance": "contracts",
  "@erp/core/contracts/insights": "contracts",
  "@erp/core/contracts/period-close": "contracts",
  "@erp/core/contracts/close-checklist": "contracts",
  "@erp/core/contracts/reports": "contracts",
  "@erp/core/contracts/tax-settlement": "contracts",
  "@erp/core/contracts/trade-documents": "contracts",
  "@erp/core/contracts/trade-master": "contracts",
  "@erp/core/contracts/trade-quotes": "contracts",
  "@erp/core/contracts/trade-reporting": "contracts",
  "@erp/core/textbook": "textbook",
  "@erp/core/contracts/flexible-budget": "contracts",
  "@erp/core/contracts/ai-interpret-request": "contracts",
  "@erp/core/contracts/capital-budgeting": "contracts",
  "@erp/core/contracts/financial-ratios": "contracts",
  "@erp/core/contracts/financial-ratios-context": "contracts",
  "@erp/core/contracts/activity-costing": "contracts",
  "@erp/core/contracts/bank-reconciliation": "contracts",
  "@erp/core/contracts/process-costing": "contracts",
  "@erp/core/contracts/bad-debt-allowance": "contracts",
  "@erp/core/contracts/special-order": "contracts",
  "@erp/core/contracts/inventory-costing": "contracts",
  "@erp/core/contracts/make-or-buy": "contracts",
  "@erp/core/contracts/inventory-write-down": "contracts",
  "@erp/core/contracts/keep-or-drop": "contracts",
  "@erp/core/contracts/product-mix": "contracts",
  "@erp/core/contracts/profit-appropriation": "contracts",
  "@erp/core/contracts/investment-center": "contracts",
  "@erp/core/contracts/transfer-pricing": "contracts",
  "@erp/core/contracts/trade-order-remaining": "contracts",
  "@erp/core/contracts/deferred-tax": "contracts",
  "@erp/core/contracts/deferred-tax-schema": "contracts",
  "@erp/core/contracts/job-costing": "contracts",
  "@erp/core/contracts/job-costing-schema": "contracts",
  "@erp/core/contracts/equity-method": "contracts",
  "@erp/core/contracts/equity-method-schema": "contracts",
  "@erp/core/contracts/consolidation-elimination": "contracts",
  "@erp/core/contracts/consolidation-elimination-schema": "contracts",
  "@erp/core/contracts/lease-liability": "contracts",
  "@erp/core/contracts/lease-liability-schema": "contracts",
  "@erp/core/contracts/debt-investment": "contracts",
  "@erp/core/contracts/debt-investment-schema": "contracts",
  "@erp/core/contracts/fvoci-debt": "contracts",
  "@erp/core/contracts/fvoci-debt-schema": "contracts",
  "@erp/core/contracts/fair-value-investment": "contracts",
  "@erp/core/contracts/fair-value-investment-schema": "contracts",
  "@erp/core/contracts/expected-credit-loss": "contracts",
  "@erp/core/contracts/expected-credit-loss-schema": "contracts",
  "@erp/core/contracts/bond-payable": "contracts",
  "@erp/core/contracts/bond-payable-schema": "contracts",
  "@erp/core/contracts/fixed-asset-depreciation": "contracts",
  "@erp/core/contracts/fixed-asset-depreciation-schema": "contracts",
  "@erp/core/contracts/variable-costing": "contracts",
  "@erp/core/contracts/variable-costing-schema": "contracts",
  "@erp/core/contracts/costing-posting": "contracts",
  "@erp/core/contracts/costing-posting-schema": "contracts",
});
// FAMA-12 (D903): MA-5's pure calculation lives in a contract so the browser can run it; the
// application's interpret scope recomputes with the same code, and may import only these.
// FAMA-13 (D904) adds MA-6's, and FAMA-16 (D935) FA-6's bank reconciliation, on the same terms.
// FAMA-14 (D922) adds FA-5's ratios, which the `statements` scope recomputes.
// FAMA-15 (D923) adds MA-7's activity costing, which the `activityCosting` scope recomputes.
export const applicationContracts = new Set([
  "@erp/core/contracts/flexible-budget",
  "@erp/core/contracts/capital-budgeting",
  "@erp/core/contracts/financial-ratios",
  "@erp/core/contracts/financial-ratios-context",
  "@erp/core/contracts/activity-costing",
  "@erp/core/contracts/bank-reconciliation",
  "@erp/core/contracts/process-costing",
  "@erp/core/contracts/bad-debt-allowance",
  "@erp/core/contracts/special-order",
  "@erp/core/contracts/inventory-costing",
  "@erp/core/contracts/make-or-buy",
  "@erp/core/contracts/inventory-write-down",
  "@erp/core/contracts/keep-or-drop",
  "@erp/core/contracts/product-mix",
  "@erp/core/contracts/profit-appropriation",
  "@erp/core/contracts/investment-center",
  // FAMA-27 (D1017): MA-14's transfer pricing, recomputed by the `transferPricing` scope.
  "@erp/core/contracts/transfer-pricing",
  // AI-16 (D1008): the order's still-to-invoice formula, recomputed by the `tradeOrder` scope.
  "@erp/core/contracts/trade-order-remaining",
  // FAMA-28 (D1025): FA-11's deferred tax, recomputed by the `deferredTax` scope.
  "@erp/core/contracts/deferred-tax",
  "@erp/core/contracts/deferred-tax-schema",
  // FAMA-29 (D1031): MA-15's job order costing, recomputed by the `jobCosting` scope.
  "@erp/core/contracts/job-costing",
  "@erp/core/contracts/job-costing-schema",
  // FAMA-30 (D1042): FA-12's equity method, recomputed by the quityMethod scope.
  "@erp/core/contracts/equity-method",
  "@erp/core/contracts/equity-method-schema",
  "@erp/core/contracts/consolidation-elimination",
  "@erp/core/contracts/consolidation-elimination-schema",
  // FAMA-32 (D1047): FA-14's lease liability, recomputed by the `leaseLiability` scope.
  "@erp/core/contracts/lease-liability",
  "@erp/core/contracts/lease-liability-schema",
  // GL-COST-01 (D1049): the cost posting service and its `costingPosting` scope.
  "@erp/core/contracts/costing-posting",
  "@erp/core/contracts/costing-posting-schema",
  // FAMA-33 (D1055): FA-15's debt investment, recomputed by the `debtInvestment` scope.
  "@erp/core/contracts/debt-investment",
  "@erp/core/contracts/debt-investment-schema",
  // FAMA-34 (D1059): FA-16's FVOCI debt investment, recomputed by the `fvociDebt` scope.
  "@erp/core/contracts/fvoci-debt",
  "@erp/core/contracts/fvoci-debt-schema",
  // FAMA-35 (D1068): FA-17's equity investment two ways, recomputed by `fairValueInvestment`.
  "@erp/core/contracts/fair-value-investment",
  "@erp/core/contracts/fair-value-investment-schema",
  // FAMA-36 (D1070): FA-18's three-stage impairment, recomputed by `expectedCreditLoss`.
  "@erp/core/contracts/expected-credit-loss",
  // FAMA-37 (D1077): FA-19's convertible bond (issuer), recomputed by `bondPayable`.
  "@erp/core/contracts/bond-payable",
  "@erp/core/contracts/bond-payable-schema",
  // FAMA-38 (D1086): FA-20's depreciation methods, recomputed by `fixedAssetDepreciation`.
  "@erp/core/contracts/fixed-asset-depreciation",
  "@erp/core/contracts/fixed-asset-depreciation-schema",
  // FAMA-39 (D1090): MA-16's variable vs absorption costing, recomputed by `variableCosting`.
  "@erp/core/contracts/variable-costing",
  "@erp/core/contracts/variable-costing-schema",
  "@erp/core/contracts/expected-credit-loss-schema",
]);
// REFAC-46b (D800): lazy routes must pull only the contract domains they use.
export const webForbidden = new Set(["@erp/core/contracts", "@erp/core/contracts/openapi"]);
// AI-LAZY (D855): browsers keep a failed module fetch, so the journal AI panel's [Retry] imports its
// failed chunk again under a fresh, validated URL. Only this file may, and only once.
export const computedImportFiles = new Set(["packages/web/src/journals/ai-panel-slot.tsx"]);
