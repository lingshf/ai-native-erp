import { test } from "vitest";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";
import * as boundaries from "../../../../scripts/check-boundaries.mjs";

const { checkImportBoundaries } = boundaries;
const required = [
  "packages/core/src/domain",
  "packages/core/src/application",
  "packages/core/src/contracts",
  "packages/core/src/textbook",
  "packages/infra/src",
  "packages/web/src",
];
function repositoryFixture(t) {
  const root = mkdtempSync(join(tmpdir(), "erp-boundary-regression-"));
  t.onTestFinished(() => rmSync(root, { recursive: true }));
  for (const project of required) {
    mkdirSync(join(root, project), { recursive: true });
    writeFileSync(join(root, project, "index.ts"), "export const present = true;");
  }
  return root;
}

test("pure domain rejects infrastructure and ambient browser access including type-only imports", () => {
  for (const source of [
    "import type { Pool } from 'pg';",
    "export { db } from '../../../infra/src/index.ts';",
    "import { x } from '@erp/core/application';",
    "const w = window;",
    "const f = await import('node:fs');",
  ]) {
    assert.ok(checkImportBoundaries("packages/core/src/domain/money.ts", source).length);
  }
  assert.deepEqual(
    checkImportBoundaries(
      "packages/core/src/domain/money.ts",
      "export const add = (a: bigint, b: bigint) => a + b;",
    ),
    [],
  );
});

test("application and web reject concrete or relative backdoors but allow their declared edges", () => {
  assert.ok(
    checkImportBoundaries(
      "packages/core/src/application/post.ts",
      "import { x } from '@erp/infra';",
    ).length,
  );
  for (const source of [
    "import { x } from '../../core/src/application/index.ts';",
    "import type { Post } from '@erp/core/domain';",
    "import { readFile } from 'node:fs';",
    "import Database from 'better-sqlite3';",
  ])
    assert.ok(checkImportBoundaries("packages/web/src/app.tsx", source).length);
  for (const file of ["main.ts", "http/query.ts", "workers/executor.ts"]) {
    for (const source of [
      "import Database from 'better-sqlite3';",
      "const db = require('better-sqlite3');",
      "const db = await import('better-sqlite3');",
    ])
      assert.ok(checkImportBoundaries(`packages/infra/src/${file}`, source).length);
  }
  for (const file of ["storage/sqlite.ts", "workers/entry.ts"])
    assert.deepEqual(
      checkImportBoundaries(`packages/infra/src/${file}`, "import Database from 'better-sqlite3';"),
      [],
    );
  assert.deepEqual(
    checkImportBoundaries(
      "packages/web/src/app.tsx",
      "import React from 'react'; import { healthSchema } from '@erp/core/contracts/shell'; import { labels } from './ui/index.ts';",
    ),
    [],
  );
  for (const source of [
    "import { StorageError } from '@erp/core/application/storage';",
    "import { accountFieldsSchema } from '@erp/core/contracts/master-data';",
    "import { migrationReportSchema } from '@erp/core/contracts/migration';",
  ])
    assert.deepEqual(checkImportBoundaries("packages/infra/src/legacy/reconcile.ts", source), []);
  assert.deepEqual(
    checkImportBoundaries(
      "packages/web/src/app.tsx",
      "import { migrationReportSchema } from '@erp/core/contracts/migration';",
    ),
    [],
  );
  for (const [file, source] of [
    ["packages/web/src/app.tsx", "import { StorageError } from '@erp/core/application/storage';"],
    [
      "packages/core/src/domain/money.ts",
      "import { migrationReportSchema } from '@erp/core/contracts/migration';",
    ],
    [
      "packages/core/src/contracts/health.ts",
      "import { StorageError } from '@erp/core/application/storage';",
    ],
  ])
    assert.ok(checkImportBoundaries(file, source).length, source);
  for (const source of [
    "import { x } from '@erp/core/application/index';",
    "import { x } from '@erp/core/application/trade-reporting';",
    "import { x } from '@erp/core/contracts/openapi';",
    "import { x } from '@erp/core/domain/money';",
    "import { x } from '@erp/core/application/../../../infra/src/main.ts';",
    "import { x } from '@erp/core/domain-extra';",
    "import { x } from '@erp/core/constructor';",
  ])
    assert.ok(
      checkImportBoundaries("packages/infra/src/legacy/reconcile.ts", source).length,
      source,
    );
});

test("REFAC-46b: web rejects the bare contracts barrel and OpenAPI but allows domain subpaths (D800)", () => {
  for (const source of [
    "import { healthSchema } from '@erp/core/contracts';",
    "import type { Account } from '@erp/core/contracts';",
    "export { accountSchema } from '@erp/core/contracts';",
    "const c = await import('@erp/core/contracts');",
    "type T = import('@erp/core/contracts').Account;",
    "import { openApiDocument } from '@erp/core/contracts/openapi';",
  ]) {
    const violations = checkImportBoundaries("packages/web/src/pages/Trade.tsx", source);
    assert.equal(violations.length, 1, source);
    assert.match(violations[0].reason, /contract domain subpath/, source);
  }
  for (const source of [
    "import { tradeDocumentSchema } from '@erp/core/contracts/trade-documents';",
    "import type { Account } from '@erp/core/contracts/master-data';",
    "import { fxRateSchema } from '@erp/core/contracts/fx';",
  ])
    assert.deepEqual(checkImportBoundaries("packages/web/src/pages/Trade.tsx", source), [], source);
  assert.deepEqual(
    checkImportBoundaries(
      "packages/infra/src/http/index.ts",
      "import { healthSchema } from '@erp/core/contracts';",
    ),
    [],
  );
});

test("INV-17a: only infra may import the inventory-counts application subpath (D803 item 7)", () => {
  const source = "import { InventoryCountService } from '@erp/core/application/inventory-counts';";
  for (const file of ["storage/inventory-count-repository.ts", "workers/entry.ts"])
    assert.deepEqual(checkImportBoundaries(`packages/infra/src/${file}`, source), [], file);
  for (const file of ["packages/web/src/app.tsx", "packages/core/src/contracts/health.ts"])
    assert.ok(checkImportBoundaries(file, source).length, file);
});

test("FAMA-01: textbook samples are pure data that only server code may import (D841)", () => {
  const source = "import { fa1ServiceCycle } from '@erp/core/textbook';";
  for (const file of [
    "packages/infra/src/http/demo.ts",
    "packages/core/src/application/textbook-generator.ts",
  ])
    assert.deepEqual(checkImportBoundaries(file, source), [], file);
  for (const file of [
    "packages/web/src/app.tsx",
    "packages/core/src/contracts/health.ts",
    "packages/core/src/domain/money.ts",
  ])
    assert.ok(checkImportBoundaries(file, source).length, file);
  for (const source of [
    "import type { Account } from '@erp/core/contracts/master-data';",
    "import { Money } from '@erp/core/domain';",
    "import { readFileSync } from 'node:fs';",
  ])
    assert.ok(checkImportBoundaries("packages/core/src/textbook/fa1.ts", source).length, source);
  assert.deepEqual(
    checkImportBoundaries(
      "packages/core/src/textbook/fa1.ts",
      "import type { JournalCycleScenario } from './types.ts';",
    ),
    [],
  );
});

test("computed dynamic imports and require cannot evade pure-layer checks", () => {
  for (const source of [
    "const x = require('pg');",
    "const x = import('p' + 'g');",
    "type Db = import('pg').Pool;",
    "import type { Db } from '@erp/infra';",
  ]) {
    assert.ok(checkImportBoundaries("packages/core/src/domain/value.ts", source).length);
  }
  assert.deepEqual(
    checkImportBoundaries(
      "packages/core/src/application/info.ts",
      "import type { Money } from '@erp/core/domain'; export interface RuntimeInfo { profile: 'local' }",
    ),
    [],
  );
});

test("AI-LAZY: only the journal AI panel slot may import one computed URL (D855)", () => {
  const slot = "packages/web/src/journals/ai-panel-slot.tsx";
  const computed = "const panel = await import(url);";
  assert.deepEqual(checkImportBoundaries(slot, computed), []);
  assert.equal(
    checkImportBoundaries(slot, `${computed}\nconst again = await import(url);`).length,
    1,
  );
  assert.equal(checkImportBoundaries(slot, "const x = require(url);").length, 1);
  assert.equal(checkImportBoundaries("packages/web/src/journals/other.tsx", computed).length, 1);
});

test("boundary parsing supports actual erasable TypeScript and JSX workspace syntax", () => {
  assert.deepEqual(
    checkImportBoundaries(
      "packages/infra/src/http/health.ts",
      "import type { FastifyInstance } from 'fastify'; export function health(server: FastifyInstance) { return server; }",
    ),
    [],
  );
  assert.deepEqual(
    checkImportBoundaries(
      "packages/web/src/app.tsx",
      "import React from 'react'; export const App = () => <main aria-label=\"runtime\" />;",
    ),
    [],
  );
});

test("all supported TypeScript and JavaScript source extensions are scanned", (t) => {
  const root = repositoryFixture(t);
  const extensions = ["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"];
  for (const extension of extensions) {
    writeFileSync(
      join(root, "packages", "core", "src", "application", `violation.${extension}`),
      "import { x } from '@erp/infra';",
    );
  }
  writeFileSync(
    join(root, "packages", "core", "src", "unlayered.ts"),
    "import { x } from '@erp/infra';",
  );
  const result = boundaries.checkRepositoryBoundaries(root);
  assert.equal(result.violations.length, extensions.length + 1);
  assert.equal(result.files.length, required.length + extensions.length + 1);
});

test("missing and empty required source projects cannot pass vacuously", (t) => {
  const root = repositoryFixture(t);
  rmSync(join(root, "packages", "core", "src", "application", "index.ts"));
  assert.throws(
    () => boundaries.checkRepositoryBoundaries(root),
    /Empty required source directory/,
  );
  rmSync(join(root, "packages", "core", "src", "application"), { recursive: true });
  assert.throws(
    () => boundaries.checkRepositoryBoundaries(root),
    /Missing required source directory/,
  );
});

test("CLI resolves its own repository regardless of the invoking working directory", () => {
  const checker = fileURLToPath(
    new URL("../../../../scripts/check-boundaries.mjs", import.meta.url),
  );
  const cwd = fileURLToPath(new URL("../../../../packages/", import.meta.url));
  const result = spawnSync(process.execPath, [checker], { cwd, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /passed for [1-9]\d* source files/);
});

test("Local Vite serves same-origin assets without reflecting cross-origin CORS headers", async (t) => {
  const web = new URL("../../../../packages/web/", import.meta.url);
  const require = createRequire(new URL("package.json", web));
  const { createServer } = await import(pathToFileURL(require.resolve("vite")).href);
  const server = await createServer({
    root: fileURLToPath(web),
    configFile: fileURLToPath(new URL("vite.config.ts", web)),
    logLevel: "silent",
    server: { host: "127.0.0.1", port: 0, strictPort: true },
  });
  t.onTestFinished(() => server.close());
  await server.listen();
  const address = server.httpServer.address();
  assert.ok(address && typeof address === "object");
  const origin = `http://127.0.0.1:${address.port}`;
  for (const source of [origin, "http://127.0.0.1:5188", "https://example.invalid"]) {
    const response = await fetch(origin, { headers: { Origin: source, Connection: "close" } });
    await response.arrayBuffer();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(response.headers.get("access-control-allow-credentials"), null);
  }
});

test("application may import only the flexible-budget contract (FAMA-12, D903)", () => {
  const file = "packages/core/src/application/management-accounting/flexible-budget.ts";
  assert.deepEqual(
    checkImportBoundaries(file, "export { x } from '@erp/core/contracts/flexible-budget';"),
    [],
  );
  for (const source of [
    "import { x } from '@erp/core/contracts/variance';",
    "import { x } from '@erp/core/contracts';",
    "import { x } from '../../contracts/flexible-budget.ts';",
  ])
    assert.ok(checkImportBoundaries(file, source).length, source);
  assert.ok(
    checkImportBoundaries(
      "packages/core/src/domain/money.ts",
      "import { x } from '@erp/core/contracts/flexible-budget';",
    ).length,
  );
});

test("application may import the capital-budgeting contract too (FAMA-13, D904)", () => {
  const file = "packages/core/src/application/management-accounting/capital-budgeting.ts";
  assert.deepEqual(
    checkImportBoundaries(file, "export { x } from '@erp/core/contracts/capital-budgeting';"),
    [],
  );
  assert.ok(
    checkImportBoundaries(file, "import { x } from '../../contracts/capital-budgeting.ts';").length,
  );
});
