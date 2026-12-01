// FX-05 acceptance 5 (D735): accounting-currency invoices are unchanged. The fingerprints and
// receipts below were recorded by this file's commands on base 6f870cd, before FX-05.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import type { TradeInvoiceCommand } from "@erp/core/domain";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { invoice, line, seedTradeTemplate } from "./support/trade-ledger.ts";

const day = { accountingDate: "2026-01-20", documentDate: "2026-01-18", taxDate: "2026-01-19" };
const commands: TradeInvoiceCommand[] = [
  invoice({
    ...day,
    documentId: "00000000-0000-4000-8000-000000000001",
    externalInvoice: "COMPAT-1",
    lines: [
      line({ lineId: "L1", product: "RENT", quantity: "10", unitPrice: "10.00" }),
      line({ lineId: "L2", product: "WAGE", quantity: "4", unitPrice: "25.00" }),
    ],
  }),
  invoice({
    ...day,
    documentId: "00000000-0000-4000-8000-000000000002",
    externalInvoice: "COMPAT-2",
    side: "AR",
    party: "C1",
    priceIncludesTax: true,
    lines: [line({ lineId: "L1", product: "CONSULT", quantity: "3", unitPrice: "33.33" })],
  }),
];
const keyOf = (command: TradeInvoiceCommand) => `1${command.documentId.slice(1)}`;

let directory: string;
let store: ReturnType<typeof createMasterDataStore>;
let service: TradeDocumentService;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), "erp-fx05-compat-"));
  const filename = join(directory, "ledger.sqlite");
  await seedTradeTemplate(filename);
  store = createMasterDataStore({ filename });
  let next = 0;
  const tools = {
    ...journalTools,
    id: () => `00000000-0000-4000-9000-${String(++next).padStart(12, "0")}`,
    now: () => "2026-01-20T08:00:00.000Z",
  };
  service = new TradeDocumentService(store, new JournalService(store, tools), tools);
});
afterAll(async () => {
  await store?.close();
  if (directory) await rm(directory, { recursive: true, force: true });
});

/** Previews, confirms and replays every command, returning the replies as sent. */
async function postAll() {
  const results = [];
  for (const command of commands) {
    const { fingerprint } = await service.preview(command);
    const envelope = {
      command,
      fingerprint,
      idempotencyKey: keyOf(command),
      confirmation: "POST" as const,
    };
    const receipt = JSON.stringify(await service.confirm(envelope));
    results.push({ fingerprint, receipt, replay: JSON.stringify(await service.confirm(envelope)) });
  }
  return results;
}

/** Recorded on base 6f870cd with the fixed ids and clock above. */
const onBase = [
  {
    fingerprint: "4659b9fed8fe080b60acfb765097228fc1d8fb0bc6e65d94b1bf8a87d2ac0d2e",
    receipt: {
      company: "DEFAULT",
      documentId: "00000000-0000-4000-8000-000000000001",
      idempotencyKey: "10000000-0000-4000-8000-000000000001",
      fingerprint: "4659b9fed8fe080b60acfb765097228fc1d8fb0bc6e65d94b1bf8a87d2ac0d2e",
      sourceRef: "TRADE-AP-INV:00000000-0000-4000-8000-000000000001",
      journalIds: ["00000000-0000-4000-8000-000000000001"],
      poMatch: "notApplicable",
      gross: 22600,
      postedAt: "2026-01-20T08:00:00.000Z",
    },
  },
  {
    fingerprint: "d126ebc6fa76d03d3d260c57ed17c4c0562233688bf96875e5ff4466ca5c7c32",
    receipt: {
      company: "DEFAULT",
      documentId: "00000000-0000-4000-8000-000000000002",
      idempotencyKey: "10000000-0000-4000-8000-000000000002",
      fingerprint: "d126ebc6fa76d03d3d260c57ed17c4c0562233688bf96875e5ff4466ca5c7c32",
      sourceRef: "TRADE-AR-INV:00000000-0000-4000-8000-000000000002",
      journalIds: ["00000000-0000-4000-8000-000000000002"],
      poMatch: "notApplicable",
      gross: 9999,
      postedAt: "2026-01-20T08:00:00.000Z",
    },
  },
];

it("keeps base fingerprints and replays base receipts byte for byte", async () => {
  const results = await postAll();
  expect(results.map(({ fingerprint }) => fingerprint)).toEqual(onBase.map((b) => b.fingerprint));
  for (const [index, { receipt, replay }] of results.entries()) {
    const recorded = JSON.stringify(onBase[index]?.receipt);
    expect([receipt, replay]).toEqual([recorded, recorded]);
  }
});
