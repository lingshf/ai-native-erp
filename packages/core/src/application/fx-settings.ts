// fx design §6.5 (D771): FX gain/loss account revisions, each with a business effective date.
import { checkedPage, type Account, type Page, type PageQuery } from "@erp/core/domain";
import type { MasterDataRepository } from "./master-data.ts";
import { FxError, ensure, fxFieldError, isDay } from "./fx-errors.ts";

export const fxSettingsAccountFields = [
  "realizedGain",
  "realizedLoss",
  "unrealizedGain",
  "unrealizedLoss",
] as const;
export type FxSettingsInput = Readonly<
  Record<(typeof fxSettingsAccountFields)[number], string> & { effectiveFrom: string }
>;
export interface FxSettings extends FxSettingsInput {
  readonly revision: number;
  readonly recordedAt: string;
}
type Dated = Pick<FxSettings, "effectiveFrom">;

export interface FxSettingsRepository {
  /** Revisions oldest first, keyset-paged by revision. */
  fxSettingsPage(company: string, query: PageQuery): Promise<Page<FxSettings>>;
  /** The latest effective_from on or before `date`, then the highest revision; one row. */
  effectiveFxSettings(company: string, date: string): Promise<FxSettings | null>;
  /** The highest revision, which also carries the latest effective_from (dates never go back). */
  latestFxSettings(company: string): Promise<FxSettings | null>;
  insertFxSettings(company: string, settings: FxSettings): Promise<void>;
  /** The latest business day a foreign settlement or apply (FX-06) used the settings; null if none. */
  latestFxSettingsUse(company: string): Promise<string | null>;
}

const REVISION_CURSOR = /^[1-9]\d{0,8}$/u;
const isProfitAndLoss = (account: Account) =>
  account.purpose === "general" &&
  (account.category === "REVENUE" || account.category === "EXPENSE");

/** A new revision may not take effect before the latest one, nor on or before a day already used. */
export function isFxSettingsBackdated(
  effectiveFrom: string,
  latest: Dated | null,
  latestUse: string | null,
): boolean {
  return (
    (latest !== null && latest.effectiveFrom > effectiveFrom) ||
    (latestUse !== null && effectiveFrom <= latestUse)
  );
}

/** One page of revisions; FX_POLICY_MISSING when the company has none. */
export async function readFxSettings(
  repo: MasterDataRepository,
  company: string,
  query: PageQuery,
): Promise<Page<FxSettings>> {
  ensure(query.cursor === undefined || REVISION_CURSOR.test(query.cursor), "cursor");
  const page = await repo.fxSettingsPage(company, checkedPage(query));
  if (!query.cursor && !page.items.length) throw new FxError("FX_POLICY_MISSING");
  return page;
}

/** The revision in force on `date`; FX_POLICY_MISSING when none applies yet. */
export async function readEffectiveFxSettings(
  repo: MasterDataRepository,
  company: string,
  date: string,
): Promise<FxSettings> {
  ensure(isDay(date), "date");
  const selected = await repo.effectiveFxSettings(company, date);
  if (!selected) throw new FxError("FX_POLICY_MISSING");
  return selected;
}

/** §6.5: four existing ordinary P&L accounts; FX-01 needs distinct unrealized gain and loss. */
async function checkSettingsAccounts(
  repo: MasterDataRepository,
  company: string,
  input: FxSettingsInput,
) {
  for (const field of fxSettingsAccountFields) {
    const account = await repo.account(company, input[field]);
    if (!account) throw fxFieldError(field, "accountUnknown");
    if (account.purpose === "control") throw fxFieldError(field, "controlAccount");
    if (!isProfitAndLoss(account)) throw fxFieldError(field, "profitAndLossAccount");
  }
  if (input.unrealizedGain === input.unrealizedLoss)
    throw fxFieldError("unrealizedLoss", "distinctAccounts");
}

/** Appends the next revision; FX_SETTINGS_BACKDATED (nothing written) per D771. */
export async function saveFxSettings(
  repo: MasterDataRepository,
  company: string,
  input: FxSettingsInput,
  recordedAt: string,
): Promise<FxSettings> {
  ensure(isDay(input.effectiveFrom), "effectiveFrom");
  await checkSettingsAccounts(repo, company, input);
  const latest = await repo.latestFxSettings(company);
  const latestUse = await repo.latestFxSettingsUse(company);
  if (isFxSettingsBackdated(input.effectiveFrom, latest, latestUse))
    throw new FxError("FX_SETTINGS_BACKDATED");
  const settings = { ...input, revision: (latest?.revision ?? 0) + 1, recordedAt };
  await repo.insertFxSettings(company, settings);
  return settings;
}
