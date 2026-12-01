// FX-06 acceptance 11: fixed accounting-currency settlements and actions keep the fingerprints and
// receipts computed on the base before FX-06, and replay to the same receipt. The FX-05 seed is kept
// so the chart of accounts matches the base.
import { createHash } from "node:crypto";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import type { TradeActionCommand, TradeSettlementCommand } from "@erp/core/domain";
import { describe, expect, it } from "vitest";
import { journalTools } from "../src/storage/journals.ts";
import {
  company,
  fxInvoice,
  fxLine,
  fxSteps,
  seedFxTradeTemplate,
} from "./support/fx-trade-fixture.ts";
import { fixedId, useInventoryLedger } from "./support/inventory-ledger.ts";

const env = useInventoryLedger("erp-fx06-compat", seedFxTradeTemplate);
const { ledger } = env;
const { post, current } = fxSteps(env);
const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
const stable = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
/** Journal ids counted from 900 and a fixed clock, so every receipt is the same on each run. */
function useFixedTools() {
  let next = 900;
  const tools = {
    ...journalTools,
    id: () => fixedId(next++),
    now: () => "2026-07-31T00:00:00.000Z",
  };
  ledger.service = new TradeDocumentService(env.store, new JournalService(env.store, tools), tools);
}

async function sale(n: number) {
  const command = fxInvoice(
    "2026-07-03",
    [fxLine("L1", "CONSULT", "100.00", "V20", { quantity: "2" })],
    { side: "AR", party: "C1", currency: "EUR", documentId: fixedId(100 + n) },
  );
  return (await post({ ...command, externalInvoice: `COMPAT-${n}` }, fixedId(600 + n))).receipt
    .documentId;
}
async function act(n: number, day: string, body: Record<string, unknown>) {
  const command = { company, actionId: fixedId(200 + n), ...dated(day), ...body };
  const preview = await ledger.service.previewAction(command as TradeActionCommand);
  const envelope = {
    command: command as TradeActionCommand,
    fingerprint: preview.fingerprint,
    idempotencyKey: fixedId(400 + n),
    confirmation: "POST" as const,
  };
  const receipt = await ledger.service.confirmAction(envelope);
  expect(await ledger.service.confirmAction(envelope)).toEqual(receipt);
  return { fingerprint: preview.fingerprint, receipt: stable(receipt) };
}
async function settle(n: number, itemId: string, gross: number, takeDiscount: boolean) {
  const command: TradeSettlementCommand = {
    company,
    paymentId: fixedId(300 + n),
    side: "AR",
    party: "C1",
    currency: "EUR",
    ...dated("2026-07-06"),
    items: [{ itemId, revision: (await current(itemId)).revision, gross, takeDiscount }],
  };
  const preview = await ledger.service.previewSettlement(command);
  const envelope = {
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: fixedId(500 + n),
    confirmation: "POST" as const,
  };
  const receipt = await ledger.service.confirmSettlement(envelope);
  expect(await ledger.service.confirmSettlement(envelope)).toEqual(receipt);
  return { fingerprint: preview.fingerprint, receipt: stable(receipt), discount: receipt.discount };
}
const revisionOf = async (itemId: string) => (await current(itemId)).revision;

/** Posts five fixed invoices and runs every fixed action and settlement, in order. */
async function runFixedCommands() {
  useFixedTools();
  const [invoice, target, cancelled, paid, discounted] = [
    await sale(1),
    await sale(2),
    await sale(3),
    await sale(4),
    await sale(5),
  ] as string[];
  const results: Record<string, unknown> = {};
  results.credit = await act(1, "2026-07-04", {
    kind: "credit",
    invoiceId: invoice,
    revision: await revisionOf(invoice as string),
    lines: [{ sourceLineId: "L1", quantity: "1" }],
  });
  results.apply = await act(2, "2026-07-05", {
    kind: "apply",
    sourceId: fixedId(201),
    sourceRevision: await revisionOf(fixedId(201)),
    targetId: target,
    targetRevision: await revisionOf(target as string),
    gross: 6000,
  });
  results.cancel = await act(3, "2026-07-05", {
    kind: "cancel",
    itemId: cancelled,
    revision: await revisionOf(cancelled as string),
    relatedRevision: null,
    reason: "Fictional cancellation",
  });
  results.pay = await settle(1, paid as string, 6000, false);
  results.discount = await settle(2, discounted as string, 24000, true);
  results.reverse = await act(4, "2026-07-07", {
    kind: "reverse",
    settlementId: fixedId(301),
    items: [{ itemId: paid, revision: await revisionOf(paid as string) }],
    reason: "Fictional reversal",
  });
  results.advanceAr = await act(5, "2026-07-07", {
    kind: "advance",
    side: "AR",
    party: "C1",
    currency: "EUR",
    gross: 100,
    dimensions: {},
  });
  results.advanceAp = await act(6, "2026-07-07", {
    kind: "advance",
    side: "AP",
    party: "V1",
    currency: "EUR",
    gross: 100,
    dimensions: {},
  });
  return results;
}

// Computed on main 21046cb, before FX-06.
const baseResults = {
  credit: {
    fingerprint: "9734d0991f7e7f5fd50c6c2490a6f86564ddb2ec095625753614df7aaa37c2ff",
    receipt: "69405583acf78c79f3acbe9d71a95d0445bc557f221feaaf167f8d0b65745e1a",
  },
  apply: {
    fingerprint: "f91053151483735c6aec7af333d434a61086ab1aa1d90ae10d19d2925970093f",
    receipt: "83c95cd97854ce63a4586b0bd8169ee601249069fb8304bfb8a5a914dd42264d",
  },
  cancel: {
    fingerprint: "341a1308b3979a75a5bf4993dfe946dac30b3626ff7203cbf7f9153e2967accd",
    receipt: "f914fb99f534023f1cabee52468db1109ab52b34381c998ed597144be9549c6f",
  },
  pay: {
    fingerprint: "39715d49cf2db2137baa3562face638a3286086458b9e1a28c8c3bd51fc81356",
    receipt: "ac659d45f4209af2820c5168bf367cb243b8aafff379294ec997a0b752075afc",
    discount: 0,
  },
  discount: {
    fingerprint: "f8db848a039b854f68e779395c0559e02dccca0b2129afd0574273fbe5075d3f",
    receipt: "d2b2355cc5ee3479dbaa226bfc5a77dfbb633d86afcc80e55f907d96d08fd115",
    discount: 300,
  },
  reverse: {
    fingerprint: "cc2d42477a034e06da9afb10bbab9cca273b2fead26481d46bb23d7a759107d8",
    receipt: "56a5eadf2bcd707d60bcdd1031291a5ab3a4e531f1e67e9224c716e7f1a0b528",
  },
  advanceAr: {
    fingerprint: "2c6a02f1c200a23959d25a28f52181553408f6eafefe45c4e00b6b5b5f84ce3f",
    receipt: "d4e9e7e82b20c7b8dceda05f29ff7ef3fc7682d4c353fe2bd8ebe4cd14be2d28",
  },
  advanceAp: {
    fingerprint: "a03dae5aa01cefcfe2633171129f810ed4d86d7844701de8cc841f3080289ef0",
    receipt: "9fbdde4523812b2ed0c67f7e10c42c211c3fe2e18e58fdf2ae37664952118d0e",
  },
};

describe("FX-06 accounting-currency compatibility (acceptance 11)", () => {
  it("keeps the base fingerprints and receipts of fixed settlements and actions", async () => {
    expect(await runFixedCommands()).toEqual(baseResults);
  });
});
