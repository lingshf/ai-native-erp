// AI-13 AC9 (D906): the receipt intent end to end through the production wiring
// (`composeAiAssistant` + `executorAiReads` over the Worker) for a customer with 10,000 open
// items: the intent reads only the first 51 in due-date order and previews the settlement.
import { randomUUID } from "node:crypto";
import { join } from "node:path";
import { JournalService, TradeDocumentService } from "@erp/core/application";
import { SqliteExecutor } from "../src/workers/executor.ts";
import { composeAiAssistant, executorAiReads } from "../src/ai-composition.ts";
import { journalTools } from "../src/storage/journals.ts";
import { createMasterDataStore } from "../src/storage/master-data.ts";
import { seedIntentFile } from "../test/support/ai-intent-file.ts";
import { cloneItems } from "../test/support/ai-settlement.ts";
import { invoice, line } from "../test/support/trade-ledger.ts";

const openItems = 10_000;
const input = { company: "DEFAULT", month: "2026-01", prompt: "收到客户 C1 货款 30,000" };
/** The model's answer: 30,000.00 settles 26 items of 1,130.00 in full and the 27th in part. */
const answer = JSON.stringify({ kind: "settlement", side: "AR", party: "C1", amount: "30000.00" });

/** One January receipt-side invoice of 1,000.00 + 13% VAT for C1, copied to 10,000 open items. */
async function seed(filename: string) {
  await seedIntentFile(filename);
  const store = createMasterDataStore({ filename });
  let itemId: string;
  try {
    const journals = new JournalService(store, journalTools);
    const service = new TradeDocumentService(store, journals, journalTools);
    const command = invoice({
      company: "DEFAULT",
      side: "AR",
      party: "C1",
      externalInvoice: "BENCH-1",
      lines: [line({ product: "CONSULT", quantity: "1", unitPrice: "1000" })],
    });
    const preview = await service.preview(command);
    await service.confirm({
      command,
      fingerprint: preview.fingerprint,
      idempotencyKey: randomUUID(),
      confirmation: "POST",
    });
    itemId = command.documentId;
  } finally {
    await store.close();
  }
  cloneItems(filename, itemId, Array(openItems - 1).fill({}), "DEFAULT");
}

type Sample = (run: () => Promise<void>) => Promise<{ p95Ms: number }>;

/** Seeds its own file in `directory` and samples the receipt intent with `sample`. */
export async function settlementIntentScenario(directory: string, sample: Sample) {
  const filename = join(directory, "settlement.sqlite");
  await seed(filename);
  const executor = await SqliteExecutor.create({ filename, readers: 2 });
  try {
    const { aiIntent } = await composeAiAssistant(
      { provider: "copilot", model: "bench-fake" },
      executorAiReads(executor.services()),
      async () => ({ complete: async () => answer }),
    );
    if (!aiIntent) throw new Error("AI settlement benchmark needs the intent service");
    const result = await sample(async () => {
      const result = await aiIntent.intent(input);
      if (
        result?.status !== "candidate" ||
        result.kind !== "settlement" ||
        result.lines.length !== 27 ||
        result.preview.gross !== 3_000_000
      )
        throw new Error(`AI settlement benchmark returned ${JSON.stringify(result)}`);
    });
    return { ...result, openItems };
  } finally {
    await executor.close();
  }
}
