import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as application from "@erp/core/application";
import * as fxErrors from "@erp/core/application/fx-errors";
import * as inventoryCounts from "@erp/core/application/inventory-counts";
import * as applicationStorage from "@erp/core/application/storage";
import * as tradeInventoryRepository from "@erp/core/application/trade-inventory-repository";
import * as contracts from "@erp/core/contracts";
import * as contractsMasterData from "@erp/core/contracts/master-data";
import * as contractsMigration from "@erp/core/contracts/migration";
import * as contractsShell from "@erp/core/contracts/shell";

const subpaths = {
  "./application/storage": "./src/application/storage.ts",
  "./contracts/master-data": "./src/contracts/master-data.ts",
  "./contracts/migration": "./src/contracts/migration.ts",
  "./contracts/shell": "./src/contracts/shell.ts",
};
const domainContracts = [
  "ai-assistant",
  "ai-intent",
  "ai-interpret",
  "ai-settlement-suggest",
  "ai-settlement-suggest-view",
  "business-events",
  "demo-textbook",
  "dimensions",
  "fx",
  "fx-revaluation",
  "inventory",
  "inventory-counts",
  "journals",
  "legacy",
  "management-accounting",
  "budgets",
  "management-segments",
  "variance",
  "flexible-budget",
  "ai-interpret-request",
  "capital-budgeting",
  "financial-ratios",
  "financial-ratios-context",
  "activity-costing",
  "bank-reconciliation",
  "process-costing",
  "bad-debt-allowance",
  "special-order",
  "inventory-costing",
  "make-or-buy",
  "inventory-write-down",
  "keep-or-drop",
  "product-mix",
  "profit-appropriation",
  "investment-center",
  "transfer-pricing",
  "deferred-tax",
  "deferred-tax-schema",
  "job-costing",
  "job-costing-schema",
  "equity-method",
  "equity-method-schema",
  "consolidation-elimination",
  "consolidation-elimination-schema",
  "lease-liability",
  "lease-liability-schema",
  "debt-investment",
  "debt-investment-schema",
  "fvoci-debt",
  "fvoci-debt-schema",
  "fair-value-investment",
  "fair-value-investment-schema",
  "expected-credit-loss",
  "expected-credit-loss-schema",
  "bond-payable",
  "bond-payable-schema",
  "fixed-asset-depreciation",
  "fixed-asset-depreciation-schema",
  "variable-costing",
  "variable-costing-schema",
  "revenue-recognition",
  "revenue-recognition-schema",
  "support-allocation",
  "support-allocation-schema",
  "intangible-asset",
  "intangible-asset-schema",
  "joint-products",
  "joint-products-schema",
  "earnings-per-share",
  "earnings-per-share-schema",
  "cash-budget",
  "cash-budget-schema",
  "provisions",
  "provisions-schema",
  "economic-order-quantity",
  "economic-order-quantity-claims",
  "economic-order-quantity-schema",
  "borrowing-costs",
  "borrowing-costs-claims",
  "borrowing-costs-schema",
  "high-low",
  "high-low-claims",
  "high-low-schema",
  "sales-mix",
  "sales-mix-claims",
  "sales-mix-schema",
  "government-grant",
  "government-grant-claims",
  "government-grant-schema",
  "investment-property",
  "investment-property-claims",
  "investment-property-schema",
  "costing-posting",
  "costing-posting-schema",
  "insights",
  "period-close",
  "close-checklist",
  "reports",
  "tax-settlement",
  "trade-documents",
  "trade-master",
  "trade-order-remaining",
  "trade-quotes",
  "trade-reporting",
  "bank-statement",
  "cash-forecast",
  "cash-forecast-calc",
  "cash-forecast-claims",
  "bank-matching",
  "asset-group-impairment",
  "asset-group-impairment-claims",
  "asset-group-impairment-schema",
  "bank-closing",
  "cost-of-capital",
  "cost-of-capital-claims",
  "cost-of-capital-schema",
  "deferral-schedule",
  "deferral-schedule-schema",
  "accrual",
  "accrual-schema",
  "economic-value-added",
  "economic-value-added-claims",
  "economic-value-added-schema",
  "share-based-payment",
  "share-based-payment-claims",
  "share-based-payment-schema",
  "debt-restructuring",
  "debt-restructuring-claims",
  "debt-restructuring-schema",
  "credit-policy",
  "credit-policy-claims",
  "credit-policy-schema",
  "optimal-cash-balance",
  "optimal-cash-balance-claims",
  "optimal-cash-balance-schema",
  "nonmonetary-exchange",
  "nonmonetary-exchange-claims",
  "nonmonetary-exchange-schema",
  "fx-statement-translation",
  "fx-statement-translation-claims",
  "fx-statement-translation-schema",
  "held-for-sale",
  "held-for-sale-claims",
  "held-for-sale-schema",
  "financial-leverage",
  "financial-leverage-claims",
  "financial-leverage-schema",
  "subsequent-events",
  "subsequent-events-claims",
  "subsequent-events-schema",
  "error-correction",
  "error-correction-claims",
  "error-correction-schema",
  "dividend-policy",
  "dividend-policy-claims",
  "dividend-policy-schema",
  "accounting-policy-change",
  "accounting-policy-change-claims",
  "accounting-policy-change-schema",
  "funding-need-forecast",
  "funding-need-forecast-claims",
  "funding-need-forecast-schema",
  "bond-valuation",
  "bond-valuation-claims",
  "bond-valuation-schema",
  "stock-valuation",
  "stock-valuation-claims",
  "stock-valuation-schema",
  "enterprise-valuation",
  "enterprise-valuation-claims",
  "enterprise-valuation-schema",
  "product-pricing",
  "product-pricing-claims",
  "product-pricing-schema",
  "lessor-lease",
  "lessor-lease-claims",
  "lessor-lease-schema",
  "lease-or-buy",
  "lease-or-buy-claims",
  "lease-or-buy-schema",
  "option-valuation",
  "option-valuation-claims",
  "option-valuation-schema",
  "business-combination",
  "business-combination-claims",
  "business-combination-schema",
  "sustainable-growth",
  "sustainable-growth-claims",
  "sustainable-growth-schema",
  "short-term-financing",
  "short-term-financing-claims",
  "short-term-financing-schema",
  "fair-value-measurement",
  "fair-value-measurement-claims",
  "fair-value-measurement-schema",
  "portfolio-risk",
  "portfolio-risk-claims",
  "portfolio-risk-schema",
  "defined-benefit-plan",
  "defined-benefit-plan-claims",
  "defined-benefit-plan-schema",
  "convertible-bond",
  "convertible-bond-claims",
  "convertible-bond-schema",
  "equity-method-transition",
  "equity-method-transition-claims",
  "equity-method-transition-schema",
  "project-sensitivity",
  "project-sensitivity-claims",
  "project-sensitivity-schema",
  "sale-leaseback",
  "sale-leaseback-claims",
  "sale-leaseback-schema",
  "managerial-statement-analysis",
  "managerial-statement-analysis-schema",
  "variable-consideration",
  "variable-consideration-claims",
  "variable-consideration-schema",
  "working-capital-financing",
  "working-capital-financing-schema",
  "customer-loyalty-points",
  "customer-loyalty-points-claims",
  "customer-loyalty-points-schema",
  "safety-stock",
  "safety-stock-schema",
  "sales-with-right-of-return",
  "sales-with-right-of-return-claims",
  "sales-with-right-of-return-schema",
  "gradual-supply",
  "gradual-supply-schema",
  "contract-costs",
  "contract-costs-claims",
  "contract-costs-schema",
  "unequal-life-projects",
  "unequal-life-projects-schema",
  "significant-financing",
  "significant-financing-claims",
  "significant-financing-schema",
  "capital-structure",
  "capital-structure-schema",
];
const contractSubpaths = {
  "./contracts/openapi": "./src/contracts/openapi/index.ts",
  ...Object.fromEntries(
    domainContracts.map((name) => [`./contracts/${name}`, `./src/contracts/${name}.ts`]),
  ),
};
const barrel = new URL("../src/contracts/index.ts", import.meta.url).href;
const reachesBarrel = (url: URL, seen = new Set<string>()): boolean => {
  if (url.href === barrel) return true;
  if (seen.has(url.href)) return false;
  seen.add(url.href);
  return specifiersOf(readFileSync(url, "utf8")).some((specifier) => {
    if (specifier.startsWith("@erp/")) return true;
    return specifier.startsWith(".") && reachesBarrel(new URL(specifier, url), seen);
  });
};

test("narrow subpaths resolve to the same modules the barrels re-export", () => {
  assert.equal(applicationStorage.StorageError, application.StorageError);
  assert.equal(fxErrors.FxError, application.FxError);
  assert.equal(tradeInventoryRepository.inventoryMovementKinds, application.inventoryMovementKinds);
  assert.equal(contractsMigration.migrationReportSchema, contracts.migrationReportSchema);
  assert.equal(contractsMigration.migrationStatusSchema, contracts.migrationStatusSchema);
  assert.equal(contractsMasterData.accountFieldsSchema, contracts.accountFieldsSchema);
  assert.equal(contractsShell.healthSchema, contracts.healthSchema);
  assert.equal(contractsShell.errorSchema, contracts.errorSchema);
});

const inventoryCountsTarget = "./src/application/inventory-counts.ts";
// LEGACY-LOAD-01 (D986): value imports that let CLI cold starts skip the application barrel.
const coldStartSubpaths = {
  "./application/fx-errors": "./src/application/fx-errors.ts",
  "./application/trade-inventory-repository": "./src/application/trade-inventory-repository.ts",
};

test("only the exact subpaths are added and the narrow ones import nothing beyond zod", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(manifest.exports, {
    "./domain": "./src/domain/index.ts",
    "./application": "./src/application/index.ts",
    "./contracts": "./src/contracts/index.ts",
    ...subpaths,
    "./application/inventory-counts": inventoryCountsTarget,
    ...coldStartSubpaths,
    ...contractSubpaths,
    "./textbook": "./src/textbook/index.ts",
  });
  for (const [subpath, target] of Object.entries(subpaths)) {
    const source = readFileSync(new URL(`../${target}`, import.meta.url), "utf8");
    const specifiers = specifiersOf(source);
    assert.deepEqual(
      specifiers.filter((specifier) => specifier !== "zod"),
      [],
      `${subpath} must not import beyond zod`,
    );
    if (subpath.startsWith("./application/")) assert.deepEqual(specifiers, []);
  }
});

/** INV-17a AC12 (D803 item 1): the entry and every module it reaches by relative imports. */
test("the inventory-counts subpath reaches neither a barrel nor a contracts module", () => {
  assert.equal(typeof inventoryCounts.InventoryCountService, "function");
  assert.ok(reachedWithoutBarrel(inventoryCountsTarget) > 1);
});

test.for(Object.entries(coldStartSubpaths))(
  "the %s subpath reaches neither a barrel nor a contracts module",
  ([, target]) => {
    assert.ok(reachedWithoutBarrel(target) >= 1);
  },
);

/** Walks `target` and every module it reaches by relative imports; returns how many it saw. */
function reachedWithoutBarrel(target: string) {
  const pending = [new URL(`../${target}`, import.meta.url)];
  const seen = new Set<string>();
  for (let file = pending.pop(); file; file = pending.pop()) {
    if (seen.has(file.href)) continue;
    seen.add(file.href);
    assert.ok(!file.pathname.endsWith("/application/index.ts"), `${file} is the barrel`);
    assert.ok(!file.pathname.includes("/contracts/"), `${file} is a contracts module`);
    for (const specifier of specifiersOf(readFileSync(file, "utf8"))) {
      assert.ok(
        !/^@erp\/core\/(?:application|contracts)(?:\/|$)/u.test(specifier),
        `${file} imports ${specifier}`,
      );
      if (specifier.startsWith(".")) pending.push(new URL(specifier, file));
    }
  }
  return seen.size;
}

/** Static `from` clauses, side-effect `import "x"` and literal dynamic `import("x")`. */
function specifiersOf(source: string) {
  const pattern = /\bfrom\s+["']([^"']+)["']|\bimport\s*(?:\(\s*)?["']([^"']+)["']/g;
  return [...source.matchAll(pattern)].map((match) => match[1] ?? match[2]);
}

test("specifiersOf finds static, side-effect and dynamic imports", () => {
  const source = `import a from "./a.ts";\nimport "./side.ts";\nimport'./tight.ts';\nexport * from "./b.ts";\nawait import("./c.ts");`;
  assert.deepEqual(specifiersOf(source), ["./a.ts", "./side.ts", "./tight.ts", "./b.ts", "./c.ts"]);
});

test("domain and OpenAPI contract subpaths never import the contracts barrel", () => {
  for (const [subpath, target] of Object.entries(contractSubpaths))
    assert.equal(reachesBarrel(new URL(`../${target}`, import.meta.url)), false, subpath);
});
