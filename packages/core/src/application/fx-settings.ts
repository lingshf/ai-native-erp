// fx design §6.5 (D771): FX gain/loss account revisions, each with a business effective date.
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
type Dated = Pick<FxSettings, "revision" | "effectiveFrom">;

export interface FxSettingsRepository {
  /** Every revision of the company, oldest first. */
  fxSettings(company: string): Promise<readonly FxSettings[]>;
  insertFxSettings(company: string, settings: FxSettings): Promise<void>;
  /** The latest FX business day already posted under the settings; null until FX-06/07 post. */
  latestFxSettingsUse(company: string): Promise<string | null>;
}

const isLater = (candidate: Dated, best: Dated) =>
  candidate.effectiveFrom > best.effectiveFrom ||
  (candidate.effectiveFrom === best.effectiveFrom && candidate.revision > best.revision);

/** The revision in force on `date`: the latest effective day on or before it, then the highest revision. */
export function selectFxSettings<T extends Dated>(revisions: readonly T[], date: string): T | null {
  let best: T | null = null;
  for (const revision of revisions)
    if (revision.effectiveFrom <= date && (best === null || isLater(revision, best)))
      best = revision;
  return best;
}

/** A new revision may not take effect before an existing one, nor on or before a day already used. */
export function isFxSettingsBackdated(
  effectiveFrom: string,
  revisions: readonly Dated[],
  latestUse: string | null,
): boolean {
  return (
    revisions.some((revision) => revision.effectiveFrom > effectiveFrom) ||
    (latestUse !== null && effectiveFrom <= latestUse)
  );
}

/** Every revision; FX_POLICY_MISSING when the company has none. */
export async function readFxSettings(
  repo: MasterDataRepository,
  company: string,
): Promise<readonly FxSettings[]> {
  const revisions = await repo.fxSettings(company);
  if (!revisions.length) throw new FxError("FX_POLICY_MISSING");
  return revisions;
}

/** The revision in force on `date`; FX_POLICY_MISSING when none applies yet. */
export async function readEffectiveFxSettings(
  repo: MasterDataRepository,
  company: string,
  date: string,
): Promise<FxSettings> {
  ensure(isDay(date), "date");
  const selected = selectFxSettings(await readFxSettings(repo, company), date);
  if (!selected) throw new FxError("FX_POLICY_MISSING");
  return selected;
}

async function checkSettingsAccounts(
  repo: MasterDataRepository,
  company: string,
  input: FxSettingsInput,
) {
  for (const field of fxSettingsAccountFields) {
    const account = await repo.account(company, input[field]);
    if (!account) throw fxFieldError(field, "accountUnknown");
    if (account.purpose === "control") throw fxFieldError(field, "controlAccount");
  }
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
  const revisions = await repo.fxSettings(company);
  const latestUse = await repo.latestFxSettingsUse(company);
  if (isFxSettingsBackdated(input.effectiveFrom, revisions, latestUse))
    throw new FxError("FX_SETTINGS_BACKDATED");
  const settings = { ...input, revision: revisions.length + 1, recordedAt };
  await repo.insertFxSettings(company, settings);
  return settings;
}
