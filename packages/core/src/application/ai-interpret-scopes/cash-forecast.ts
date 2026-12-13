import {
  CASH_FORECAST_MAX_DELAY,
  CASH_FORECAST_MAX_WEEKS,
  type CashForecastAssumptions,
  type CashForecastOverdue,
  type CashForecastResultDto,
  cashForecastOverdueValues,
} from "@erp/core/contracts/cash-forecast";
import type { CashForecastQuery } from "@erp/core/contracts/cash-forecast";
import { formatMinor } from "@erp/core/domain";
import { CashForecastError } from "../cash-forecast.ts";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import { cashForecastClaimsInstruction } from "./cash-forecast-instructions.ts";
import type { AiInterpretContext, AiInterpretRequest, InterpretReaders } from "./index.ts";

/** FG27-A (D1185 ②): the forecast, recomputed on the interpretation's own read. */
export interface CashForecastReader {
  cashForecastOn(
    repo: MasterDataRepository,
    query: CashForecastQuery,
  ): Promise<CashForecastResultDto>;
}

/** The page's committed assumptions (start month is the request's `month`) and its snapshot. */
export interface CashForecastScope {
  readonly kind: "cashForecast";
  readonly weeks: number;
  readonly arDelay: number;
  readonly apDelay: number;
  readonly overdue: CashForecastOverdue;
  readonly snapshot: string;
}

type Flows = { readonly inflow: string; readonly outflow: string };
type Money = "inflow" | "outflow" | "net" | "balance";
type Shown<T> = { readonly [K in keyof T]: K extends Money ? string : T[K] };

/**
 * FG27-A `cashForecast` (D1185 ②): the only keys sent — the assumptions and the aggregates. No
 * party, document number, single item or snapshot; amounts are in the accounting currency.
 */
export interface CashForecastContext {
  readonly scope: "cashForecast";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly assumptions: CashForecastAssumptions;
  readonly opening: string;
  readonly weeks: readonly Shown<CashForecastResultDto["weeks"][number]>[];
  readonly unscheduled: Flows;
  readonly excluded: Flows;
  readonly beyond: Flows;
  readonly claims: {
    readonly gap:
      | { readonly kind: "none" }
      | {
          readonly kind: "some";
          readonly firstWeek: number;
          readonly balance: string;
          readonly weeks: number;
        };
    readonly lowest: { readonly week: number; readonly balance: string };
    readonly omitted: "none" | "some";
  };
}

const within = (value: unknown, min: number, max: number) =>
  Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;

/** The service's own guard; the route's strict contract holds the same rules. */
export function acceptsCashForecast({ scope }: AiInterpretRequest): boolean {
  return (
    scope.kind === "cashForecast" &&
    within(scope.weeks, 1, CASH_FORECAST_MAX_WEEKS) &&
    within(scope.arDelay, 0, CASH_FORECAST_MAX_DELAY) &&
    within(scope.apDelay, 0, CASH_FORECAST_MAX_DELAY) &&
    (cashForecastOverdueValues as readonly string[]).includes(scope.overdue) &&
    /^[0-9a-f]{64}$/u.test(scope.snapshot)
  );
}

type Shared = Pick<CashForecastContext, "teaching" | "language">;

/** The whitelisted context of a forecast, amounts formatted at the company's scale. */
export function cashForecastContextOf(
  result: Omit<CashForecastResultDto, "company" | "month" | "cutoff" | "generatedAt" | "snapshot">,
  scale: number,
  { teaching, language }: Shared,
): CashForecastContext {
  const money = (minor: number) => formatMinor(minor, scale);
  const flows = ({ inflow, outflow }: CashForecastResultDto["beyond"]) => ({
    inflow: money(inflow),
    outflow: money(outflow),
  });
  const { gap, lowest, omitted } = result.claims;
  return {
    scope: "cashForecast",
    teaching,
    language,
    assumptions: result.assumptions,
    opening: money(result.opening),
    weeks: result.weeks.map(({ week, from, to, inflow, outflow, net, balance }) => ({
      ...{ week, from, to, inflow: money(inflow), outflow: money(outflow) },
      ...{ net: money(net), balance: money(balance) },
    })),
    unscheduled: flows(result.unscheduled),
    excluded: flows(result.excluded),
    beyond: flows(result.beyond),
    claims: {
      gap: gap.kind === "none" ? gap : { ...gap, balance: money(gap.balance) },
      lowest: { week: lowest.week, balance: money(lowest.balance) },
      omitted,
    },
  };
}

/**
 * Recomputes the forecast from the request's assumptions on the same read (D1185 ②): its own 400 /
 * 404 / 422 pass through, and a snapshot other than the page's is 409 `stale_snapshot`.
 */
export async function readCashForecastContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
  _clock?: unknown,
  readers?: InterpretReaders,
): Promise<CashForecastContext> {
  if (input.scope.kind !== "cashForecast") throw new TypeError("cashForecast scope expected");
  if (!readers?.cashForecast) throw new TypeError("cashForecast needs the forecast reader");
  const { company, month, teaching, language, scope } = input;
  const result = await readers.cashForecast.cashForecastOn(repo, {
    company,
    month,
    weeks: String(scope.weeks),
    arDelay: String(scope.arDelay),
    apDelay: String(scope.apDelay),
    overdue: scope.overdue,
  });
  if (result.snapshot !== scope.snapshot) throw new CashForecastError("stale_snapshot");
  const { scale } = required(await repo.company(company));
  return cashForecastContextOf(result, scale, { teaching, language });
}

/** FG27-A (D1185 ②): the registry entry; each week counts as a row. */
export const cashForecastScope = {
  accepts: acceptsCashForecast,
  read: readCashForecastContext,
  rows: (context: { readonly scope: string }) =>
    context.scope === "cashForecast" ? (context as CashForecastContext).weeks.length : 0,
  maxRows: CASH_FORECAST_MAX_WEEKS,
  claims: (context: AiInterpretContext) =>
    context.scope === "cashForecast" ? cashForecastClaimsInstruction(context.claims) : "",
};
