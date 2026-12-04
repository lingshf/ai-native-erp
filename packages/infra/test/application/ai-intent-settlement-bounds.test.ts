import { afterEach, expect, it, vi } from "vitest";
import type { AiPort } from "@erp/core/application";
import type { AiIntentResult } from "@erp/core/contracts/ai-intent";
import { askIntent, intentBody } from "../support/ai-intent.ts";
import {
  enableCurrencies,
  postIntentInvoice,
  settlementIntentFixture,
  settlementSpies,
  type SettlementIntentFixture,
} from "../support/ai-intent-settlement.ts";
import { cloneItems } from "../support/ai-settlement.ts";

// AI-13 AC3 (D906): each boundary as an N / N+1 pair on the hand-checked items, counting the
// open-item reads and settlement previews; "no read" means neither was called.
let fixture: SettlementIntentFixture | undefined;
afterEach(async () => {
  await fixture?.close();
  fixture = undefined;
  vi.restoreAllMocks();
});

/** A copilot-mode fixture whose model answers each `ask` with the given settlement output. */
async function scripted() {
  let reply: object = {};
  const port: AiPort = { complete: async () => JSON.stringify(reply) };
  const spies = settlementSpies();
  const target = await settlementIntentFixture(port, "copilot");
  fixture = target;
  const ask = async (amount: string, changes: object = {}) => {
    reply = { kind: "settlement", side: "AR", party: "C", amount, ...changes };
    spies.reset();
    const result = await askIntent(target, intentBody("收款"));
    return {
      result,
      reads: spies.reads.mock.calls.length,
      previews: spies.previews.mock.calls.length,
    };
  };
  return { target, ask };
}
const settled = (result: AiIntentResult) =>
  result.status === "candidate" && result.kind === "settlement"
    ? result.lines.map(({ externalNo, gross }) => `${externalNo} ${gross}`)
    : result;
const invalid = (path: (string | number)[], code: string, params?: object) => ({
  status: "invalid",
  kind: "settlement",
  issues: [{ path, code, ...(params && { params }) }],
});
const noRead = { reads: 0, previews: 0 };
const readOnly = { reads: 1, previews: 0 };
const previewed = { reads: 1, previews: 1 };

it("takes 10 distinct document numbers in their order, and refuses 11 unread", async () => {
  const { target, ask } = await scripted();
  const extra = cloneItems(target.filename, target.items.inv1, Array(7).fill({}));
  const clones = (
    await target.tradeDocs.openItems("AI", { side: "AR", party: "C", status: "open", limit: 50 })
  ).items
    .filter((item) => extra.includes(item.itemId))
    .map((item) => item.externalNo);
  const ten = ["INV-3", "INV-2", "INV-1", ...clones];
  // 3,955.00 for INV-1..3 plus 7 clones of INV-1 at 1,130.00.
  const { result, ...calls } = await ask("11865.00", { refs: ten });
  expect(settled(result)).toEqual(ten.map((ref) => expect.stringMatching(`^${ref} `)));
  expect(calls).toEqual(previewed);
  const eleven = await ask("100", { refs: [...ten, "INV-9"] });
  expect(eleven).toEqual({ result: invalid(["refs"], "invalid"), ...noRead });
}, 60_000);

it("refuses a repeated document number unread, at its second place", async () => {
  const { ask } = await scripted();
  expect(settled((await ask("100", { refs: ["INV-1", "INV-2"] })).result)).toEqual([
    "INV-1 100.00",
  ]);
  expect(await ask("100", { refs: ["INV-1", "INV-1"] })).toEqual({
    result: invalid(["refs", 1], "duplicate_ref"),
    ...noRead,
  });
}, 60_000);

it("settles only the named documents, never filling from the others", async () => {
  const { ask } = await scripted();
  const exact = await ask("565.00", { refs: ["INV-3"] });
  expect(settled(exact.result)).toEqual(["INV-3 565.00"]);
  expect(await ask("565.01", { refs: ["INV-3"] })).toEqual({
    result: invalid(["amount"], "exceeds_selected_open", { total: "565.00" }),
    ...readOnly,
  });
}, 60_000);

it("bounds the amount: 0.01 up to the open total 3,955.00, at the currency's scale", async () => {
  const { ask } = await scripted();
  expect(settled((await ask("0.01")).result)).toEqual(["INV-1 0.01"]);
  expect(settled((await ask("1.00")).result)).toEqual(["INV-1 1.00"]);
  for (const amount of ["0", "-1"])
    expect(await ask(amount), amount).toEqual({
      result: invalid(["amount"], "invalid"),
      ...noRead,
    });
  expect(await ask("1.001")).toEqual({
    result: invalid(["amount"], "amount_precision"),
    ...noRead,
  });
  expect(settled((await ask("3955.00")).result)).toEqual([
    "INV-1 1130.00",
    "INV-2 2260.00",
    "INV-3 565.00",
  ]);
  expect(await ask("3955.01")).toEqual({
    result: invalid(["amount"], "exceeds_open", { total: "3955.00" }),
    ...readOnly,
  });
}, 60_000);

const jpy = { net: "1000", currency: "JPY", externalInvoice: "INV-JPY" };
it("reads a zero-decimal currency's amount without rounding", async () => {
  const { target, ask } = await scripted();
  await enableCurrencies(target, [{ code: "JPY", scale: 0, rate: "0.05" }]);
  await postIntentInvoice(target, { ...jpy, side: "AR", party: "C", date: "2026-01-12" });
  const yen = await ask("1", { currency: "JPY" });
  expect(yen.result).toMatchObject({ status: "candidate", amount: "1" });
  expect(settled(yen.result)).toEqual(["INV-JPY 1"]);
  expect(await ask("1.5", { currency: "JPY" })).toEqual({
    result: invalid(["amount"], "amount_precision"),
    ...noRead,
  });
}, 60_000);
