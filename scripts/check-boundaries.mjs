import { readdirSync, readFileSync, existsSync, lstatSync } from "node:fs";
import { resolve, relative, join, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { builtinModules } from "node:module";
import { parse } from "@babel/parser";

const projects = {
  domain: "packages/core/src/domain/",
  application: "packages/core/src/application/",
  contracts: "packages/core/src/contracts/",
  textbook: "packages/core/src/textbook/",
  infra: "packages/infra/src/",
  web: "packages/web/src/",
};
const edges = {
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
const external = {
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
const browser = new Set([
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
const coreEntries = Object.assign(Object.create(null), {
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
});
// FAMA-12 (D903): MA-5's pure calculation lives in a contract so the browser can run it; the
// application's interpret scope recomputes with the same code, and may import only these.
// FAMA-13 (D904) adds MA-6's, and FAMA-16 (D935) FA-6's bank reconciliation, on the same terms.
// FAMA-14 (D922) adds FA-5's ratios, which the `statements` scope recomputes.
// FAMA-15 (D923) adds MA-7's activity costing, which the `activityCosting` scope recomputes.
const applicationContracts = new Set([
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
]);
// REFAC-46b (D800): lazy routes must pull only the contract domains they use.
const webForbidden = new Set(["@erp/core/contracts", "@erp/core/contracts/openapi"]);
// AI-LAZY (D855): browsers keep a failed module fetch, so the journal AI panel's [Retry] imports its
// failed chunk again under a fresh, validated URL. Only this file may, and only once.
const computedImportFiles = new Set(["packages/web/src/journals/ai-panel-slot.tsx"]);
const builtins = new Set(builtinModules.map((name) => name.replace(/^node:/, "")));
const projectOf = (file) =>
  Object.entries(projects).find(([, prefix]) => file.startsWith(prefix))?.[0] ??
  (file.startsWith("packages/core/src/") ? "core" : undefined);
const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));

export function checkImportBoundaries(file, text) {
  const normalized = file.replaceAll("\\", "/"),
    owner = projectOf(normalized);
  if (!owner) return [];
  const ast = parse(text, {
    sourceType: "module",
    sourceFilename: file,
    createImportExpressions: true,
    plugins: /\.[jt]sx$/.test(file)
      ? ["typescript", "decorators-legacy", "jsx"]
      : ["typescript", "decorators-legacy"],
  });
  const violations = [];
  const report = (node, reason) =>
    violations.push({ file: normalized, line: node.loc.start.line, reason });
  let computedImportAllowed = computedImportFiles.has(normalized);
  const dependency = (node, specifier) => {
    if (!specifier || specifier.type !== "StringLiteral") {
      if (node.type === "ImportExpression" && computedImportAllowed) {
        computedImportAllowed = false;
        return;
      }
      report(node, "Computed module dependencies are not allowed in checked source.");
      return;
    }
    const name = specifier.value;
    if (owner === "web" && webForbidden.has(name)) {
      report(node, `web must import a contract domain subpath instead of ${name}.`);
      return;
    }
    if (
      owner === "infra" &&
      (name === "better-sqlite3" || name.startsWith("better-sqlite3/")) &&
      !normalized.startsWith("packages/infra/src/storage/") &&
      normalized !== "packages/infra/src/workers/entry.ts"
    )
      report(node, "Native SQLite imports are restricted to storage and the worker entry.");
    const destination = name.startsWith(".")
      ? projectOf(posix.normalize(posix.join(posix.dirname(normalized), name)))
      : (coreEntries[name] ??
        (/^@erp\/infra(?:\/|$)/.test(name)
          ? "infra"
          : /^@erp\/web(?:\/|$)/.test(name)
            ? "web"
            : undefined));
    if (owner === "application" && applicationContracts.has(name)) return;
    if (name.startsWith(".") || name.startsWith("@erp/")) {
      if (!destination || !edges[owner].includes(destination))
        report(node, `${owner} cannot import ${name}.`);
    } else if (
      !(owner === "infra" && builtins.has(name.replace(/^node:/, ""))) &&
      !external[owner].some((allowed) => name === allowed || name.startsWith(`${allowed}/`))
    ) {
      report(node, `${owner} cannot import external dependency: ${name}.`);
    }
  };
  const visit = (node) => {
    if (
      ["ImportDeclaration", "ExportNamedDeclaration", "ExportAllDeclaration"].includes(node.type)
    ) {
      if (node.source) dependency(node, node.source);
    } else if (
      node.type === "TSImportEqualsDeclaration" &&
      node.moduleReference.type === "TSExternalModuleReference"
    ) {
      dependency(node, node.moduleReference.expression);
    } else if (node.type === "ImportExpression") {
      dependency(node, node.source);
    } else if (node.type === "TSImportType") {
      dependency(node, node.argument);
    } else if (
      node.type === "CallExpression" &&
      (node.callee.type === "Import" ||
        (node.callee.type === "Identifier" && node.callee.name === "require"))
    ) {
      dependency(node, node.arguments[0]);
    }
    if (owner === "domain" && node.type === "Identifier" && browser.has(node.name)) {
      report(node, `Pure domain cannot access ambient runtime ${node.name}.`);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) {
        for (const child of value) if (child && typeof child.type === "string") visit(child);
      } else if (value && typeof value === "object" && typeof value.type === "string") visit(value);
    }
  };
  visit(ast);
  return violations;
}

function sourceFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = join(directory, entry.name);
    if (entry.isSymbolicLink())
      throw new Error(`Symbolic source entry is not allowed: ${entry.name}`);
    return entry.isDirectory()
      ? sourceFiles(file)
      : /\.(?:[cm]?[jt]s|[jt]sx)$/.test(entry.name)
        ? [file]
        : [];
  });
}

export function checkRepositoryBoundaries(root = repositoryRoot) {
  const files = [];
  for (const prefix of Object.values(projects)) {
    const directory = join(root, prefix);
    if (!existsSync(directory)) throw new Error(`Missing required source directory: ${prefix}`);
    const entry = lstatSync(directory);
    if (!entry.isDirectory() || entry.isSymbolicLink())
      throw new Error(`Invalid source directory: ${prefix}`);
    const found = sourceFiles(directory);
    if (!found.length) throw new Error(`Empty required source directory: ${prefix}`);
  }
  for (const prefix of ["packages/core/src", "packages/infra/src", "packages/web/src"]) {
    files.push(...sourceFiles(join(root, prefix)));
  }
  if (!files.length) throw new Error("Empty repository source scan cannot pass import boundaries.");
  return {
    files: files.map((file) => relative(root, file).replaceAll("\\", "/")),
    violations: files.flatMap((file) =>
      checkImportBoundaries(relative(root, file), readFileSync(file, "utf8")),
    ),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { files, violations } = checkRepositoryBoundaries();
  if (violations.length) {
    for (const violation of violations)
      console.error(`${violation.file}:${violation.line}: ${violation.reason}`);
    process.exitCode = 1;
  } else console.log(`Import boundaries passed for ${files.length} source files.`);
}
