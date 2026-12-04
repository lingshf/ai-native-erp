import { DomainError, formatMinor } from "@erp/core/domain";
import type { FxRevaluationRunListItem, FxRevaluationScope } from "../fx-revaluation-repository.ts";
import type { MasterDataRepository } from "../master-data.ts";
import { required } from "../trade-item-detail.ts";
import type { AiInterpretRequest } from "./index.ts";

const RUN_ID = /^[0-9A-Za-z_-]{1,64}$/u;

/**
 * AI-12 `fxRevaluation` (AI epic §2.1, D894): the only keys sent for this scope. One recorded run
 * with the run list's totals (D877) and its lines per currency; amounts are decimal strings in the
 * accounting currency. A cancel run carries its target's counts and rates, gain and loss negated.
 * Never an object id, open item, party or journal.
 */
export interface FxRevaluationContext {
  readonly scope: "fxRevaluation";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly month: string;
  readonly currency: string;
  readonly run: {
    readonly scope: FxRevaluationScope;
    readonly revaluationDate: string;
    readonly accountingDate: string;
    readonly reversal: boolean;
    /** The revaluation date of the run a cancel run cancels; null for an original run. */
    readonly reverses: string | null;
    readonly reversed: boolean;
  };
  readonly objectCount: number;
  readonly gain: string;
  readonly loss: string;
  readonly currencies: readonly {
    readonly currency: string;
    readonly lineCount: number;
    readonly rateE8: number;
    readonly factor: number;
    readonly validFrom: string;
    readonly version: number;
    readonly gain: string;
    readonly loss: string;
  }[];
  /** The scope's last original run before this one that is not cancelled. */
  readonly previousRun: {
    readonly revaluationDate: string;
    readonly gain: string;
    readonly loss: string;
  } | null;
}

export function acceptsFxRevaluation({ scope }: AiInterpretRequest): boolean {
  return (
    scope.kind === "fxRevaluation" && typeof scope.runId === "string" && RUN_ID.test(scope.runId)
  );
}

type Money = (minor: number) => string;

async function runTotals(repo: MasterDataRepository, company: string, runId: string) {
  const run = await repo.fxRevaluationRunTotals(company, runId);
  if (!run) throw new DomainError("NOT_FOUND");
  return run;
}

/** The last original, uncancelled run of the scope dated before `date`, with its totals. */
async function previousRun(
  repo: MasterDataRepository,
  company: string,
  run: FxRevaluationRunListItem,
  money: Money,
) {
  const runs = await repo.fxRevaluationScopeRuns(company, run.scope);
  const earlier = runs.filter(
    (other) =>
      other.cancels === null &&
      other.cancelledBy === null &&
      other.revaluationDate < run.revaluationDate,
  );
  const last = earlier.at(-1);
  if (!last) return null;
  const totals = await runTotals(repo, company, last.runId);
  const { revaluationDate } = totals;
  return { revaluationDate, gain: money(totals.gainMinor), loss: money(totals.lossMinor) };
}

/** An unknown run is the lines endpoint's NOT_FOUND; a month other than its date's is invalid. */
export async function readFxRevaluationContext(
  repo: MasterDataRepository,
  input: AiInterpretRequest,
): Promise<FxRevaluationContext> {
  if (input.scope.kind !== "fxRevaluation") throw new TypeError("fxRevaluation scope expected");
  const owner = required(await repo.company(input.company));
  const run = await runTotals(repo, owner.code, input.scope.runId);
  if (run.revaluationDate.slice(0, 7) !== input.month) throw new DomainError("INVALID_INPUT");
  const money: Money = (minor) => formatMinor(minor, owner.scale);
  const target = run.cancels && (await repo.fxRevaluationRun(owner.code, run.cancels));
  const currencies = await repo.fxRevaluationCurrencyTotals(owner.code, run.runId);
  return {
    scope: "fxRevaluation",
    teaching: input.teaching,
    language: input.language,
    month: input.month,
    currency: owner.currency,
    run: {
      scope: run.scope,
      revaluationDate: run.revaluationDate,
      accountingDate: run.accountingDate,
      reversal: run.cancels !== null,
      reverses: target ? target.revaluationDate : null,
      reversed: run.cancelledBy !== null,
    },
    objectCount: run.objectCount,
    gain: money(run.gainMinor),
    loss: money(run.lossMinor),
    currencies: currencies.map(({ gainMinor, lossMinor, ...line }) => ({
      ...line,
      gain: money(gainMinor),
      loss: money(lossMinor),
    })),
    previousRun: await previousRun(repo, owner.code, run, money),
  };
}
