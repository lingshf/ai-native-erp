// FG32-B (D1208, D1209): accrued expenses and revenue — journal A at the end of month M, reversed
// by R on the first day of M+1 or voided by V, each through A's correction chain.
import {
  ACCRUAL_PAGE_SIZE,
  type AccrualConfirm,
  type AccrualCreateOutcome,
  type AccrualDetail,
  type AccrualOutcome,
  type AccrualPage,
  type AccrualPreviewResult,
  type AccrualRequest,
  type AccrualReversals,
  type AccrualSettleCommand,
  type AccrualSettleResult,
  type AccrualSummary,
} from "@erp/core/contracts/accrual";
import { accrualIdSchema } from "@erp/core/contracts/accrual-schema";
import { DomainError } from "@erp/core/domain";
import { checkedShape } from "./costing-posting-command.ts";
import type { AccrualReversalFailureLog } from "./accrual-control.ts";
import { createAccrual, rehearseAccrual } from "./accrual-create.ts";
import { withRollback } from "./accrual-plan.ts";
import type {
  AccrualContext,
  AccrualScope,
  AccrualStore,
  StoredAccrual,
} from "./accrual-repository.ts";
import {
  autoSettleKey,
  clientSettleKey,
  rehearseSettlement,
  settleAccrual,
} from "./accrual-settle.ts";
import { decodeDeferralCursor, encodeDeferralCursor } from "./deferral-schedules.ts";
import type { JournalService, JournalTools } from "./journals.ts";
import type { ExecutionLane } from "./use-cases.ts";

const accrualSummary = (row: StoredAccrual): AccrualSummary => ({
  ...{ id: row.id, kind: row.kind, name: row.name, amountMinor: row.amountMinor },
  ...{ period: row.period, accrualDate: row.accrualDate, reversalDate: row.reversalDate },
  status: row.settlement?.outcome ?? "pending",
  createdAt: row.createdAt,
});

function accrualDetail(row: StoredAccrual): AccrualDetail {
  const { settlement } = row;
  return {
    ...accrualSummary(row),
    ...{ basis: row.basis, balanceAccount: row.balanceAccount, plAccount: row.plAccount },
    accrualEntryId: row.accrualEntryId,
    settlement: settlement && {
      ...{ outcome: settlement.outcome, entryId: settlement.entryId, date: settlement.date },
      originalId: row.accrualEntryId,
    },
  };
}

/** §7: newest first, 50 a page; the cursor is FG32-A's ("<created at>|<v4 id>" in hex). */
async function accrualsPage(
  repo: AccrualScope,
  company: string,
  cursor: string | undefined,
): Promise<AccrualPage> {
  const after = decodeDeferralCursor(cursor);
  const rows = await repo.accrualsPage(company, after, ACCRUAL_PAGE_SIZE + 1);
  const shown = rows.slice(0, ACCRUAL_PAGE_SIZE);
  const tail = shown.at(-1);
  const more = rows.length > ACCRUAL_PAGE_SIZE && tail;
  return {
    items: shown.map(accrualSummary),
    next: more ? encodeDeferralCursor(tail) : null,
    pendingCount: await repo.accrualPendingCount(company),
  };
}

export class AccrualService {
  private readonly store: AccrualStore;
  private readonly journals: JournalService;
  private readonly tools: JournalTools;
  private readonly logFailure: AccrualReversalFailureLog;
  constructor(
    store: AccrualStore,
    journals: JournalService,
    tools: JournalTools,
    logFailure: AccrualReversalFailureLog,
  ) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
    this.logFailure = logFailure;
  }

  /** §4: a rehearsal of the confirm on the write lane, always rolled back. */
  preview(company: string, request: AccrualRequest): Promise<AccrualPreviewResult> {
    return withRollback(() =>
      this.store.write((repo) => rehearseAccrual(this.context(repo), company, request)),
    );
  }
  /** One write transaction posting A (and R) beside the accrual's rows. */
  create(company: string, confirm: AccrualConfirm): Promise<AccrualCreateOutcome> {
    return withRollback(() =>
      this.store.write((repo) => createAccrual(this.context(repo), company, confirm)),
    );
  }
  accruals(company: string, cursor?: string): Promise<AccrualPage> {
    return this.store.read((repo) => accrualsPage(repo, company, cursor));
  }
  accrual(company: string, id: string): Promise<AccrualDetail> {
    checkedShape(accrualIdSchema, id);
    return this.store.read(async (repo) => {
      const row = await repo.accrual(company, id);
      if (!row) throw new DomainError("NOT_FOUND");
      return accrualDetail(row);
    });
  }
  /** §7: R or V rehearsed and rolled back; the request body must be `{}`. */
  settlePreview(company: string, id: string, outcome: AccrualOutcome, body: unknown) {
    const target = { id: checkedShape(accrualIdSchema, id), outcome };
    return withRollback<AccrualSettleResult>(() =>
      this.store.write((repo) => rehearseSettlement(this.context(repo), company, target, body)),
    );
  }
  /** §7 D1209 ②: the manual R, the one exception to its automatic posting, or V. */
  settle(company: string, id: string, outcome: AccrualOutcome, command: AccrualSettleCommand) {
    const target = { id: checkedShape(accrualIdSchema, id), outcome };
    return withRollback(() =>
      this.store.write((repo) => {
        const ctx = this.context(repo);
        return settleAccrual(ctx, company, target, clientSettleKey(ctx, company, outcome, command));
      }),
    );
  }

  /**
   * §4 D1209 ②: after a month opens, R for every pending accrual due in it, each in its own
   * write transaction. A failure leaves that accrual pending: it is counted and recorded through
   * `logFailure`, not raised, so the opening and the other accruals stand and the user can still
   * post R by hand.
   */
  async reverseDue(company: string, month: string): Promise<AccrualReversals> {
    const due = await this.store.read((repo) =>
      repo.pendingAccrualsDue(company, month, month, Number.MAX_SAFE_INTEGER),
    );
    let posted = 0;
    for (const { id } of due.items) {
      const failure = await this.autoReverse(company, id);
      if (failure === null) posted += 1;
      else this.logFailure({ company, accrualId: id, month, reason: failure });
    }
    return { posted, pending: due.items.length - posted };
  }

  /** Posts one automatic R; null when it posted (or had), else why it did not. */
  private async autoReverse(company: string, id: string): Promise<string | null> {
    const target = { id, outcome: "reversed" as const };
    try {
      const result = await withRollback(() =>
        this.store.write((repo) => {
          const ctx = this.context(repo);
          return settleAccrual(ctx, company, target, autoSettleKey(ctx, company, id));
        }),
      );
      if (result.status === "created" || result.status === "replayed") return null;
      return result.status === "conflict" ? `conflict:${result.reason}` : result.status;
    } catch (error) {
      return error instanceof DomainError ? `error:${error.code}` : "error:unexpected";
    }
  }

  private context(repo: AccrualScope): AccrualContext {
    return { repo, journals: this.journals, tools: this.tools };
  }
}

/** The previews rehearse in a write transaction, so every call but the reads takes the write lane. */
export const accrualLanes = {
  preview: "write",
  create: "write",
  accruals: "light",
  accrual: "light",
  settlePreview: "write",
  settle: "write",
} as const satisfies Record<string, ExecutionLane>;

export type AccrualApi = Pick<AccrualService, keyof typeof accrualLanes>;
