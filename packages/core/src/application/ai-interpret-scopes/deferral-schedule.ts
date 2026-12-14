import type { DeferralScheduleDetail } from "@erp/core/contracts/deferral-schedule";
import type { MasterDataRepository } from "../master-data.ts";
import type { AiInterpretContext, AiInterpretRequest, InterpretReaders } from "./index.ts";
import {
  deferralScheduleClaimsInstruction,
  deferralScheduleState,
} from "./deferral-schedule-instructions.ts";

/** FG32-A §10: one schedule's detail as the page shows it, or null when the company has none. */
export interface DeferralScheduleReader {
  deferralScheduleOn(
    repo: MasterDataRepository,
    company: string,
    id: string,
  ): Promise<DeferralScheduleDetail | null>;
}

/** §10: only the schedule's id; the server reads everything else. */
export interface DeferralScheduleInterpretScope {
  readonly kind: "deferralSchedule";
  readonly scheduleId: string;
}

/**
 * §10's whitelist, exactly these keys. No name, account, report group, source, schedule, journal
 * or company id, and no `sourceStatus` (the page shows it; the answer never speaks of the source).
 */
export interface DeferralScheduleFacts {
  readonly kind: DeferralScheduleDetail["kind"];
  readonly method: DeferralScheduleDetail["method"];
  readonly startDate: string;
  readonly endDate: string;
  readonly periodCount: number;
  readonly postedCount: number;
  /** Periods reversed at least once, whether or not posted again since. */
  readonly reversedCount: number;
  readonly zeroCount: number;
  readonly nextPeriod: string | null;
  readonly totalMinor: number;
  readonly postedMinor: number;
  readonly remainingMinor: number;
  readonly firstAmountMinor: number;
  readonly lastAmountMinor: number;
}

/** `schedule` is null for an id the company does not have: the scope answers `invalid` (§10). */
export interface DeferralScheduleInterpretContext {
  readonly scope: "deferralSchedule";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly schedule: DeferralScheduleFacts | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

/** The service's own guard; the route's strict contract holds the same rule. */
export function acceptsDeferralSchedule({ scope }: AiInterpretRequest): boolean {
  return scope.kind === "deferralSchedule" && UUID.test(scope.scheduleId);
}

/** The whitelisted facts of a schedule's detail. */
export function deferralScheduleFactsOf(detail: DeferralScheduleDetail): DeferralScheduleFacts {
  const { kind, method, startDate, endDate, periodCount, nextPeriod } = detail;
  const { totalMinor, postedMinor, remainingMinor, periods } = detail;
  const count = (test: (period: (typeof periods)[number]) => boolean) =>
    periods.filter(test).length;
  return {
    ...{ kind, method, startDate, endDate, periodCount },
    postedCount: count((period) => period.state === "posted"),
    reversedCount: count((period) => period.reversalEntryIds.length > 0),
    zeroCount: count((period) => period.state === "zero"),
    ...{ nextPeriod, totalMinor, postedMinor, remainingMinor },
    firstAmountMinor: periods[0]?.amountMinor ?? 0,
    lastAmountMinor: periods.at(-1)?.amountMinor ?? 0,
  };
}

type Shared = Pick<DeferralScheduleInterpretContext, "teaching" | "language">;

export function deferralScheduleContextOf(
  detail: DeferralScheduleDetail | null,
  { teaching, language }: Shared,
): DeferralScheduleInterpretContext {
  const schedule = detail ? deferralScheduleFactsOf(detail) : null;
  return { scope: "deferralSchedule", teaching, language, schedule };
}

export async function readDeferralScheduleContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  _clock?: unknown,
  readers?: InterpretReaders,
): Promise<DeferralScheduleInterpretContext> {
  if (input.scope.kind !== "deferralSchedule") throw new TypeError("deferralSchedule expected");
  if (!readers?.deferralSchedule) throw new TypeError("deferralSchedule needs its reader");
  const detail = await readers.deferralSchedule.deferralScheduleOn(
    repo,
    input.company,
    input.scope.scheduleId,
  );
  return deferralScheduleContextOf(detail, input);
}

/** §10: an unknown schedule is `invalid` and never reaches the model. */
export function deferralScheduleRefusal(context: AiInterpretContext) {
  if (context.scope !== "deferralSchedule" || context.schedule !== null) return undefined;
  return [{ path: ["scheduleId"], code: "not_found" }];
}

/** FG32-A (§10): the registry entry; one schedule is one row. */
export const deferralScheduleScope = {
  accepts: acceptsDeferralSchedule,
  read: readDeferralScheduleContext,
  rows: () => 1,
  maxRows: 1,
  refusal: deferralScheduleRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "deferralSchedule" && context.schedule
      ? deferralScheduleClaimsInstruction(context.schedule, deferralScheduleState(context.schedule))
      : "",
};
