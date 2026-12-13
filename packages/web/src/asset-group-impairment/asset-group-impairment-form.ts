import {
  type AssetGroupImpairmentAssetField,
  type AssetGroupImpairmentAssetForm,
  type AssetGroupImpairmentField,
  type AssetGroupImpairmentFieldCode,
  type AssetGroupImpairmentForm,
  type AssetGroupImpairmentInput,
  assetGroupImpairmentFieldIssues,
  assetGroupImpairmentInput,
  calculateAssetGroupImpairment,
  hundredths,
  isBlank,
} from "@erp/core/contracts/asset-group-impairment";

// FAMA-55 (D1192): FA-28's form and what the page derives from it without React: the asset rows
// for a new k, the wire input, the business key and the issues by field. The form is the core's
// own form, so the page, the core and ✦ all read the same object.

export const fields = [
  "goodwill",
  "groupNetFairValue",
  "valueInUse",
  "count",
] as const satisfies readonly AssetGroupImpairmentField[];
export const assetFields = [
  "carrying",
  "netFairValue",
] as const satisfies readonly AssetGroupImpairmentAssetField[];

/** A new page: every field empty and no asset row until k is given. */
export const emptyForm: AssetGroupImpairmentForm = {
  goodwill: "",
  groupNetFairValue: "",
  valueInUse: "",
  count: "",
  assets: [],
};

const emptyAsset: AssetGroupImpairmentAssetForm = { carrying: "", netFairValue: "" };

/** Teaching sample FA-28 (FAMA-55), the same numbers as `@erp/core/textbook` `fa28Inputs`. */
export const fa28Form: AssetGroupImpairmentForm = {
  goodwill: "600000.00",
  groupNetFairValue: "3800000.00",
  valueInUse: "4000000.00",
  count: "3",
  assets: [
    { carrying: "1000000.00", netFairValue: "" },
    { carrying: "1500000.00", netFairValue: "1400000.00" },
    { carrying: "2500000.00", netFairValue: "" },
  ],
};

/** k as a row count when the core finds no problem with it. */
function legalCount(form: AssetGroupImpairmentForm): number | undefined {
  const wrong = assetGroupImpairmentFieldIssues(form).some(({ path }) => path[0] === "count");
  return wrong ? undefined : Number(form.count);
}

/**
 * The form after a scalar field is typed. A legal k keeps the first min(old, new) rows and adds
 * empty ones; an illegal k keeps the rows of the last legal k (D1192 inputs).
 */
export function withField(
  form: AssetGroupImpairmentForm,
  field: AssetGroupImpairmentField,
  value: string,
): AssetGroupImpairmentForm {
  const next = { ...form, [field]: value };
  const count = legalCount(next);
  if (count === undefined) return next;
  const kept = next.assets.slice(0, count);
  const added = Array.from({ length: count - kept.length }, () => emptyAsset);
  return { ...next, assets: [...kept, ...added] };
}

/** The form after one asset cell is typed. */
export function withAsset(
  form: AssetGroupImpairmentForm,
  at: number,
  field: AssetGroupImpairmentAssetField,
  value: string,
): AssetGroupImpairmentForm {
  const assets = form.assets.map((asset, index) =>
    index === at ? { ...asset, [field]: value } : asset,
  );
  return { ...form, assets };
}

/**
 * What ✦ sends: the core's four keys. k is not on the wire — it is the number of assets — so while
 * k itself is wrong no asset is sent and the server refuses the input as the page does.
 */
export function wireInput(form: AssetGroupImpairmentForm): AssetGroupImpairmentInput {
  const input = assetGroupImpairmentInput(form);
  return legalCount(form) === undefined ? { ...input, assets: [] } : input;
}

/** A field's key in the issue map: its name, or `assets.i.carrying` / `assets.i.netFairValue`. */
export type FieldKey =
  | AssetGroupImpairmentField
  | `assets.${number}.${AssetGroupImpairmentAssetField}`;
const keyOf = (path: readonly (string | number)[]) => path.join(".") as FieldKey;

/**
 * One field as the stale rule sees it (S59 rule 11): whether the core accepts it, and its value
 * once its own format rule reads it — amounts in whole cents, k as an integer, an empty optional
 * field as null. Text the format rule refuses stays as typed, so "3.0" differs from "3" while
 * "1000000" and "1000000.00" are one amount.
 */
function fieldState(whole: boolean, value: string, code?: AssetGroupImpairmentFieldCode) {
  const valid = code === undefined;
  if (code === "required" || code === "invalid") return [valid, value] as const;
  if (isBlank(value)) return [valid, null] as const;
  return [valid, `${whole ? BigInt(value) : hundredths(value)}`] as const;
}

/**
 * The business key: the company and each field's state, so an answer is stale if and only if a
 * field's validity or normalised value changes. It never calls the calculation.
 */
export function businessKey(company: string, form: AssetGroupImpairmentForm): string {
  const codes = new Map(
    assetGroupImpairmentFieldIssues(form).map(({ path, code }) => [keyOf(path), code]),
  );
  const scalars = fields.map((field) =>
    fieldState(field === "count", form[field], codes.get(field)),
  );
  const rows = form.assets.map((asset, at) =>
    assetFields.map((field) => fieldState(false, asset[field], codes.get(`assets.${at}.${field}`))),
  );
  return `${company} ${JSON.stringify([scalars, rows])}`;
}

/**
 * The core's result — computed here once per render, claims included (S62 rule 30) — and each
 * field's problem by its key. An empty scalar field is not marked, it only keeps the result
 * hidden; an empty carrying amount is marked `required`, so the rows a larger k adds say so.
 */
export function issuesByField(form: AssetGroupImpairmentForm) {
  const calculated = calculateAssetGroupImpairment(form);
  const issues = new Map<FieldKey, AssetGroupImpairmentFieldCode>();
  if (calculated.status !== "fieldIssues") return { calculated, issues };
  for (const { path, code } of calculated.issues)
    if (code !== "required" || path[0] === "assets") issues.set(keyOf(path), code);
  return { calculated, issues };
}
