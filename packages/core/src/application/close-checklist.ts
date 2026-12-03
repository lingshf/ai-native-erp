import {
  DomainError,
  closeChecklist,
  type CloseChecklistItem,
  type Period,
} from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";

export interface CloseChecklist {
  readonly company: string;
  readonly month: string;
  readonly status: Period["status"];
  readonly items: CloseChecklistItem[];
}

/**
 * AI-09 (D867): the month's blockers in fixed order, read with the same `closeState` that the
 * close preview uses, so both list the same keys. Shared by the endpoint and the `close` scope.
 */
export async function readCloseChecklist(
  repo: MasterDataRepository,
  company: string,
  month: string,
): Promise<CloseChecklist> {
  const owner = await repo.company(company);
  const period = owner && (await repo.period(company, month));
  if (!owner || !period) throw new DomainError("NOT_FOUND");
  const state = await repo.closeState(company, month, owner.closeMode === "annual");
  return { company, month, status: period.status, items: closeChecklist(state, company) };
}
