// FX-14 acceptance 8: receipts stored before FX-14 carry no `realizedEffect`. Following D657, the
// base-shaped receipts are made by stripping the field from the stored JSON (E3, E5, E8–E11 and a
// cancellation); the production worker and HTTP API then answer each same-key retry with 201 and
// each list or detail read with the directions of acceptance 1, writing nothing. A batched read
// fills a multi-row settlement with one `openItemSides` call, which no new receipt ever needs.
import { tradeActionReceiptSchema, tradeSettlementReceiptSchema } from "@erp/core/contracts";
import type { TradeActionCommand, TradeFxItemShare } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { storeAsBase, tableHash } from "../support/fx-legacy-receipts.ts";
import { fxRealizedExamples } from "../support/fx-realized-examples.ts";
import { seedFxSettlementTemplate } from "../support/fx-settlement-steps.ts";
import { type Call, overApi } from "../support/fx-worker-api.ts";
import { inventorySteps, useInventoryLedger } from "../support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx14-legacy", seedFxSettlementTemplate);
const examples = fxRealizedExamples(env);
const { countedCalls } = inventorySteps(env);
const company = "DEFAULT";

type Shares = readonly TradeFxItemShare[];
type Stored = {
  command: TradeActionCommand;
  receipt: {
    idempotencyKey: string;
    changes: { before: unknown; after: { itemId: string } }[];
  };
};
type Body = { fx?: { items?: Shares } };
/** Each row's direction; a row without the field reads `missing`, so absence can never pass. */
const effects = (body: Body) =>
  (body.fx?.items ?? []).map((row) =>
    Object.hasOwn(row, "realizedEffect") ? row.realizedEffect : "missing",
  );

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
  const records = (
    await examples.steps.rows<{ id: string; record: string }>(
      "SELECT action_id id, record FROM trade_actions",
    )
  ).map(({ id, record }) => ({ id, ...(JSON.parse(record) as Stored) }));
  const commands = new Map(records.map(({ id, command }) => [id, command]));
  /** The key of the action that created each advance and credit note, with no FX rows. */
  const creations = Object.fromEntries(
    records.flatMap(({ receipt }) =>
      receipt.changes
        .filter((change) => change.before === null)
        .map((change) => [change.after.itemId, receipt.idempotencyKey]),
    ),
  );
  const acted = (step: typeof e8) =>
    action(step, commands.get(step.receipt.actionId) as TradeActionCommand);
  return {
    items: {
      e3: e3.id,
      e5: e5.ids,
      e9: e9.ids as [string, string],
      e11: e11.ids as [string, string],
      cancelled: cancel.receipt.changes[0]?.after.itemId as string,
    },
    creations,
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

type Items = Awaited<ReturnType<typeof confirmedExamples>>["items"];
/**
 * Every read URL with exactly the receipts it must list: retries by name, and the creating action
 * of an advance or credit note by its item id (no FX rows). Credit notes and advances have no
 * invoice detail.
 */
function exactReads({ e3, e5, e9, e11, cancelled }: Items): [string, string[]][] {
  const invoice = (id: string) => `/api/v1/trade/invoices/${id}?company=${company}`;
  const report = (id: string) =>
    `/api/v1/trade/reports/open-items/${id}?company=${company}&month=2026-07`;
  const actions = (id: string) => `/api/v1/trade/open-items/${id}/actions?company=${company}`;
  const all = (id: string, names: string[], listed = names): [string, string[]][] => [
    [invoice(id), names],
    [report(id), names],
    [actions(id), listed],
  ];
  const created = (id: string, names: string[]): [string, string[]][] => [
    [report(id), [id, ...names]],
    [actions(id), [id, ...names]],
  ];
  return [
    ...all(e3, ["E3", "E8"], ["E8"]),
    ...e5.flatMap((id) => all(id, ["E5"], [])),
    ...all(e9[1], ["E9", "E10"]),
    ...created(e9[0], ["E9", "E10"]),
    ...all(e11[1], ["E11"]),
    ...created(e11[0], ["E11"]),
    ...created(cancelled, ["cancel"]),
  ];
}

describe("FX-14 acceptance 8: receipts stored before FX-14", () => {
  it("retries and reads them with their directions over HTTP, writing nothing", async () => {
    const { items, retries, creations } = await confirmedExamples();
    expect(retries.E3.effects).toEqual(["loss"]);
    expect(retries.E8.effects).toEqual(["gain"]);
    expect(retries.E10.effects.filter((effect) => effect !== "none")).toEqual(["loss"]);
    const listed: Record<string, [string, unknown[]]> = Object.fromEntries([
      ...Object.entries(retries).map(([name, r]) => [name, [r.body.idempotencyKey, r.effects]]),
      ...Object.entries(creations).map(([itemId, key]) => [itemId, [key, []]]),
    ]);
    await storeAsBase(env.ledger.filename);
    const before = await tableHash(env.ledger.filename);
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
      for (const [url, names] of exactReads(items)) {
        const reply = await call("GET", url);
        expect(reply.status, `${url} ${JSON.stringify(reply.body)}`).toBe(200);
        const want = Object.fromEntries(names.map((name) => listed[name] ?? []));
        expect(readEffects(reply.body as never), url).toEqual(want);
      }
    });
    expect(await tableHash(env.ledger.filename)).toBe(before);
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
    await storeAsBase(env.ledger.filename);
    const replay = await countedCalls(methods, () =>
      env.ledger.service.confirmSettlement(retries.E5.body as never),
    );
    expect(replay).toEqual({ openItemSides: 1, openItem: 0 });
  });
});
