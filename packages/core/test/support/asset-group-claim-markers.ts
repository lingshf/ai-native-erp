// FAMA-55 (D1192 ③): the 三端措辞 table's tell-tale words per claim value, Chinese and English.

/** Each claim value's tell-tale words; null where the value says nothing of its own. */
export const markers = {
  zh: {
    basis: {
      fairValue: "取公允价值减处置费用后的净额，它高于",
      valueInUse: "取未来现金流量的现值，它高于",
      equal: "两者相等",
      valueInUseOnly: "无法可靠计量",
    },
    impairment: { none: "可收回金额不低于资产组账面价值", some: "分摊前差额" },
    goodwill: {
      absent: null,
      untouched: "商誉不减值",
      partial: "差额全部冲减商誉",
      full: "冲完后余下",
    },
    floor: { none: null, some: "按比例应摊额超过其可承担额" },
    unallocated: { none: null, some: "无法分摊，不确认" },
  },
  en: {
    basis: {
      fairValue: "is fair value less costs of disposal, above",
      valueInUse: "is value in use, above",
      equal: "are equal",
      valueInUseOnly: "cannot be measured reliably",
    },
    impairment: { none: "no impairment", some: "shortfall before allocation" },
    goodwill: {
      absent: null,
      untouched: "Goodwill is not impaired",
      partial: "all goes to goodwill",
      full: "what is left after that",
    },
    floor: { none: null, some: "exceeded what" },
    unallocated: { none: null, some: "still cannot be allocated" },
  },
} as const;
export type MarkedClaim = keyof (typeof markers)["zh"];
