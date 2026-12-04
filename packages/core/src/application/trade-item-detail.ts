import { DomainError } from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import type { TradeInvoiceDetail } from "./trade-documents.ts";
import { withRealizedEffect } from "./trade-fx-effects.ts";
import type { tradeReportDates } from "./trade-reporting.ts";

export function required<T>(value: T | null): T {
  if (value === null) throw new DomainError("NOT_FOUND");
  return value;
}

/**
 * The open-item detail reads (FX-13a), shared by `GET …/open-items/:itemId` and the AI-06
 * `tradeItem` interpret scope (D864) so both see the same numbers. Unknown items are NOT_FOUND.
 */
export async function readTradeItemDetail(
  repo: MasterDataRepository,
  company: string,
  id: string,
  dates: ReturnType<typeof tradeReportDates>,
) {
  required(await repo.company(company));
  const selected = required(
    await repo.tradeReportItem(company, id, dates.cutoff, dates.ageingDate),
  );
  const current = required(await repo.openItem(company, id));
  const source = required(await repo.tradeItemSource(company, id));
  const record =
    selected.kind === "invoice" && !source.opening
      ? required(await repo.tradeDocument(company, id))
      : null;
  let document: TradeInvoiceDetail["document"] | null = null;
  if (record !== null) {
    const { snapshot: _, ...saved } = record;
    document = saved;
  }
  const actions = (await repo.tradeItemActions(company, id)).filter(
    (a) => a.command.accountingDate <= dates.cutoff,
  );
  const settlements = (await repo.itemSettlements(company, id)).filter((s) =>
    s.allocations.some((a) => a.itemId === id),
  );
  // Payment dates come from immutable linked journals, not postedAt wall-clock time.
  const dated = await Promise.all(
    settlements.map(async (s) => ({
      receipt: s,
      date: required(await repo.journalEntry(company, s.journalIds[0])).date,
    })),
  );
  const detail = {
    company,
    asOf: dates.asOf,
    selected,
    current,
    actions: await withRealizedEffect.actions(repo, company, actions),
    document,
    originalDocumentId: source.originalId,
    settlements: await withRealizedEffect.settlements(
      repo,
      company,
      dated.filter((s) => s.date <= dates.cutoff).map((s) => s.receipt),
    ),
  };
  // `opening` stays outside the endpoint's response shape.
  return { detail, opening: source.opening };
}
