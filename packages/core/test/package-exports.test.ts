import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as application from "@erp/core/application";
import * as inventoryCounts from "@erp/core/application/inventory-counts";
import * as applicationStorage from "@erp/core/application/storage";
import * as contracts from "@erp/core/contracts";
import * as contractsMasterData from "@erp/core/contracts/master-data";
import * as contractsMigration from "@erp/core/contracts/migration";

const subpaths = {
  "./application/storage": "./src/application/storage.ts",
  "./contracts/master-data": "./src/contracts/master-data.ts",
  "./contracts/migration": "./src/contracts/migration.ts",
};

test("narrow subpaths resolve to the same modules the barrels re-export", () => {
  assert.equal(applicationStorage.StorageError, application.StorageError);
  assert.equal(contractsMigration.migrationReportSchema, contracts.migrationReportSchema);
  assert.equal(contractsMigration.migrationStatusSchema, contracts.migrationStatusSchema);
  assert.equal(contractsMasterData.accountFieldsSchema, contracts.accountFieldsSchema);
});

const inventoryCountsTarget = "./src/application/inventory-counts.ts";

test("only the exact subpaths are added and the three narrow ones import nothing beyond zod", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.deepEqual(manifest.exports, {
    "./domain": "./src/domain/index.ts",
    "./application": "./src/application/index.ts",
    "./contracts": "./src/contracts/index.ts",
    ...subpaths,
    "./application/inventory-counts": inventoryCountsTarget,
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
  const pending = [new URL(`../${inventoryCountsTarget}`, import.meta.url)];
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
  assert.ok(seen.size > 1);
});

/** Static `from` clauses, side-effect `import "x"` and literal dynamic `import("x")`. */
function specifiersOf(source: string) {
  const pattern = /\bfrom\s+["']([^"']+)["']|\bimport\s*(?:\(\s*)?["']([^"']+)["']/g;
  return [...source.matchAll(pattern)].map((match) => match[1] ?? match[2]);
}

test("specifiersOf finds static, side-effect and dynamic imports", () => {
  const source = `import a from "./a.ts";\nimport "./side.ts";\nimport'./tight.ts';\nexport * from "./b.ts";\nawait import("./c.ts");`;
  assert.deepEqual(specifiersOf(source), ["./a.ts", "./side.ts", "./tight.ts", "./b.ts", "./c.ts"]);
});
