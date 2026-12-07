import { randomUUID } from "node:crypto";
import { BusinessEventService, DimensionService } from "@erp/core/application";
import type { BusinessEvent, CashServiceEvent } from "@erp/core/domain";
import { journalTools } from "../../src/storage/journals.ts";
import { enableCurrencies, type SettlementIntentFixture } from "./ai-intent-settlement.ts";
import { rateOf } from "./fx-trade-fixture.ts";
import { invoice, line } from "./trade-ledger.ts";

// AI-14 (D981) AC 3 support: posted journals of company AI that really carry the values the
// `journalEntry` scope must never send, each a unique sentinel the test looks for in the payload.
export const sentinels = {
  dimension: "LEAKDIM7",
  dimensionValue: "LEAKDEPT7",
  dimensionName: "LEAKNAME7",
  currency: "USD",
  rate: "7.13",
  foreignNet: "123.45",
  foreignGrossMinor: "13950",
} as const;

const window = { active: true, revision: 0, from: "2026-01-01", to: "2026-12-31" };

async function eventMasters(fixture: SettlementIntentFixture, events: BusinessEventService) {
  const dimensions = new DimensionService(fixture.store);
  const { dimension, dimensionValue, dimensionName } = sentinels;
  await dimensions.save("AI", { ...window, kind: "dimension", code: dimension, name: dimension });
  await dimensions.save("AI", {
    ...window,
    kind: "value",
    dimension,
    code: dimensionValue,
    name: dimensionName,
  });
  await events.saveMaster("AI", "service", {
    code: "S",
    name: "Consulting",
    group: "G",
    active: true,
    revision: 0,
    dimensions: {},
  });
  for (const direction of ["receive", "pay"] as const)
    for (const meaning of ["cash", "offset"] as const)
      await events.saveRule("AI", {
        code: `${direction.toUpperCase()}_${meaning.toUpperCase()}`,
        active: true,
        revision: 0,
        direction,
        meaning,
        objectScope: "all",
        objectCode: "*",
        partyScope: "all",
        partyCode: "*",
        account: meaning === "cash" ? "1000" : direction === "receive" ? "4000" : "5000",
        dimensions: {},
        from: window.from,
        to: window.to,
      });
}

async function accept(events: BusinessEventService, event: BusinessEvent) {
  const preview = await events.preview("AI", event);
  return events.confirm({
    company: "AI",
    event,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
}

/**
 * A cash sale business event tagged with the sentinel dimension value, then its cancellation:
 * the sale journal has a business event and a reverse link whose output is the cancel journal.
 */
export async function cancelledEventSale(fixture: SettlementIntentFixture) {
  const events = new BusinessEventService(fixture.store, journalTools);
  await eventMasters(fixture, events);
  const sale: CashServiceEvent = {
    id: randomUUID(),
    sourceRef: `EVENT-${randomUUID()}`,
    date: "2026-01-15",
    memo: "AI-14 sale",
    operation: "cash_service",
    direction: "receive",
    service: "S",
    party: null,
    currency: "CNY",
    amount: "9.14",
    dimensions: { [sentinels.dimension]: sentinels.dimensionValue },
  };
  const sold = await accept(events, sale);
  const cancelled = await accept(events, {
    id: randomUUID(),
    sourceRef: `EVENT-${randomUUID()}`,
    date: "2026-01-16",
    memo: "AI-14 cancel",
    operation: "cash_service.cancel",
    originalId: sold.event.id,
  });
  return {
    eventIds: [sold.event.id, cancelled.event.id],
    sale: sold.journalIds[0] as string,
    cancel: cancelled.journalIds[0] as string,
  };
}

/** An AR invoice to customer C in USD at the sentinel rate; returns its journal and document ids. */
export async function foreignInvoice(fixture: SettlementIntentFixture) {
  const { currency, rate, foreignNet } = sentinels;
  await enableCurrencies(fixture, [{ code: currency, scale: 2, rate }]);
  const command = invoice({
    company: "AI",
    side: "AR",
    party: "C",
    externalInvoice: `EXT-USD-${randomUUID().slice(0, 8)}`,
    currency,
    accountingDate: "2026-01-15",
    documentDate: "2026-01-15",
    taxDate: "2026-01-15",
    lines: [line({ product: "CONSULT", quantity: "1", unitPrice: foreignNet })],
  });
  const preview = await fixture.tradeDocs.preview(command);
  const fxRate = rateOf(preview);
  const receipt = await fixture.tradeDocs.confirm({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
    ...(fxRate && { rate: fxRate }),
  });
  return {
    journal: receipt.journalIds[0] as string,
    document: command.documentId,
    externalInvoice: command.externalInvoice,
  };
}
