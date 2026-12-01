// INV-19 (inventory design §16.13, D764, INV-AC-45): stocktake S10 submit, S11 approve preview,
// S12 approve, S13 cancel and S14 reads over production HTTP. Every count a sample times is
// submitted right before it with no other write in between, so its book snapshot is current.
import assert from "node:assert/strict";
import { inventoryPageSchema, tradeReconciliationSchema } from "@erp/core/contracts";
import {
  type InventoryCountSubmitInput,
  inventoryCountLinePageSchema,
  inventoryCountPageSchema,
  inventoryCountPreviewSchema,
  inventoryCountSchema,
} from "@erp/core/contracts/inventory-counts";
import {
  INVENTORY_ACCOUNT,
  inventoryLoad,
  MICROS_PER_UNIT,
  productCode,
} from "./inventory-history.ts";
import type { Measure, Scenario, Server } from "./inventory.ts";
import { samples, warmups } from "./trade-http.ts";

/** `D`: S2's accounting day, on or after every product's high-water; counts repeat on it. */
const COUNT_DAY = "2026-06-20";
const RECONCILIATION_PATH = "/api/v1/trade/reports/reconciliation?company=DEFAULT&month=2026-06";
const BASE = "/api/v1/trade/inventory-counts";
const GROUP = 100;
const ALL = inventoryLoad.products;
const PAGE_LIMIT = 500;
const MANUAL_SURPLUS_COST = "100";
/** D662: one account pair per difference kind, no dimensions — 5400/1250 and 1250/4900. */
const JOURNAL_LINES = 4;
const RUNS = warmups + samples;
const RESET = {
  submit: "none: each sample submits a new count that stays submitted",
  preview: "none: an untimed submit before each sample; a preview writes nothing",
  approve: "an untimed submit and preview before each sample; the count stays posted",
  cancel: "an untimed submit, approve and preview before each sample; the count ends cancelled",
  read: "none: reads write nothing",
} as const;

type Action = "approve" | "cancel";
const OUTCOME = {
  approve: { event: "approved", state: "posted" },
  cancel: { event: "cancelled", state: "cancelled" },
} as const;
const company = "DEFAULT";
const countPath = (countId: string, action = "") => `${BASE}/${countId}${action && `/${action}`}`;
const countIdOf = (scenario: string, iteration: number) => `bench-${scenario}-${iteration}`;
/** 100-line counts rotate through the products (`(i × 100) mod 2,000`); 2,000-line counts take all. */
const firstOf = (size: number, iteration: number) => (size === ALL ? 0 : (iteration * GROUP) % ALL);
const units = (micros: number) => {
  assert.ok(Number.isInteger(micros / MICROS_PER_UNIT), `${micros} is not whole units`);
  return String(micros / MICROS_PER_UNIT);
};

/** On-hand micros of `size` consecutive products from `first`, in pages, checked by code. */
async function bookQuantities(server: Server, first: number, size: number) {
  const quantities: number[] = [];
  let cursor = first === 0 ? null : productCode(first - 1);
  while (quantities.length < size) {
    const limit = Math.min(PAGE_LIMIT, size - quantities.length);
    const query = `company=${company}&limit=${limit}${cursor ? `&cursor=${cursor}` : ""}`;
    const page = (await server.http(`/api/v1/trade/inventory?${query}`, inventoryPageSchema)).value;
    for (const item of page.items.slice(0, limit)) {
      assert.equal(item.product, productCode(first + quantities.length));
      quantities.push(item.quantityMicros);
    }
    cursor = page.nextCursor;
  }
  return quantities;
}

/** Differences of one unit, alternating shortage and surplus; surpluses alternate manual cost. */
function countLines(first: number, books: readonly number[]): InventoryCountSubmitInput["lines"] {
  return books.map((book, offset) => {
    const product = productCode(first + offset);
    if (offset % 2 === 0) {
      assert.ok(book >= MICROS_PER_UNIT, `${product} has no unit to count short`);
      return { product, countedQuantity: units(book - MICROS_PER_UNIT) };
    }
    const manual = Math.floor(offset / 2) % 2 === 0;
    const surplusCost = manual ? MANUAL_SURPLUS_COST : null;
    return { product, countedQuantity: units(book + MICROS_PER_UNIT), surplusCost };
  });
}

const postingBody = (action: Action) => ({
  company,
  accountingDate: COUNT_DAY,
  ...(action === "approve" ? { acknowledgeSimulated: true } : {}),
});

/** Each action's request plus its success assertions; only the returned request is timed. */
function countActions(server: Server) {
  async function submit(countId: string, first: number, size: number) {
    const lines = countLines(first, await bookQuantities(server, first, size));
    const command = { company, countId, countDate: COUNT_DAY, note: "INV-19 bench", lines };
    const result = await server.http(BASE, inventoryCountSchema, command);
    assert.equal(result.value.state, "submitted", countId);
    assert.equal(result.value.lineCount, size, countId);
    assert.equal(result.value.differenceCount, size, countId);
    return result;
  }
  async function preview(countId: string, action: Action) {
    const path = countPath(countId, `${action}/preview`);
    const result = await server.http(path, inventoryCountPreviewSchema, postingBody(action));
    const journalLines = result.value.journal?.journals.flatMap((journal) => journal.lines);
    assert.equal(journalLines?.length, JOURNAL_LINES, countId);
    return result;
  }
  async function post(countId: string, action: Action) {
    const { fingerprint } = (await preview(countId, action)).value;
    const body = { ...postingBody(action), fingerprint };
    const path = countPath(countId, action);
    const result = await server.http(path, inventoryCountSchema, body, undefined, 200);
    const { event, state } = OUTCOME[action];
    assert.equal(result.value.state, state, countId);
    const journalId = result.value.events.find((e) => e.kind === event)?.journalId;
    assert.ok(journalId, `${countId} ${action} has no journal`);
    return result;
  }
  return { submit, preview, post };
}
type CountActions = ReturnType<typeof countActions>;

/** S10 and S11 at 100 lines (budgeted) and 2,000 lines (recorded only, `budget: null`). */
async function measureSubmitAndPreview(measure: Measure, counts: CountActions, budgetMs: number) {
  const scenarios: Scenario[] = [];
  for (const [step, path, reset] of [
    ["S10-count-submit", BASE, RESET.submit],
    ["S11-count-approve-preview", countPath(":count", "approve/preview"), RESET.preview],
  ] as const)
    for (const size of [GROUP, ALL]) {
      const name = `${step}-${size}`;
      const run = async (iteration: number) => {
        const countId = countIdOf(name, iteration);
        const submitted = await counts.submit(countId, firstOf(size, iteration), size);
        return step.startsWith("S10") ? submitted : counts.preview(countId, "approve");
      };
      scenarios.push(await measure(name, path, size === GROUP ? budgetMs : null, run, reset));
    }
  return scenarios;
}

/** S14: the list's first page, and the first page of a 2,000-line count (header and lines). */
async function measureReads(server: Server, measure: Measure, budgetMs: number) {
  const list = `${BASE}?company=${company}&limit=${GROUP}`;
  const full = countIdOf(`S10-count-submit-${ALL}`, RUNS - 1);
  const detail = `${countPath(full)}?company=${company}`;
  const lines = `${countPath(full, "lines")}?company=${company}&limit=${GROUP}`;
  return [
    await measure(
      "S14-count-list-100",
      list,
      budgetMs,
      async () => {
        const result = await server.http(list, inventoryCountPageSchema);
        assert.ok(result.value.items.length > 0);
        return result;
      },
      RESET.read,
    ),
    await measure(
      `S14-count-detail-${ALL}`,
      lines,
      budgetMs,
      async () => {
        const header = await server.http(detail, inventoryCountSchema);
        const page = await server.http(lines, inventoryCountLinePageSchema);
        assert.equal(header.value.lineCount, ALL);
        assert.equal(page.value.items.length, GROUP);
        return { ms: header.ms + page.ms, bytes: header.bytes + page.bytes };
      },
      RESET.read,
    ),
  ];
}

/** S12 approve and S13 cancel of 100-line counts; both leave their counts in the ledger. */
async function measurePosting(measure: Measure, counts: CountActions, budgetMs: number) {
  const approve = "S12-count-approve-100";
  const cancel = "S13-count-cancel-100";
  return [
    await measure(
      approve,
      countPath(":count", "approve"),
      budgetMs,
      async (iteration) => {
        const countId = countIdOf(approve, iteration);
        await counts.submit(countId, firstOf(GROUP, iteration), GROUP);
        return counts.post(countId, "approve");
      },
      RESET.approve,
    ),
    await measure(
      cancel,
      countPath(":count", "cancel"),
      budgetMs,
      async (iteration) => {
        const countId = countIdOf(cancel, iteration);
        await counts.submit(countId, firstOf(GROUP, iteration), GROUP);
        await counts.post(countId, "approve");
        return counts.post(countId, "cancel");
      },
      RESET.cancel,
    ),
  ];
}

async function inventoryDifference(server: Server) {
  const { rows } = (await server.http(RECONCILIATION_PATH, tradeReconciliationSchema)).value;
  const inventory = rows.find((row) => row.account === INVENTORY_ACCOUNT);
  assert.ok(inventory, `reconciliation has no ${INVENTORY_ACCOUNT} row`);
  return inventory.tradeDifferenceMinor;
}

/** Every S12 count is posted and every S13 count cancelled, and only those carry that state. */
async function assertFinalStates(server: Server) {
  for (const [state, scenario] of [
    ["posted", "S12-count-approve-100"],
    ["cancelled", "S13-count-cancel-100"],
  ] as const) {
    const path = `${BASE}?company=${company}&status=${state}&limit=${PAGE_LIMIT}`;
    const { items } = (await server.http(path, inventoryCountPageSchema)).value;
    const ids = items.map((item) => item.countId).sort();
    const expected = Array.from({ length: RUNS }, (_, i) => countIdOf(scenario, i)).sort();
    assert.deepEqual(ids, expected, state);
  }
}

/** S10, S11, S14 (reading S10's 2,000-line counts), S12 then S13 (§16.13 order). */
export async function measureCounts(
  server: Server,
  measure: Measure,
  budgets: { readonly readMs: number; readonly postingMs: number },
): Promise<Scenario[]> {
  const counts = countActions(server);
  const differenceBefore = await inventoryDifference(server);
  const scenarios = [
    ...(await measureSubmitAndPreview(measure, counts, budgets.postingMs)),
    ...(await measureReads(server, measure, budgets.readMs)),
    ...(await measurePosting(measure, counts, budgets.postingMs)),
  ];
  await assertFinalStates(server);
  // Count journals and count movements offset each other, so the 1250 difference is unchanged.
  assert.equal(await inventoryDifference(server), differenceBefore);
  return scenarios;
}
