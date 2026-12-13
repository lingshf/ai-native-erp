import {
  type AssetGroupImpairmentFigures,
  type AssetGroupImpairmentUnits,
  assetGroupImpairmentFigures,
} from "./asset-group-impairment-calc.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-55 (D1192): FA-28's asset group impairment test with goodwill (China's ASBE 8). A subpath
// export of its own (D814) holding the field rules and the pure calculation: the page calculates
// in the browser and the `assetGroupImpairment` interpret scope recomputes on the server with the
// same code. The wire schema is asset-group-impairment-schema.ts, the exact calculation -calc.ts
// and the claim gate -claims.ts.

export const MAX_ASSETS = 5;

/** One asset on the wire: its carrying amount and its fair value less costs of disposal. */
export interface AssetGroupImpairmentAssetInput {
  readonly carrying: string;
  /** Null when it cannot be measured reliably (left empty). */
  readonly netFairValue: string | null;
}
/** The wire input (D1192 ①); k is the number of assets. */
export interface AssetGroupImpairmentInput {
  readonly goodwill: string;
  readonly groupNetFairValue: string | null;
  readonly valueInUse: string;
  readonly assets: readonly AssetGroupImpairmentAssetInput[];
}

/** One asset row as typed; an empty net fair value is "" here and null on the wire. */
export interface AssetGroupImpairmentAssetForm {
  readonly carrying: string;
  readonly netFairValue: string;
}
/** The page's form: every field as typed, k included. */
export interface AssetGroupImpairmentForm {
  readonly goodwill: string;
  readonly groupNetFairValue: string;
  readonly valueInUse: string;
  readonly count: string;
  readonly assets: readonly AssetGroupImpairmentAssetForm[];
}
export type AssetGroupImpairmentField = "goodwill" | "groupNetFairValue" | "valueInUse" | "count";
export type AssetGroupImpairmentAssetField = keyof AssetGroupImpairmentAssetForm;

export type AssetGroupImpairmentFieldCode = "required" | "invalid" | "out_of_range";
export type AssetGroupImpairmentIssuePath =
  | readonly [AssetGroupImpairmentField]
  | readonly ["assets", number, AssetGroupImpairmentAssetField];
export interface AssetGroupImpairmentIssue {
  readonly path: AssetGroupImpairmentIssuePath;
  readonly code: AssetGroupImpairmentFieldCode;
}

type Code = AssetGroupImpairmentFieldCode | undefined;
/** Leading zeros are accepted; a sign parses so that −1 reads as out of range (D1192 ①). */
const AMOUNT = /^-?\d{1,16}(?:\.\d{1,2})?$/u;
const WHOLE = /^-?\d{1,12}$/u;
/** 999,999,999.99 and 9,999,999,999.99 in cents. */
const ASSET_MAX = 99_999_999_999n;
const GROUP_MAX = 999_999_999_999n;

/** Empty or whitespace only: the page and the schema both read it as "left empty" (null). */
export const isBlank = (value: string) => value.trim() === "";
/** The wire form of an optional amount: null when left empty. */
export const optionalAmount = (value: string | null) =>
  value === null || isBlank(value) ? null : value;

/** An amount from `min` to `max` cents; an empty one is `required` unless `optional`. */
function amountIssue(value: string, min: bigint, max: bigint, optional = false): Code {
  if (isBlank(value)) return optional ? undefined : "required";
  if (!AMOUNT.test(value)) return "invalid";
  const cents = hundredths(value);
  return cents < min || cents > max ? "out_of_range" : undefined;
}

/** k: a whole number from 1 to 5. */
function countIssue(value: string): Code {
  if (isBlank(value)) return "required";
  if (!WHOLE.test(value)) return "invalid";
  const count = BigInt(value);
  return count < 1n || count > BigInt(MAX_ASSETS) ? "out_of_range" : undefined;
}

const issue = (field: AssetGroupImpairmentField, code: Code): AssetGroupImpairmentIssue[] =>
  code ? [{ path: [field], code }] : [];

function assetIssues(asset: AssetGroupImpairmentAssetForm, at: number) {
  const codes = [
    ["carrying", amountIssue(asset.carrying, 1n, ASSET_MAX)],
    ["netFairValue", amountIssue(asset.netFairValue, 0n, ASSET_MAX, true)],
  ] as const;
  return codes.flatMap(([field, code]): AssetGroupImpairmentIssue[] =>
    code ? [{ path: ["assets", at, field], code }] : [],
  );
}

/** Every field's problem in Tab order: G, GNF, PV, k, then each asset's CA and NF. */
export function assetGroupImpairmentFieldIssues(
  form: AssetGroupImpairmentForm,
): AssetGroupImpairmentIssue[] {
  return [
    ...issue("goodwill", amountIssue(form.goodwill, 0n, ASSET_MAX)),
    ...issue("groupNetFairValue", amountIssue(form.groupNetFairValue, 0n, GROUP_MAX, true)),
    ...issue("valueInUse", amountIssue(form.valueInUse, 0n, GROUP_MAX)),
    ...issue("count", countIssue(form.count)),
    ...form.assets.flatMap(assetIssues),
  ];
}

/** The wire input as a form: k is the number of assets sent, null is an empty field. */
export const assetGroupImpairmentForm = (
  input: AssetGroupImpairmentInput,
): AssetGroupImpairmentForm => ({
  goodwill: input.goodwill,
  groupNetFairValue: input.groupNetFairValue ?? "",
  valueInUse: input.valueInUse,
  count: String(input.assets.length),
  assets: input.assets.map(({ carrying, netFairValue }) => ({
    carrying,
    netFairValue: netFairValue ?? "",
  })),
});

/** The wire input of a form: exactly the four keys, empty optional amounts as null. */
export const assetGroupImpairmentInput = (
  form: AssetGroupImpairmentForm,
): AssetGroupImpairmentInput => ({
  goodwill: form.goodwill,
  groupNetFairValue: optionalAmount(form.groupNetFairValue),
  valueInUse: form.valueInUse,
  assets: form.assets.map(({ carrying, netFairValue }) => ({
    carrying,
    netFairValue: optionalAmount(netFairValue),
  })),
});

const optionalCents = (value: string) => (isBlank(value) ? null : hundredths(value));

/** The input as whole cents; only for a form without field issues. */
export function assetGroupImpairmentUnits(
  form: AssetGroupImpairmentForm,
): AssetGroupImpairmentUnits {
  return {
    goodwill: hundredths(form.goodwill),
    groupNetFairValue: optionalCents(form.groupNetFairValue),
    valueInUse: hundredths(form.valueInUse),
    assets: form.assets.map(({ carrying, netFairValue }) => ({
      carrying: hundredths(carrying),
      netFairValue: optionalCents(netFairValue),
    })),
  };
}

/** Some field is empty, malformed or out of range; nothing is shown. */
export interface AssetGroupImpairmentFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly AssetGroupImpairmentIssue[];
}
export type AssetGroupImpairmentResult =
  | AssetGroupImpairmentFigures
  | AssetGroupImpairmentFieldProblems;

/** FA-28's summary, rows and claims, or the field problems. */
export function calculateAssetGroupImpairment(
  form: AssetGroupImpairmentForm,
): AssetGroupImpairmentResult {
  const issues = assetGroupImpairmentFieldIssues(form);
  if (issues.length) return { status: "fieldIssues", issues };
  return assetGroupImpairmentFigures(assetGroupImpairmentUnits(form));
}

export type {
  AssetGroupImpairmentFigures,
  AssetGroupImpairmentRow,
  AssetGroupImpairmentSummary,
  AssetGroupImpairmentUnits,
  AssetLimit,
} from "./asset-group-impairment-calc.ts";
export {
  type AssetGroupClaimFigures,
  type ClaimLanguage,
  assetGroupImpairmentClaimFigures,
  assetGroupImpairmentClaimText,
  assetGroupImpairmentPrinciple,
} from "./asset-group-impairment-claim-text.ts";
export {
  type AssetGroupImpairmentClaims,
  assetGroupImpairmentClaimValues,
} from "./asset-group-impairment-claims.ts";
export { hundredths } from "./job-costing-field-rule.ts";
