import type { AssetGroupImpairmentInput } from "./asset-group-impairment.ts";
import type { AssetGroupImpairmentSummary } from "./asset-group-impairment-calc.ts";
import type { AssetGroupImpairmentClaims } from "./asset-group-impairment-claims.ts";
import { fixed } from "./exact-decimal.ts";
import { hundredths } from "./job-costing-field-rule.ts";

// FAMA-55 (D1192, S63 rule 31): the words for each claim value and the fixed principle note, in
// Chinese and English. The page, the demo answer and the Copilot instruction all take their
// sentences from here, chosen only by `result.claims`, so the three surfaces cannot say different
// things. The shortfall L is never called the impairment loss: what is recognised is L − N.

export type ClaimLanguage = "zh" | "en";
/** The shown amounts a claim may quote, already formatted for the language. */
export interface AssetGroupClaimFigures {
  readonly recoverable: string;
  readonly valueInUse: string;
  /** Only quoted when it is the lower basis, so never null there. */
  readonly groupNetFairValue: string;
  readonly groupCarrying: string;
  readonly loss: string;
  readonly goodwillLoss: string;
  /** G − L_G, the goodwill left after a partial write-down. */
  readonly goodwillLeft: string;
  /** R = L − L_G, what is left for the assets. */
  readonly remainder: string;
  readonly unallocated: string;
  /** L − N, the impairment actually recognised. */
  readonly recognised: string;
}
type Claims = AssetGroupImpairmentClaims;
type Say = (figures: AssetGroupClaimFigures) => string;
interface Language {
  readonly basis: Record<Claims["basis"], Say>;
  readonly impairment: Record<
    Claims["impairment"],
    (f: AssetGroupClaimFigures, all: boolean) => string
  >;
  readonly goodwill: Record<Claims["goodwill"], Say>;
  readonly floor: (count: number) => string;
  readonly unallocated: Say;
  readonly principle: string;
}

const zh: Language = {
  basis: {
    fairValue: (f) =>
      `可收回金额 ${f.recoverable} 取公允价值减处置费用后的净额，它高于未来现金流量的现值 ${f.valueInUse}。`,
    valueInUse: (f) =>
      `可收回金额 ${f.recoverable} 取未来现金流量的现值，它高于公允价值减处置费用后的净额 ${f.groupNetFairValue}。`,
    equal: (f) =>
      `公允价值减处置费用后的净额与未来现金流量的现值两者相等，可收回金额为 ${f.recoverable}。`,
    valueInUseOnly: (f) =>
      `公允价值减处置费用后的净额无法可靠计量，可收回金额按未来现金流量的现值 ${f.recoverable} 确定。`,
  },
  impairment: {
    none: (f) => `可收回金额不低于资产组账面价值 ${f.groupCarrying}，不减值。`,
    some: (f, all) =>
      `资产组账面价值 ${f.groupCarrying} 高于可收回金额 ${f.recoverable}，分摊前差额 ${f.loss}${all ? "，全部确认为减值损失" : ""}。`,
  },
  goodwill: {
    absent: () => "",
    untouched: () => "商誉不减值。",
    partial: (f) => `差额全部冲减商誉，商誉剩余 ${f.goodwillLeft}，其他资产不减值。`,
    full: (f) =>
      `先冲减商誉 ${f.goodwillLoss}，冲完后余下 ${f.remainder} 再按账面价值比例分摊到各项资产。`,
  },
  floor: (count) =>
    `有 ${count} 项资产按比例应摊额超过其可承担额（账面价值高出下限的部分；下限不低于账面价值时为 0），只承担可承担额，超出部分按其余资产账面价值比例再分摊。`,
  unallocated: (f) =>
    `各项资产都已没有进一步可分摊的空间，仍有 ${f.unallocated} 无法分摊，不确认；实际确认的减值为 ${f.recognised}，减值后资产组账面价值仍高于可收回金额。`,
  principle:
    "按中国《企业会计准则第8号——资产减值》，可收回金额为公允价值减处置费用后的净额与未来现金流量的现值两者中的较高者；资产组的减值先抵减商誉，再按其他各项资产账面价值的比重抵减，每项资产的抵减额不超过其账面价值高出下限的部分，账面价值已不高于下限的资产不抵减、保持原值；资产减值损失一经确认，在以后会计期间不得转回。",
};

const en: Language = {
  basis: {
    fairValue: (f) =>
      `Recoverable amount ${f.recoverable} is fair value less costs of disposal, above value in use ${f.valueInUse}.`,
    valueInUse: (f) =>
      `Recoverable amount ${f.recoverable} is value in use, above fair value less costs of disposal ${f.groupNetFairValue}.`,
    equal: (f) =>
      `Fair value less costs of disposal and value in use are equal; recoverable amount is ${f.recoverable}.`,
    valueInUseOnly: (f) =>
      `Fair value less costs of disposal cannot be measured reliably, so recoverable amount is value in use ${f.recoverable}.`,
  },
  impairment: {
    none: (f) =>
      `Recoverable amount is not below the group's carrying amount ${f.groupCarrying}: no impairment.`,
    some: (f, all) =>
      `The group's carrying amount ${f.groupCarrying} exceeds recoverable amount ${f.recoverable}: a shortfall before allocation of ${f.loss}${all ? ", all recognised as impairment loss" : ""}.`,
  },
  goodwill: {
    absent: () => "",
    untouched: () => "Goodwill is not impaired.",
    partial: (f) =>
      `The shortfall all goes to goodwill, leaving goodwill of ${f.goodwillLeft}; the other assets are not impaired.`,
    full: (f) =>
      `Goodwill is first written down by ${f.goodwillLoss}; what is left after that, ${f.remainder}, goes to the assets by carrying amount.`,
  },
  floor: (count) => {
    const [whose, it] = count === 1 ? ["asset's share", "it"] : ["assets' shares", "they"];
    return `${count} ${whose} exceeded what ${it} can bear (carrying amount above the floor, 0 if the floor is not below it), so ${it} bear${count === 1 ? "s" : ""} only that and the excess goes to the others by carrying amount.`;
  },
  unallocated: (f) =>
    `No asset has room left, so ${f.unallocated} still cannot be allocated and is not recognised; the impairment actually recognised is ${f.recognised}, and the group stays above recoverable amount.`,
  principle:
    "Under China's ASBE 8, recoverable amount is the higher of fair value less costs of disposal and value in use; a group's impairment first reduces goodwill, then the other assets by carrying amount, each by at most max(0, carrying amount − floor); a recognised impairment loss may not be reversed.",
};

const words = { zh, en } as const;

/** The fixed principle note (ASBE 8), the same on every surface; it never cites IAS 36. */
export const assetGroupImpairmentPrinciple = (language: ClaimLanguage) => words[language].principle;

type Shown = Pick<
  AssetGroupImpairmentSummary,
  "recoverable" | "groupCarrying" | "loss" | "goodwillLoss" | "unallocated"
>;
type Given = Pick<AssetGroupImpairmentInput, "goodwill" | "groupNetFairValue" | "valueInUse">;

/** The amounts the claims quote, each passed through `format` (the page groups digits). */
export function assetGroupImpairmentClaimFigures(
  result: Shown,
  input: Given,
  format: (value: string) => string = (value) => value,
): AssetGroupClaimFigures {
  const cents = (value: string) => hundredths(value);
  const show = (value: bigint) => format(fixed(value, 2));
  const loss = cents(result.loss);
  const goodwillLoss = cents(result.goodwillLoss);
  return {
    recoverable: format(result.recoverable),
    valueInUse: show(cents(input.valueInUse)),
    groupNetFairValue: show(cents(input.groupNetFairValue ?? "0")),
    groupCarrying: format(result.groupCarrying),
    loss: format(result.loss),
    goodwillLoss: format(result.goodwillLoss),
    goodwillLeft: show(cents(input.goodwill) - goodwillLoss),
    remainder: show(loss - goodwillLoss),
    unallocated: format(result.unallocated),
    recognised: show(loss - cents(result.unallocated)),
  };
}

/** Each claim's sentence in the answer's order; an empty string where nothing is said. */
export function assetGroupImpairmentClaimText(
  language: ClaimLanguage,
  claims: Claims,
  figures: AssetGroupClaimFigures,
) {
  const table = words[language];
  const allRecognised = claims.unallocated === "none";
  return {
    basis: table.basis[claims.basis](figures),
    impairment: table.impairment[claims.impairment](figures, allRecognised),
    goodwill: table.goodwill[claims.goodwill](figures),
    floor: claims.floor === "some" ? table.floor(claims.cappedCount) : "",
    unallocated: claims.unallocated === "some" ? table.unallocated(figures) : "",
  };
}
