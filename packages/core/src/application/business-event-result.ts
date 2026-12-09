import type { BusinessResult } from "@erp/core/domain";
import { required } from "./business-event-plan.ts";
import type { MasterDataRepository } from "./master-data.ts";

/**
 * The stored event with its current status and the journals actually posted for it: the queue's
 * when the event went through the transfer queue, otherwise the receipt's. Unknown or other-company
 * ids are NOT_FOUND. Shared by the events detail and the AI-26 (D1092) interpretation.
 */
export async function readBusinessResult(
  repo: MasterDataRepository,
  company: string,
  id: string,
): Promise<BusinessResult> {
  const record = required(await repo.businessEvent(company, id));
  const queue = await repo.queueItem(company, id);
  const status =
    queue?.status ??
    (record.event.operation === "cash_service" && (await repo.businessCancelled(company, id))
      ? "cancelled"
      : record.receipt.journalIds.length
        ? "posted"
        : "recorded");
  return { ...record, status, journalIds: queue?.journalIds ?? record.receipt.journalIds, queue };
}
