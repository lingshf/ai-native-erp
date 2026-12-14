// FG32-A (D1197): prepaid-expense and deferred-revenue amortization schedules — a schedule split
// once into monthly amounts, each period posted to the ledger as its own DEFER journal.
import {
  DEFERRAL_PAGE_SIZE,
  type DeferralPeriodCommand,
  type DeferralScheduleConfirm,
  type DeferralScheduleDetail,
  type DeferralSchedulePage,
  type DeferralScheduleRequest,
} from "@erp/core/contracts/deferral-schedule";
import { deferralScheduleIdSchema } from "@erp/core/contracts/deferral-schedule-schema";
import { DomainError } from "@erp/core/domain";
import { checkedShape } from "./costing-posting-command.ts";
import { scheduleAt, scheduleIfAny } from "./deferral-entry.ts";
import { postDeferralPeriod } from "./deferral-posting.ts";
import { reverseDeferralPeriod } from "./deferral-reversal.ts";
import { createDeferralSchedule, previewDeferralSchedule } from "./deferral-schedule-create.ts";
import type {
  DeferralContext,
  DeferralScheduleScope,
  DeferralScheduleStore,
  DeferralSchedulesAfter,
} from "./deferral-schedule-repository.ts";
import { deferralDetail, deferralSummary, scheduleStatus } from "./deferral-schedule-status.ts";
import type { JournalService, JournalTools } from "./journals.ts";
import type { MasterDataRepository } from "./master-data.ts";
import type { ExecutionLane } from "./use-cases.ts";

/** The opaque cursor: the hex of "<created at>|<schedule id>", both ASCII. */
export const encodeDeferralCursor = (after: DeferralSchedulesAfter) =>
  [...`${after.createdAt}|${after.id}`]
    .map((char) => char.charCodeAt(0).toString(16).padStart(2, "0"))
    .join("");

/** §9: a cursor that does not decode starts the list again at page 1. */
export function decodeDeferralCursor(cursor: string | undefined): DeferralSchedulesAfter | null {
  if (cursor === undefined || !/^(?:[0-9a-f]{2})+$/u.test(cursor)) return null;
  const codes = (cursor.match(/../gu) ?? []).map((pair) => Number.parseInt(pair, 16));
  const [createdAt = "", id = "", ...rest] = String.fromCharCode(...codes).split("|");
  const valid =
    rest.length === 0 && createdAt.length > 0 && deferralScheduleIdSchema.safeParse(id).success;
  return valid ? { createdAt, id } : null;
}

async function schedulesPage(
  repo: DeferralScheduleScope,
  company: string,
  cursor: string | undefined,
): Promise<DeferralSchedulePage> {
  const rows = await repo.deferralSchedulesPage(
    company,
    decodeDeferralCursor(cursor),
    DEFERRAL_PAGE_SIZE + 1,
  );
  const shown = rows.slice(0, DEFERRAL_PAGE_SIZE);
  const items = await Promise.all(
    shown.map(async (schedule) => {
      const first = schedule.lines[0]?.period ?? "";
      const last = schedule.lines.at(-1)?.period ?? "";
      const statuses = await repo.deferralPeriodStatuses(company, first, last);
      return deferralSummary(schedule, scheduleStatus(schedule, statuses));
    }),
  );
  const tail = shown.at(-1);
  const more = rows.length > DEFERRAL_PAGE_SIZE && tail;
  return { items, next: more ? encodeDeferralCursor(tail) : null };
}

/** The interpretation's repository carries the deferral port, as the storage repository does. */
function deferralScopeOf(repo: MasterDataRepository): DeferralScheduleScope {
  const scope = repo as Partial<DeferralScheduleScope> & MasterDataRepository;
  if (
    typeof scope.deferralSchedule !== "function" ||
    typeof scope.deferralPeriodStatuses !== "function"
  )
    throw new TypeError("the read has no deferral schedule port");
  return scope as DeferralScheduleScope;
}

export class DeferralScheduleService {
  private readonly store: DeferralScheduleStore;
  private readonly journals: JournalService;
  private readonly tools: JournalTools;
  constructor(store: DeferralScheduleStore, journals: JournalService, tools: JournalTools) {
    this.store = store;
    this.journals = journals;
    this.tools = tools;
  }

  preview(company: string, request: DeferralScheduleRequest) {
    return this.store.read((repo) => previewDeferralSchedule(this.context(repo), company, request));
  }
  /** One write transaction: the source quota is checked again beside the insert (§4). */
  create(company: string, confirm: DeferralScheduleConfirm) {
    return this.store.write((repo) => createDeferralSchedule(this.context(repo), company, confirm));
  }
  schedules(company: string, cursor?: string) {
    return this.store.read((repo) => schedulesPage(repo, company, cursor));
  }
  schedule(company: string, id: string): Promise<DeferralScheduleDetail> {
    if (!deferralScheduleIdSchema.safeParse(id).success) throw new DomainError("INVALID_INPUT");
    return this.store.read(async (repo) => {
      const { schedule, status } = await scheduleAt(this.context(repo), company, id);
      return deferralDetail(schedule, status);
    });
  }
  /** §6: without `approve` a preview on the read lane; with it, the confirm on the write lane. */
  post(company: string, scheduleId: string, period: string, command: DeferralPeriodCommand) {
    const target = { scheduleId: checkedShape(deferralScheduleIdSchema, scheduleId), period };
    const run = (repo: DeferralScheduleScope) =>
      postDeferralPeriod(this.context(repo), company, target, command);
    return command.approve === true ? this.store.write(run) : this.store.read(run);
  }
  /** §7: as `post`, for the latest standing posting. */
  reverse(company: string, scheduleId: string, period: string, command: DeferralPeriodCommand) {
    const target = { scheduleId: checkedShape(deferralScheduleIdSchema, scheduleId), period };
    const run = (repo: DeferralScheduleScope) =>
      reverseDeferralPeriod(this.context(repo), company, target, command);
    return command.approve === true ? this.store.write(run) : this.store.read(run);
  }

  /** §10's reader: the detail on the interpretation's own read, or null for an unknown id. */
  async deferralScheduleOn(
    repo: MasterDataRepository,
    company: string,
    id: string,
  ): Promise<DeferralScheduleDetail | null> {
    const found = await scheduleIfAny(deferralScopeOf(repo), company, id);
    return found && deferralDetail(found.schedule, found.status);
  }

  private context(repo: DeferralScheduleScope): DeferralContext {
    return { repo, journals: this.journals, tools: this.tools };
  }
}

/** `post` and `reverse` confirm on the write lane; their previews take it too, as they share a call. */
export const deferralScheduleLanes = {
  preview: "heavy",
  create: "write",
  schedules: "light",
  schedule: "light",
  post: "write",
  reverse: "write",
} as const satisfies Record<string, ExecutionLane>;

export type DeferralScheduleApi = Pick<DeferralScheduleService, keyof typeof deferralScheduleLanes>;
