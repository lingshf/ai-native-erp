import {
  type AiInterpretContext,
  type AssetGroupImpairmentClaims,
  type AssetGroupImpairmentInput,
  assetGroupImpairmentContextResult,
  assetGroupImpairmentForm,
  calculateAssetGroupImpairment,
} from "@erp/core/application";
import { fa28AssetGroupImpairment, fa28Contrasts } from "@erp/core/textbook";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";

// FAMA-55 (D1192, D990): the `assetGroupImpairment` scope's cases for the demo answer length
// guard and the search's starts: the sample and every valid contrast (2–14, 16, 17), then each of
// the nine reachable structures' witnesses rewritten under the four bases. Case 15 is field errors
// and never reaches a model.

/**
 * Claims never allowed in an answer (D1192 ③): a reversal (ASBE 8's "不得转回" is the only
 * mention), IAS 36, adding or taking the lower of the two values, goodwill shared pro rata or
 * provided for apart, the shortfall called the impairment loss, assets "down to the floor", the
 * remainder put into goodwill or non-operating expenses, the annual test needing the group without
 * goodwill first, depreciation, income tax or a ratio.
 */
export const NEVER =
  /可以转回|以后期间转回|减值为零后转回|IAS|两者相加|取较低者|商誉需要单独计提|商誉与其他资产按比例一起分摊|低于下限的部分也确认|减到了?下限|计入商誉|计入营业外支出|先测不含商誉|折旧|所得税|比率|减值损失\s*\d|已确认减值\s*\d|can be reversed|may be reversed|lower of|added together|pro rata with goodwill|tested first|down to (?:its|their) floor|depreciat|income tax|\bratios?\b|impairment loss (?:of )?\d/iu;

/** The page's calculation of a wire input, as the scope calls it. */
export const calculateAssetGroupImpairmentInput = (input: AssetGroupImpairmentInput) =>
  calculateAssetGroupImpairment(assetGroupImpairmentForm(input));

/** The context's result, recomputed as the scope does: the whitelist only. */
export function assetGroupImpairmentResult(input: AssetGroupImpairmentInput) {
  const result = calculateAssetGroupImpairmentInput(input);
  if (result.status !== "calculated") throw new Error("FA-28 inputs are well-formed");
  return assetGroupImpairmentContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const assetGroupImpairmentContext = (
  input: AssetGroupImpairmentInput,
  language: "zh" | "en" = "zh",
) =>
  ({
    scope: "assetGroupImpairment",
    teaching: true,
    language,
    input,
    result: assetGroupImpairmentResult(input),
  }) satisfies AiInterpretContext;

/** The five enum claims the answer's sentences depend on; the capped count is only a figure. */
export type StructureClaims = Omit<AssetGroupImpairmentClaims, "cappedCount" | "basis">;
export const bases = ["fairValue", "valueInUse", "equal", "valueInUseOnly"] as const;

/** D1192's nine reachable structures: impairment × goodwill × floor × unallocated. */
export const reachableStructures: readonly StructureClaims[] = [
  { impairment: "none", goodwill: "untouched", floor: "none", unallocated: "none" },
  { impairment: "none", goodwill: "absent", floor: "none", unallocated: "none" },
  { impairment: "some", goodwill: "partial", floor: "none", unallocated: "none" },
  ...(["absent", "full"] as const).flatMap((goodwill) =>
    (
      [
        ["none", "none"],
        ["some", "none"],
        ["some", "some"],
      ] as const
    ).map(
      ([floor, unallocated]) => ({ impairment: "some", goodwill, floor, unallocated }) as const,
    ),
  ),
];

/** A claim combination as the search's coverage test spells it. */
export const combination = (claims: StructureClaims & Pick<AssetGroupImpairmentClaims, "basis">) =>
  [claims.basis, claims.impairment, claims.goodwill, claims.floor, claims.unallocated].join("+");

const cents = (value: string) => {
  const [whole = "0", part = ""] = value.split(".");
  return BigInt(whole) * 100n + BigInt(part.padEnd(2, "0"));
};
const decimal = (value: bigint) => `${value / 100n}.${String(value % 100n).padStart(2, "0")}`;

/** (GNF, PV) for a recoverable amount under each basis (D1192 ④); RA is never 0 here. */
function basisPair(basis: (typeof bases)[number], recoverable: string) {
  const below = decimal(cents(recoverable) - 1n);
  const pairs = {
    fairValue: [recoverable, below],
    valueInUse: [below, recoverable],
    equal: [recoverable, recoverable],
    valueInUseOnly: [null, recoverable],
  } as const;
  const [groupNetFairValue, valueInUse] = pairs[basis];
  return { groupNetFairValue, valueInUse };
}

const { allCapped, exactGoodwill, noFloor, noGoodwill, noGoodwillAllCapped } = fa28Contrasts;
const { noImpairment, partialGoodwill, roundingCent, atRecoverable } = fa28Contrasts;
/** One witness per structure (cases 2, 3, 4 and 5, 6, 7, 8, 12, 14 and the sample); case 5 stands in for 13, whose RA is 0. */
const witnesses = {
  "case 1 (sample)": fa28AssetGroupImpairment,
  "case 2": noImpairment,
  "case 3": partialGoodwill,
  "case 4": exactGoodwill,
  "case 5": noFloor,
  "case 6": allCapped,
  "case 7": noGoodwill,
  "case 8": noGoodwillAllCapped,
  "case 12": roundingCent,
  "case 14": atRecoverable,
};

/** Each witness under each basis, its recoverable amount kept so its structure stays. */
export const basisRewrites = Object.entries(witnesses).flatMap(([name, { inputs, expected }]) =>
  bases.map((basis) => ({
    name: `FA-28 ${name} as ${basis}`,
    input: { ...inputs, ...basisPair(basis, expected.recoverable) } as AssetGroupImpairmentInput,
  })),
);

export const assetGroupImpairmentAnswerCases: readonly AnswerCase[] = [
  { name: "FA-28", context: assetGroupImpairmentContext(fa28AssetGroupImpairment.inputs) },
  ...Object.entries(fa28Contrasts).map(([name, { inputs }]) => ({
    name: `FA-28 ${name}`,
    context: assetGroupImpairmentContext(inputs),
  })),
  ...basisRewrites.map(({ name, input }) => ({
    name,
    context: assetGroupImpairmentContext(input),
  })),
];
