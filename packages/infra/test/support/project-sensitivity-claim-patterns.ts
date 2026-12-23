import type { ProjectSensitivityClaims, ProjectSensitivityVariable } from "@erp/core/application";

// FAMA-87 (D1332, S63 rule 31): one pattern per claim value, matching its Chinese and English
// wording by a whole branch phrase (#947: never words the teaching paragraph also holds), written
// here rather than taken from project-sensitivity-claim-text.ts so the tests check the words
// independently. Amounts may be grouped; coefficients and changes may be negative.
const figure = String.raw`-?[\d,.]+`;
const pattern = (source: string) => new RegExp(source.replaceAll("{n}", figure), "u");

export const runnerUpPatterns = {
  volume: pattern(
    "其次是销量（敏感系数 {n}）：单位边际贡献 {n} 高于单位变动成本 {n}。|Next is volume \\({n}\\): the unit contribution margin {n} exceeds the unit variable cost {n}\\.",
  ),
  unitVariableCost: pattern(
    "其次是单位变动成本（敏感系数 {n}）：单位变动成本 {n} 高于单位边际贡献 {n}。|Next is unit variable cost \\({n}\\): {n} exceeds the unit contribution margin {n}\\.",
  ),
  tie: pattern(
    "销量与单位变动成本并列其次（敏感系数 {n} 与 {n}）：单位边际贡献 {n} 等于单位变动成本。|Volume and unit variable cost tie next \\({n}, {n}\\): the unit contribution margin {n} equals the unit variable cost\\.",
  ),
} as const;

const zhNames = {
  price: "单价",
  volume: "销量",
  unitVariableCost: "单位变动成本",
  fixedCost: "年固定付现成本",
  investment: "初始投资",
} as const;
const enNames = {
  price: "price",
  volume: "volume",
  unitVariableCost: "unit variable cost",
  fixedCost: "fixed cash cost",
  investment: "investment",
} as const;

/** "a, b or c" as the English sentence lists the variables. */
const enList = (words: readonly string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(", ")} or ${words.at(-1)}` : (words[0] ?? "");

/** The fragile sentence naming exactly `variables`, in their fixed order. */
export function fragilePattern(variables: readonly ProjectSensitivityVariable[]) {
  const zh = variables.map((variable) => zhNames[variable]).join("、");
  const en = enList(variables.map((variable) => enNames[variable]));
  return pattern(
    `按本页口径，${zh}单独不利变动 10% 就会使净现值不为正。|On this page's basis, a 10% adverse change in ${en} alone leaves NPV not positive\\.`,
  );
}

/** Any fragile sentence, whichever variables it names. */
const anyFragile = pattern(
  "按本页口径，\\S+单独不利变动 10% 就会使净现值不为正。|On this page's basis, a 10% adverse change in .+? alone leaves NPV not positive\\.",
);
export const robustPattern = pattern(
  "按本页口径，各变量单独不利变动 10%，净现值仍为正。|On this page's basis, NPV stays positive after any single 10% adverse change\\.",
);

/** The method sentence every answer states before the claims, in either language. */
export const methodPattern = pattern(
  "年折旧 {n}，年税后营业现金流量 {n}，年金现值系数 {n}，净现值 {n}；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 \\+10%）。|Depreciation {n}, after-tax operating cash flow {n} a year, annuity factor {n}, NPV {n}; coefficient = % change in NPV ÷ % change in the variable \\(each \\+10% alone\\)\\.",
);

/** The price sentence, the same for every result: price always ranks first. */
export const topPattern = pattern(
  "单价的敏感系数 {n} 绝对值最大，临界值 {n}，变动率 {n}%。|Price is the most sensitive \\(coefficient {n}; break-even {n}, change {n}%\\)\\.",
);

/** The two sentences to say for `claims`, and every other one not to. */
export function claimExpectations({ runnerUp, adverseTen }: ProjectSensitivityClaims) {
  const fragile = adverseTen.kind === "fragile";
  const said = [
    runnerUpPatterns[runnerUp],
    fragile ? fragilePattern(adverseTen.variables) : robustPattern,
  ];
  const others = Object.values(runnerUpPatterns).filter((other) => other !== said[0]);
  return { said, unsaid: [...others, fragile ? robustPattern : anyFragile] };
}
