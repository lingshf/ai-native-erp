// AI-31 (D1167 ①) acceptance 2: the primary-key reads of each outcome, the company read included —
// 2 for any row, 1 for an unknown company, 2 for an unknown row or another revision — and none
// for a request the contract refuses.
import { afterEach, describe, expect, it } from "vitest";
import type { MasterDataRepository } from "../../src/application/index.ts";
import {
  acceptsTradeConfig,
  readTradeConfigContext,
} from "../../src/application/ai-interpret-scopes/trade-config.ts";
import { aiInterpretServerRequestSchema } from "../../src/contracts/ai-interpret-request.ts";
import { aiHttpFixture } from "../../../infra/test/support/ai-http.ts";
import {
  seedTradeRows,
  tradeConfigBody,
  tradeRows,
  tradeScope,
} from "../../../infra/test/support/ai-interpret-trade-config.ts";

type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;
let fixture: Fixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
});

async function seeded() {
  fixture = await aiHttpFixture({ complete: async () => "unused" }, "copilot");
  await seedTradeRows(fixture);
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
      return readTradeConfigContext(counted, tradeConfigBody(scope, company) as never);
    })
    .then(
      () => "read",
      (error: { code?: string }) => error.code,
    );
  return { outcome, calls };
}

/** The company, then the row; referenced objects are never read. */
const rowReads = ["company", "tradeConfig"];

describe("readTradeConfigContext", () => {
  it("AC2: 2 reads for a row of every kind, whatever it references", async () => {
    const target = await seeded();
    const { party, product, apProfile, terms, taxCode } = tradeRows;
    for (const row of [party, product, apProfile, terms, taxCode])
      expect(await countedRead(target, tradeScope(row))).toEqual({
        outcome: "read",
        calls: rowReads,
      });
  }, 60_000);

  it("AC2: 1 read for an unknown company, 2 for an unknown row or another revision", async () => {
    const target = await seeded();
    const { terms } = tradeRows;
    expect(await countedRead(target, tradeScope(terms), "NONE")).toEqual({
      outcome: "NOT_FOUND",
      calls: ["company"],
    });
    expect(await countedRead(target, { ...tradeScope(terms), code: "NONE" })).toEqual({
      outcome: "NOT_FOUND",
      calls: rowReads,
    });
    expect(await countedRead(target, tradeScope(terms, 2))).toEqual({
      outcome: "CONFLICT",
      calls: rowReads,
    });
  }, 60_000);
});

describe("the tradeConfig request contract", () => {
  const scope = tradeScope(tradeRows.terms);
  const refused = [
    { ...scope, configKind: "tradeRule" },
    { ...scope, code: "n30" },
    { ...scope, code: "" },
    { ...scope, code: "X".repeat(61) },
    { ...scope, revision: 0 },
    { ...scope, revision: 1.5 },
    { ...scope, dimension: "DEPT" },
    { ...scope, extra: 1 },
  ];

  it("AC2: refuses a bad scope before the service reads anything (0 reads)", () => {
    expect(aiInterpretServerRequestSchema.safeParse(tradeConfigBody(scope)).success).toBe(true);
    for (const bad of refused) {
      const request = tradeConfigBody(bad);
      expect(aiInterpretServerRequestSchema.safeParse(request).success, JSON.stringify(bad)).toBe(
        false,
      );
    }
  });

  it("the service's own guard refuses an unknown kind, an empty or long code and revision 0", () => {
    for (const bad of [refused[0], refused[2], refused[3], refused[4]])
      expect(acceptsTradeConfig(tradeConfigBody(bad) as never)).toBe(false);
    expect(acceptsTradeConfig(tradeConfigBody(scope) as never)).toBe(true);
  });
});
