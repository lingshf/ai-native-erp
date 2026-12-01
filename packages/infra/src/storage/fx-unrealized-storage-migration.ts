// FX-12: the schema objects of migration 030. It adds the U sources with their immutability
// triggers and the U balances, and drops the revaluation lines' object index; the rebuilt journal
// keeps its 026 name and triggers. The registry (`migrations.ts`) passes in its versions and 028
// names, so this module does not import it.
export const fxUnrealizedStorageNames = [
  "table:fx_unrealized_sources",
  "table:fx_unrealized_balances",
  "trigger:fx_unrealized_sources_no_update",
  "trigger:fx_unrealized_sources_no_delete",
];
export const fxUnrealizedStorageDropped = ["index:fx_revaluation_lines_object"];

/** The migration versions that add (028) and restructure (030) the revaluation storage. */
export type FxRevaluationVersions = { revaluation: number; unrealizedStorage: number };

/** The 028 and 030 objects a ledger at version `latest` has, given the 028 object names. */
export function fxRevaluationObjects(
  latest: number,
  versions: FxRevaluationVersions,
  revaluationNames: readonly string[],
): string[] {
  if (latest < versions.revaluation) return [];
  if (latest < versions.unrealizedStorage) return [...revaluationNames];
  return [
    ...revaluationNames.filter((name) => !fxUnrealizedStorageDropped.includes(name)),
    ...fxUnrealizedStorageNames,
  ];
}
