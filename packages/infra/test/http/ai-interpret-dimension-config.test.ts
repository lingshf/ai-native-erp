import { interpretInstruction } from "@erp/core/application";
import type { AccountInput, DimensionConfig } from "@erp/core/domain";
import { afterEach, expect, it } from "vitest";
import { DemoAiAdapter } from "../../src/demo-ai.ts";
import { aiHttpFixture } from "../support/ai-http.ts";
import { recordingPort } from "../support/ai-intent.ts";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  dimensionAccounts,
  dimensionConfigBody,
  dimensionRows,
  dimensionScope,
  orphanBalance,
  seedDimensionRows,
} from "../support/ai-interpret-dimension-config.ts";

// AI-29 `dimensionConfig` (D1121) AC1, AC2: the whitelist of each kind, key by key, with each
// related object present and missing, and the statuses that never reach the AI.
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});
async function start() {
  const adapter = recordingPort(new DemoAiAdapter());
  fixture = await aiHttpFixture(adapter.port, "demo");
  await seedDimensionRows(fixture);
  return { target: fixture, adapter };
}
type Started = Awaited<ReturnType<typeof start>>;

async function context({ target, adapter }: Started, row: DimensionConfig, company = "AI") {
  await askInterpret(target, dimensionConfigBody(dimensionScope(row), company));
  return adapter.calls.at(-1)?.context as Record<string, unknown>;
}

/** The keys every kind shares, then the row's own. */
const sent = (row: DimensionConfig, own: object) => ({
  scope: "dimensionConfig",
  teaching: true,
  language: "zh",
  configKind: row.kind,
  code: row.code,
  active: row.active,
  from: row.from,
  to: row.to,
  ...own,
});
const account = ({ code, name, category, purpose, active }: AccountInput) => ({
  code,
  name,
  category,
  purpose,
  active,
});

it("AC1: sends each kind's whitelist, key by key", async () => {
  const started = await start();
  const rows = dimensionRows;
  const { general, clearing } = dimensionAccounts;
  expect(await context(started, rows.dimension)).toStrictEqual(
    sent(rows.dimension, { name: "Department" }),
  );
  expect(await context(started, rows.value)).toStrictEqual(
    sent(rows.value, {
      name: "Sales",
      parent: { code: "DEPT", name: "Department", active: true },
    }),
  );
  expect(await context(started, rows.ledgerDefaults)).toStrictEqual(
    sent(rows.ledgerDefaults, { level: "ledger", values: { DEPT: "D01" } }),
  );
  expect(await context(started, rows.accountDefaults)).toStrictEqual(
    sent(rows.accountDefaults, {
      level: "account",
      account: account(general),
      values: { DEPT: null },
    }),
  );
  expect(await context(started, rows.derivation)).toStrictEqual(
    sent(rows.derivation, { when: { DEPT: "D01" }, values: { SITE: "HQ" }, mode: "fill" }),
  );
  expect(await context(started, rows.balance)).toStrictEqual(
    sent(rows.balance, { dimension: "DEPT", account: account(clearing) }),
  );
  expect(started.adapter.calls.at(-1)?.instruction).toBe(
    interpretInstruction(true, "dimensionConfig"),
  );
}, 60_000);

it("AC1: a structure sends 20 combinations and 20 conditional rules, and counts the rest", async () => {
  const started = await start();
  const { structure } = dimensionRows;
  expect(await context(started, structure)).toStrictEqual(
    sent(structure, {
      account: account(dimensionAccounts.general),
      required: ["DEPT"],
      optional: ["SITE"],
      forbidden: [],
      fixed: { SITE: "HQ" },
      allowed: structure.allowed.slice(0, 20),
      omittedAllowed: 5,
      conditionals: structure.conditionals.slice(0, 20),
      omittedConditionals: 5,
    }),
  );
}, 60_000);

it("AC1: a missing parent dimension or account is sent as null", async () => {
  const started = await start();
  const rows = dimensionRows;
  expect((await context(started, rows.orphanValue)).parent).toBeNull();
  for (const row of [rows.orphanStructure, rows.orphanDefaults])
    expect((await context(started, row)).account).toBeNull();
  expect(await context(started, orphanBalance, "DEFAULT")).toStrictEqual(
    sent(orphanBalance, { dimension: "DEPT", account: null }),
  );
}, 60_000);

it("AC1: the serialized context has no revision, company name or balance", async () => {
  const started = await start();
  for (const row of Object.values(dimensionRows)) {
    const text = JSON.stringify(await context(started, row));
    for (const hidden of ["revision", "Synthetic", "amount"]) expect(text).not.toContain(hidden);
  }
}, 60_000);

it("AC2: 404 for an unknown company or row, 409 for another revision, 400 for a bad scope, no AI", async () => {
  const { target, adapter } = await start();
  const status = async (request: object) => (await target.send("interpret", request)).status;
  const { dimension, value } = dimensionRows;
  expect(await status(dimensionConfigBody(dimensionScope(dimension), "NONE"))).toBe(404);
  expect(await status(dimensionConfigBody({ ...dimensionScope(dimension), code: "NONE" }))).toBe(
    404,
  );
  expect(await status(dimensionConfigBody(dimensionScope(dimension, 2)))).toBe(409);
  for (const scope of [
    { ...dimensionScope(value), dimension: undefined },
    { ...dimensionScope(dimension), dimension: "DEPT" },
    { ...dimensionScope(dimension), revision: 0 },
    { ...dimensionScope(dimension), extra: 1 },
  ])
    expect(await status(dimensionConfigBody(scope))).toBe(400);
  expect(adapter.calls).toEqual([]);
}, 60_000);
