// AI-29 (D1121 ②) AC2: the primary-key reads of each outcome, the company read included — 2 for a
// row with no related object, 3 for one with, 1 for an unknown company, 2 for an unknown row or
// another revision — and none for a request the contract refuses.
import { afterEach, describe, expect, it } from "vitest";
import type { MasterDataRepository } from "../../src/application/index.ts";
import {
  acceptsDimensionConfig,
  readDimensionConfigContext,
} from "../../src/application/ai-interpret-scopes/dimension-config.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import type { DimensionConfig } from "../../src/domain/index.ts";
import { aiHttpFixture } from "../../../infra/test/support/ai-http.ts";
import {
  dimensionConfigBody,
  dimensionRows,
  dimensionScope,
  orphanBalance,
  seedDimensionRows,
} from "../../../infra/test/support/ai-interpret-dimension-config.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

async function seeded() {
  fixture = await aiHttpFixture({ complete: async () => "unused" }, "copilot");
  await seedDimensionRows(fixture);
  return fixture;
}

/** Reads the context through a repository that records every call, and the outcome. */
async function countedRead(target: Fixture, scope: object, company = "AI") {
  const calls: string[] = [];
  const outcome = await target.store
    .read((repo) => {
      const counted = new Proxy(repo, {
        get(object, key, receiver) {
          const value = Reflect.get(object, key, receiver);
          if (typeof value !== "function") return value;
          return (...args: unknown[]) => {
            calls.push(String(key));
            return value.apply(object, args);
          };
        },
      }) as MasterDataRepository;
      return readDimensionConfigContext(counted, dimensionConfigBody(scope, company) as never);
    })
    .then(
      () => "read",
      (error: { code?: string }) => error.code,
    );
  return { outcome, calls };
}

const scopeOf = (row: DimensionConfig) => dimensionScope(row);
/** The company, then the row. */
const rowReads = ["company", "dimension"];

describe("readDimensionConfigContext", () => {
  it("AC2: 2 reads for a dimension, a derivation and the ledger's defaults", async () => {
    const target = await seeded();
    const { dimension, derivation, ledgerDefaults } = dimensionRows;
    for (const row of [dimension, derivation, ledgerDefaults])
      expect(await countedRead(target, scopeOf(row))).toEqual({ outcome: "read", calls: rowReads });
  }, 60_000);

  it("AC2: 3 reads for a row with a related object, whether or not it exists", async () => {
    const target = await seeded();
    const rows = dimensionRows;
    for (const row of [rows.value, rows.orphanValue])
      expect(await countedRead(target, scopeOf(row))).toEqual({
        outcome: "read",
        calls: [...rowReads, "dimension"],
      });
    const accounts = [rows.structure, rows.orphanStructure, rows.accountDefaults, rows.balance];
    for (const row of [...accounts, rows.orphanDefaults])
      expect(await countedRead(target, scopeOf(row))).toEqual({
        outcome: "read",
        calls: [...rowReads, "account"],
      });
    expect(await countedRead(target, scopeOf(orphanBalance), "DEFAULT")).toEqual({
      outcome: "read",
      calls: [...rowReads, "account"],
    });
  }, 60_000);

  it("AC2: 1 read for an unknown company, 2 for an unknown row or another revision", async () => {
    const target = await seeded();
    const { dimension } = dimensionRows;
    expect(await countedRead(target, scopeOf(dimension), "NONE")).toEqual({
      outcome: "NOT_FOUND",
      calls: ["company"],
    });
    expect(await countedRead(target, { ...scopeOf(dimension), code: "NONE" })).toEqual({
      outcome: "NOT_FOUND",
      calls: rowReads,
    });
    expect(await countedRead(target, dimensionScope(dimension, 2))).toEqual({
      outcome: "CONFLICT",
      calls: rowReads,
    });
  }, 60_000);
});

describe("the dimensionConfig request contract", () => {
  const scope = scopeOf(dimensionRows.value);
  const refused = [
    { ...scope, dimension: undefined },
    { ...scopeOf(dimensionRows.dimension), dimension: "DEPT" },
    { ...scopeOf(dimensionRows.balance), dimension: "DEPT" },
    { ...scope, code: "d01" },
    { ...scopeOf(dimensionRows.dimension), code: "1DEPT" },
    { ...scope, revision: 0 },
    { ...scope, configKind: "rule" },
    { ...scope, extra: 1 },
  ];

  it("AC2: refuses a bad scope before the service reads anything (0 reads)", () => {
    expect(aiInterpretServerRequestSchema.safeParse(dimensionConfigBody(scope)).success).toBe(true);
    for (const bad of refused) {
      const request = dimensionConfigBody(bad);
      expect(aiInterpretServerRequestSchema.safeParse(request).success, JSON.stringify(bad)).toBe(
        false,
      );
    }
  });

  it("the service's own guard refuses a value without its dimension and a dimension elsewhere", () => {
    for (const bad of refused.slice(0, 3))
      expect(acceptsDimensionConfig(dimensionConfigBody(bad) as never)).toBe(false);
    expect(acceptsDimensionConfig(dimensionConfigBody(scope) as never)).toBe(true);
  });
});
