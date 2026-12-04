// FX-14 acceptance 8: receipts stored before FX-14 carry no `realizedEffect`. Following D657, the
// base-shaped receipts are made by stripping the field from the stored JSON (E3, E5, E8–E11 and a
// cancellation); the production worker and HTTP API then answer each same-key retry with 201 and
// each list or detail read with the directions of acceptance 1, writing nothing. A batched read
// fills a multi-row settlement with one `openItemSides` call, which no new receipt ever needs.
import { createHash } from "node:crypto";
import { tradeActionReceiptSchema, tradeSettlementReceiptSchema } from "@erp/core/contracts";
import type { TradeActionCommand, TradeFxItemShare } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { withoutTrigger, withRaw } from "../support/fx-amounts-fixture.ts";
import { fxRealizedExamples } from "../support/fx-realized-examples.ts";
import { seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { type Call, overApi } from "../support/fx-worker-api.ts";
import { inventorySteps, useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx14-legacy", seedFxSettlementTemplate);
const examples = fxRealizedExamples(env);
const { countedCalls } = inventorySteps(env);
const company = "DEFAULT";

type Shares = readonly TradeFxItemShare[];
type Body = { fx?: { items?: Shares } };
const effects = (body: Body) => (body.fx?.items ?? []).map((row) => row.realizedEffect);
const strip = (body: Body) => {
  for (const row of body.fx?.items ?? [])
    delete (row as { realizedEffect?: unknown }).realizedEffect;
};

/** Removes `realizedEffect` from every stored payment and action receipt, as the base build wrote them. */
async function storeAsBase() {
  await withRaw(env.ledger.filename, (db) => {
    const payments = db.prepare("SELECT payment_id id, receipt FROM trade_payments").all() as {
      id: string;
      receipt: string;
    }[];
    withoutTrigger(db, "trade_payments_no_update", () => {
      for (const { id, receipt } of payments) {
        const body = JSON.parse(receipt) as Body;
        strip(body);
        db.prepare("UPDATE trade_payments SET receipt=? WHERE payment_id=?").run(
          JSON.stringify(body),
          id,
        );
      }
    });
    const actions = db.prepare("SELECT sequence, record FROM trade_actions").all() as {
      sequence: number;
      record: string;
    }[];
    withoutTrigger(db, "trade_actions_no_update", () => {
      for (const { sequence, record } of actions) {
        const body = JSON.parse(record) as { receipt: Body };
        strip(body.receipt);
        db.prepare("UPDATE trade_actions SET record=? WHERE sequence=?").run(
          JSON.stringify(body),
          sequence,
        );
      }
    });
  });
}

/**
 * A hash of every row of every table: journals, open items, share rows and receipt JSON alike. Only
 * `write_seq` is left out: it counts write transactions, and a replay runs in one as before FX-14.
 */
const tableHash = () =>
  withRaw(env.ledger.filename, (db) => {
    const hash = createHash("sha256");
    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name<>'write_seq' ORDER BY name",
      )
      .all() as { name: string }[];
    for (const { name } of tables)
      hash.update(name).update(JSON.stringify(db.prepare(`SELECT * FROM "${name}"`).all()));
    return hash.digest("hex");
  });

/** The examples of acceptance 8, each with what it confirmed and the directions it answered. */
async function confirmedExamples() {
  await examples.setUp();
  const e3 = await examples.E3();
  const e5 = await examples.E5();
  const e8 = await examples.reverseSettlement(e3);
  const e9 = await examples.E9();
  const e10 = await examples.reverseNetting(e9);
  const e11 = await examples.E11();
  const cancel = await examples.cancelledAdvance();
  const settlement = (step: typeof e3) => ({
    url: "/api/v1/trade/settlements",
    body: {
      command: step.command,
      fingerprint: step.receipt.fingerprint,
      rate: { validFrom: step.receipt.fx?.rate.validFrom, version: step.receipt.fx?.rate.version },
      idempotencyKey: step.receipt.idempotencyKey,
      confirmation: "POST",
    },
    effects: effects(step.receipt as Body),
  });
  const action = (step: typeof e8, command: TradeActionCommand) => ({
    url: "/api/v1/trade/actions",
    body: {
      command,
      fingerprint: step.receipt.fingerprint,
      idempotencyKey: step.receipt.idempotencyKey,
      confirmation: "POST",
    },
    effects: effects(step.receipt as Body),
  });
  const commands = new Map(
    (
      await examples.steps.rows<{ id: string; record: string }>(
        "SELECT action_id id, record FROM trade_actions",
      )
    ).map(({ id, record }) => [
      id,
      (JSON.parse(record) as { command: TradeActionCommand }).command,
    ]),
  );
  const acted = (step: typeof e8) =>
    action(step, commands.get(step.receipt.actionId) as TradeActionCommand);
  return {
    items: { e3: e3.id, e5: e5.ids, e9: e9.ids, e11: e11.ids },
    retries: {
      E3: settlement(e3),
      E5: settlement(e5),
      E8: acted(e8),
      E9: acted(e9),
      E10: acted(e10),
      E11: acted(e11),
      cancel: acted(cancel),
    },
  };
}

/** Effects per receipt idempotency key in a list or detail body. */
function readEffects(
  body: { settlements?: Body[]; actions?: { receipt: Body }[] } | { receipt: Body }[],
) {
  const records = Array.isArray(body) ? body : (body.actions ?? []);
  const receipts = [
    ...(Array.isArray(body) ? [] : (body.settlements ?? [])),
    ...records.map((r) => r.receipt),
  ];
  return Object.fromEntries(
    receipts.map((receipt) => [
      (receipt as { idempotencyKey: string }).idempotencyKey,
      effects(receipt),
    ]),
  );
}

describe("FX-14 acceptance 8: receipts stored before FX-14", () => {
  it("retries and reads them with their directions over HTTP, writing nothing", async () => {
    const { items, retries } = await confirmedExamples();
    expect(retries.E3.effects).toEqual(["loss"]);
    expect(retries.E8.effects).toEqual(["gain"]);
    expect(retries.E10.effects.filter((effect) => effect !== "none")).toEqual(["loss"]);
    await storeAsBase();
    const before = await tableHash();
    const expected = Object.fromEntries(
      Object.values(retries).map(({ body, effects }) => [body.idempotencyKey, effects]),
    );
    await overApi(env, async (call: Call) => {
      for (const [name, retry] of Object.entries(retries)) {
        const reply = await call("POST", retry.url, retry.body);
        expect(reply.status, `${name} ${JSON.stringify(reply.body)}`).toBe(201);
        const schema = retry.url.endsWith("settlements")
          ? tradeSettlementReceiptSchema
          : tradeActionReceiptSchema;
        expect(effects(schema.parse(reply.body) as Body), name).toEqual(retry.effects);
        const stale = { ...retry.body, fingerprint: "f".repeat(64) };
        expect((await call("POST", retry.url, stale)).status, name).toBe(409);
      }
      const reads = [
        ...[items.e3, ...items.e5, items.e9[1], items.e11[1]].flatMap((id) => [
          `/api/v1/trade/invoices/${id}?company=${company}`,
          `/api/v1/trade/reports/open-items/${id}?company=${company}&month=2026-07`,
        ]),
        ...[...items.e9, ...items.e11].map(
          (id) => `/api/v1/trade/open-items/${id}/actions?company=${company}`,
        ),
      ];
      for (const url of reads) {
        const reply = await call("GET", url);
        expect(reply.status, `${url} ${JSON.stringify(reply.body)}`).toBe(200);
        for (const [key, read] of Object.entries(readEffects(reply.body as never)))
          if (key in expected) expect(read, url).toEqual(expected[key]);
      }
    });
    expect(await tableHash()).toBe(before);
  });

  it("fills a two-row settlement with one openItemSides call; new receipts need none", async () => {
    const { retries } = await confirmedExamples();
    const fresh = await countedCalls(["openItemSides"], async () => {
      await examples.E1();
      await env.ledger.service.confirmSettlement(retries.E5.body as never);
      const target = (retries.E9.body.command as { targetId: string }).targetId;
      await env.ledger.service.actions(company, target);
      await env.ledger.service.detail(company, target);
    });
    expect(fresh).toEqual({ openItemSides: 0 });
    const methods = ["openItemSides", "openItem"];
    await storeAsBase();
    const replay = await countedCalls(methods, () =>
      env.ledger.service.confirmSettlement(retries.E5.body as never),
    );
    expect(replay).toEqual({ openItemSides: 1, openItem: 0 });
  });
});
