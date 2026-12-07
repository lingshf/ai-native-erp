import Database from "better-sqlite3";
import { expect, it } from "vitest";
import { fa2Merchandising } from "@erp/core/textbook";
import { askInterpret } from "../support/ai-interpret.ts";
import {
  inventoryBody,
  inventoryInterpretHarness,
  NOTEBOOK,
  postNotebookSurplus,
  sentContext,
} from "../support/ai-interpret-inventory-http.ts";
import { expectNoWritesTo } from "../support/company-db-snapshot.ts";

// AI-15 (D995) AC 1, 2, 4, 5 and 7 on FA-2's NOTEBOOK: a receipt of 200 at 10.00, an issue of 150
// and a sales return of 10 leave two layers, 50 / 500.00 and 10 / 100.00, which add up to the
// balance of 60 / 600.00 (hand-checked constants, listed in the PR).
const start = inventoryInterpretHarness();

const receiptLayer = {
  sequence: 1,
  receivedOn: "2026-01-05",
  originalQuantity: "200",
  originalCost: "2000.00",
  remainingQuantity: "50",
  remainingCost: "500.00",
};
const returnLayer = {
  sequence: 3,
  receivedOn: "2026-01-15",
  originalQuantity: "10",
  originalCost: "100.00",
  remainingQuantity: "10",
  remainingCost: "100.00",
};
const receipt = { kind: "receipt", count: 1, quantity: "200", value: "2000.00" };
const issue = { kind: "issue", count: 1, quantity: "-150", value: "-1500.00" };
const layerFacts = {
  layers: [receiptLayer, returnLayer],
  omittedLayers: 0,
  exhaustedLayers: 0,
  layersAreCurrent: true,
};

it("sends FA-2's balance, kinds and layers, and asOf rolls back all but the layers (AC1, AC2, AC7)", async () => {
  const { target, adapter } = await start();
  await expectNoWritesTo(target.filename, async () => {
    const answer = await askInterpret(target, inventoryBody(NOTEBOOK));
    expect(answer).toMatchObject({ status: "answer", text: expect.stringContaining("600.00") });
    expect(sentContext(adapter)).toEqual({
      scope: "inventoryItem",
      teaching: false,
      language: "zh",
      currency: "CNY",
      method: "FIFO",
      asOf: null,
      balance: { quantity: "60", value: "600.00", averageCost: "10.00" },
      movementsByKind: [
        receipt,
        issue,
        { kind: "sales_return", count: 1, quantity: "10", value: "100.00" },
      ],
      movementCount: 3,
      ...layerFacts,
    });
    await askInterpret(target, inventoryBody(NOTEBOOK, { asOf: "2026-01-10" }));
    expect(sentContext(adapter)).toMatchObject({
      asOf: "2026-01-10",
      balance: { quantity: "50", value: "500.00", averageCost: "10.00" },
      movementsByKind: [receipt, issue],
      movementCount: 2,
      ...layerFacts,
    });
  });
}, 60_000);

it("never sends the product, its documents, counts, parties or inventory account (AC4)", async () => {
  const { target, adapter, call } = await start("copilot");
  const count = await postNotebookSurplus(call, "ai15-ac4-count-q7z");
  const db = new Database(target.filename, { readonly: true });
  const documents = db
    .prepare("SELECT document_id, external_no FROM trade_documents")
    .raw()
    .all()
    .flat()
    .filter((value): value is string => typeof value === "string" && value.length > 0);
  db.close();
  expect(documents.length).toBeGreaterThanOrEqual(3);
  await askInterpret(target, inventoryBody(NOTEBOOK, {}, { teaching: true, language: "en" }));
  const wire = JSON.stringify(adapter.sent());
  expect(wire).toContain('"movementCount":4');
  expect(wire).toContain('"kind":"count_surplus"');
  const { product, parties, accountMap } = fa2Merchandising;
  const secrets = [
    product.code,
    product.name,
    ...parties.flatMap((party) => [party.code, party.name]),
    accountMap.库存商品,
    "inventoryAccount",
    "Merchandise inventory",
    count.countId,
    count.number,
    ...documents,
  ];
  for (const payload of [wire, JSON.stringify(adapter.calls)])
    for (const secret of secrets) expect(payload).not.toContain(secret);
}, 60_000);

it("answers 404 for an unknown or another company's product and 400 for a bad request (AC5)", async () => {
  const { target, adapter } = await start();
  for (const body of [inventoryBody("NOPE"), inventoryBody(NOTEBOOK, {}, { company: "AI" })])
    expect((await target.send("interpret", body)).status).toBe(404);
  for (const body of [
    inventoryBody("note book"),
    inventoryBody(NOTEBOOK, { asOf: "2026-02-30" }),
    inventoryBody(NOTEBOOK, { asOf: "2026-1-10" }),
    inventoryBody(NOTEBOOK, { name: "笔记本" }),
    inventoryBody(NOTEBOOK, {}, { layers: [] }),
  ])
    expect((await target.send("interpret", body)).status).toBe(400);
  expect(adapter.calls).toHaveLength(0);
}, 60_000);
