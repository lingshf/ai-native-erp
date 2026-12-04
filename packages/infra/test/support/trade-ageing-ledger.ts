// PERF-AGE (D871 AC1): one fictional ledger posting the hand-computed fixture's events through the
// domain services, so tests can build the same item in different insertion orders.
import { randomUUID } from "node:crypto";
import { copyFile } from "node:fs/promises";
import {
  InsightsService,
  JournalService,
  MasterDataService,
  TradeDocumentService,
} from "@erp/core/application";
import type { TradeActionCommand } from "@erp/core/domain";
import { insightsSchema } from "@erp/core/contracts/insights";
import { expect } from "vitest";
import { createApi } from "../../src/http/index.ts";
import { journalTools } from "../../src/storage/journals.ts";
import { createMasterDataStore } from "../../src/storage/master-data.ts";
import { tradeReportingRepository } from "../../src/storage/trade-reporting.ts";
import type { Connection } from "../../src/storage/types.ts";
import { cachedMonthBalances, recomputedMonthBalances } from "./open-item-month-balances.ts";
import { invoice, line, withReadonly } from "./trade-ledger.ts";

export const dated = (day: string) => ({ accountingDate: day, documentDate: day, taxDate: day });
const envelope = <T>(command: T, fingerprint: string) => ({
  command,
  fingerprint,
  idempotencyKey: randomUUID(),
  confirmation: "POST" as const,
});

type Store = ReturnType<typeof createMasterDataStore>;
type Trade = TradeDocumentService;

export async function ageingLedger(template: string, filename: string, invoiceId: string) {
  await copyFile(template, filename);
  const store = createMasterDataStore({ filename });
  const service = new TradeDocumentService(
    store,
    new JournalService(store, journalTools),
    journalTools,
  );
  return {
    store,
    service,
    filename,
    close: () => store.close(),
    ...ledgerPostings(service, invoiceId),
    ...ledgerReads(store, filename, invoiceId),
  };
}

/** Posts the fixture's invoice, receipts and advance applications through the domain services. */
function ledgerPostings(service: Trade, invoiceId: string) {
  const revision = async (id: string) =>
    (await service.openItems("DEFAULT", { limit: 10 })).items.find((item) => item.itemId === id)
      ?.revision as number;
  const act = async (command: TradeActionCommand) =>
    service.confirmAction(envelope(command, (await service.previewAction(command)).fingerprint));
  return {
    // N30 terms from the 2026-01-01 document date: due 2026-01-31. VAT 13%: 1,000.00 + 130.00.
    async postInvoice() {
      const command = invoice({
        documentId: invoiceId,
        side: "AR",
        party: "C1",
        ...dated("2026-01-05"),
        documentDate: "2026-01-01",
        lines: [line({ product: "CONSULT", quantity: "10", unitPrice: "100.00" })],
      });
      const preview = await service.preview(command);
      expect(preview.calculation).toMatchObject({ net: 100000, tax: 13000, gross: 113000 });
      await service.confirm(envelope(command, preview.fingerprint));
    },
    // Net share = round(remaining net × gross / remaining gross); tax = gross − net.
    async receive(gross: number, day: string) {
      const items = [
        { itemId: invoiceId, revision: await revision(invoiceId), gross, takeDiscount: false },
      ];
      const command = {
        company: "DEFAULT",
        paymentId: randomUUID(),
        side: "AR" as const,
        party: "C1",
        currency: "CNY",
        ...dated(day),
        items,
      };
      const preview = await service.previewSettlement(command);
      return service.confirmSettlement(envelope(command, preview.fingerprint));
    },
    async applyAdvance(gross: number, day: string) {
      const common = { company: "DEFAULT", ...dated(day) };
      const advance = await act({
        ...common,
        actionId: randomUUID(),
        kind: "advance",
        side: "AR",
        party: "C1",
        currency: "CNY",
        gross,
        dimensions: {},
      });
      const sourceId = advance.actionId;
      await act({
        ...common,
        actionId: randomUUID(),
        kind: "apply",
        sourceId,
        sourceRevision: await revision(sourceId),
        targetId: invoiceId,
        targetRevision: await revision(invoiceId),
        gross,
      });
    },
  };
}

/** Reads the fixture back: cache rows, the reporting repository and the insights card. */
function ledgerReads(store: Store, filename: string, invoiceId: string) {
  return {
    /** The invoice's month rows as [month, balance, events], after asserting the cache equals the recompute. */
    rows: () =>
      withReadonly(filename, (raw) => {
        expect(cachedMonthBalances(raw)).toEqual(recomputedMonthBalances(raw));
        return cachedMonthBalances(raw)
          .filter((row) => row.item_id === invoiceId)
          .map((row) => [row.month, 113000 - row.reduced_gross_minor, row.event_count]);
      }),
    repository: <T>(read: (repo: ReturnType<typeof tradeReportingRepository>) => Promise<T>) =>
      withReadonly(filename, (raw) =>
        read(
          tradeReportingRepository({
            query: async (sql: string, values: readonly unknown[] = []) =>
              raw.prepare(sql).all(...values) as Record<string, unknown>[],
          } as Pick<Connection, "query">),
        ),
      ),
    overdueCard: (month: string) => overdueCard(store, month),
  };
}

/** The home overdue-receivables card for the month, through HTTP. */
async function overdueCard(store: Store, month: string) {
  const api = await createApi({
    environment: { ERP_PORT: "0" },
    allowPortZero: true,
    masterData: new MasterDataService(store),
    insights: new InsightsService(store),
  });
  try {
    const response = await fetch(
      `${await api.listen()}/api/v1/insights?company=DEFAULT&month=${month}`,
    );
    const card = insightsSchema
      .parse(await response.json())
      .items.find((item) => item.id === "overdueReceivables:CNY");
    return (
      card && {
        count: card.count,
        amount: card.amount,
        top: card.top?.map((top) => [top.documentId, top.dueDate, top.amount]),
      }
    );
  } finally {
    await api.close();
  }
}
