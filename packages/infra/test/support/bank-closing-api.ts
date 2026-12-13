// FG26-C HTTP helpers: adjustments, corrections and their reversal through preview and approval,
// completing and reopening a statement, and the three reconciliation figures.
import type {
  BankAdjustmentReceipt,
  BankAdjustmentRequest,
  BankCompleted,
  BankPostingPreview,
  BankReversalReceipt,
} from "@erp/core/contracts/bank-closing";
import type { BankStatementDetail } from "@erp/core/contracts/bank-statement";
import { companyUrl, matchApi, statementsUrl } from "./bank-match-api.ts";
import type { Call } from "./fx-worker-api.ts";

/** What a test names of an adjustment: the line, the kind and counter, and any other field. */
export type AdjustmentAsk = Omit<BankAdjustmentRequest, "statementId">;

export function closingApi(call: Call, nextId: () => string) {
  const { ok, reconciliation } = matchApi(call);
  const adjustmentsUrl = `${companyUrl}/bank-adjustments`;
  const preview = (statementId: string, ask: AdjustmentAsk) =>
    call("POST", `${adjustmentsUrl}/preview`, { statementId, ...ask });
  /** Previews, then approves with the previewed fingerprint; the reply is the confirm's. */
  async function adjust(statementId: string, ask: AdjustmentAsk) {
    const { fingerprint } = await ok<BankPostingPreview>(preview(statementId, ask));
    const confirm = { statementId, ...ask, commandKey: nextId(), fingerprint, approve: true };
    return call("POST", adjustmentsUrl, confirm);
  }
  const adjusted = async (statementId: string, ask: AdjustmentAsk) =>
    ok<BankAdjustmentReceipt>(adjust(statementId, ask), 201);
  const reversePreview = (adjustmentId: string, date?: string) =>
    call("POST", `${adjustmentsUrl}/${adjustmentId}/reverse`, date ? { date } : {});
  async function reverse(adjustmentId: string, date?: string) {
    const { fingerprint } = await ok<BankPostingPreview>(reversePreview(adjustmentId, date));
    const confirm = { ...(date ? { date } : {}), commandKey: nextId(), fingerprint, approve: true };
    return ok<BankReversalReceipt>(
      call("POST", `${adjustmentsUrl}/${adjustmentId}/reverse`, confirm),
      201,
    );
  }
  const complete = (id: string) => call("POST", `${statementsUrl}/${id}/complete`, {});
  const completed = (id: string) => ok<BankCompleted>(complete(id));
  const reopen = (id: string, reason = "Ledger corrected after completion") =>
    call("POST", `${statementsUrl}/${id}/reopen`, { reason });
  const detail = (id: string) => ok<BankStatementDetail>(call("GET", `${statementsUrl}/${id}`));
  /** `B_end`, `T_out`, `T_ahead` and the difference as the reconciliation view reads them now. */
  const figures = async (id: string) => {
    const { bEnd, tOut, tAhead, difference } = await reconciliation(id);
    return { bEnd, tOut, tAhead, difference };
  };
  return {
    preview,
    adjust,
    adjusted,
    reversePreview,
    reverse,
    complete,
    completed,
    reopen,
    detail,
    figures,
  };
}
