import type { AssetGroupImpairmentClaims } from "@erp/core/application";
import {
  type AssetGroupImpairmentSampleInputs,
  fa28AssetGroupImpairment,
  fa28Contrasts,
} from "@erp/core/textbook";

// FAMA-55 (D1192 ③, S63 rule 31): one pattern per claim value, matching its Chinese and English
// sentence by a whole branch phrase (#947), written here rather than taken from
// asset-group-impairment-claim-text.ts so the tests check the words independently. A value that
// says nothing (no goodwill, no floor reached, nothing unallocated) is null. The demo and HTTP
// tests check that each case says its own value's sentence and no other value's.

type Key = "basis" | "impairment" | "goodwill" | "floor" | "unallocated";
type Patterns = { [K in Key]: Record<AssetGroupImpairmentClaims[K], RegExp | null> };

export const claimPatterns: Patterns = {
  basis: {
    fairValue:
      /取公允价值减处置费用后的净额，它高于未来现金流量的现值|is fair value less costs of disposal, above value in use/u,
    valueInUse:
      /取未来现金流量的现值，它高于公允价值减处置费用后的净额|is value in use, above fair value less costs of disposal/u,
    equal: /两者相等，可收回金额为|value in use are equal; recoverable amount is/u,
    valueInUseOnly:
      /无法可靠计量，可收回金额按未来现金流量的现值|cannot be measured reliably, so recoverable amount is value in use/u,
  },
  impairment: {
    none: /可收回金额不低于资产组账面价值 \S+，不减值|is not below the group's carrying amount \S+: no impairment/u,
    some: /高于可收回金额 \S+，分摊前差额|exceeds recoverable amount \S+: a shortfall before allocation/u,
  },
  goodwill: {
    absent: null,
    untouched: /商誉不减值|Goodwill is not impaired/u,
    partial: /差额全部冲减商誉，商誉剩余|all goes to goodwill, leaving goodwill of/u,
    full: /先冲减商誉 \S+，冲完后余下|Goodwill is first written down by \S+; what is left after that/u,
  },
  floor: {
    none: null,
    some: /项资产按比例应摊额超过其可承担额|exceeded what (?:it|they) can bear/u,
  },
  unallocated: {
    none: null,
    some: /仍有 \S+ 无法分摊，不确认|still cannot be allocated and is not recognised/u,
  },
};

/** Only when nothing is left unallocated is the whole shortfall recognised. */
const allRecognised = /，全部确认为减值损失|, all recognised as impairment loss/u;

/** The task book's "不说" column beyond the other values' sentences. */
export function forbiddenFor(claims: AssetGroupImpairmentClaims): RegExp[] {
  const forbidden: RegExp[] = [];
  if (claims.basis === "valueInUseOnly")
    forbidden.push(/公允价值减处置费用后的净额 \d|fair value less costs of disposal \d/u);
  if (claims.goodwill === "absent")
    forbidden.push(/冲减商誉|商誉剩余|商誉 \d|Goodwill is|goodwill of \d/u);
  if (claims.goodwill === "partial") forbidden.push(/按比例分摊到各项资产|goes to the assets/u);
  return forbidden;
}

/** The capped count's own words: "有 c 项资产" / "c asset's share" or "c assets' shares". */
const cappedCount = (count: number) => new RegExp(`有 ${count} 项资产|\\b${count} assets?'`, "u");

/** Each claim of `claims`: the sentences to say, and every other value's sentence not to say. */
export function claimExpectations(claims: AssetGroupImpairmentClaims) {
  const keys = Object.keys(claimPatterns) as Key[];
  const table = (key: Key): Record<string, RegExp | null> => claimPatterns[key];
  const said = keys.map((key) => table(key)[claims[key]]).filter((pattern) => pattern != null);
  const unsaid = keys.flatMap((key) =>
    Object.entries(table(key))
      .filter(([value, pattern]) => value !== claims[key] && pattern !== null)
      .map(([, pattern]) => pattern as RegExp),
  );
  if (claims.floor === "some") said.push(cappedCount(claims.cappedCount));
  const whole = claims.impairment === "some" && claims.unallocated === "none";
  (whole ? said : unsaid).push(allRecognised);
  return { said, unsaid: [...unsaid, ...forbiddenFor(claims)] };
}

type ClaimCase = [
  name: string,
  inputs: AssetGroupImpairmentSampleInputs,
  claims: AssetGroupImpairmentClaims,
];

/** The sample and every contrast, each with the claims the task book gives it by hand. */
export const claimCases: ClaimCase[] = [
  ["case 1 (sample)", fa28AssetGroupImpairment.inputs, fa28AssetGroupImpairment.expected.claims],
  ...Object.entries(fa28Contrasts).map(
    ([name, { inputs, expected }]): ClaimCase => [name, inputs, expected.claims],
  ),
];
