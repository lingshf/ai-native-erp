import type { ProjectSensitivityFigures } from "./project-sensitivity-calc.ts";
import type {
  ProjectSensitivityAdverseKind,
  ProjectSensitivityClaims,
  ProjectSensitivityRunnerUp,
  ProjectSensitivityVariable,
} from "./project-sensitivity-claims.ts";
import {
  type ProjectSensitivityField,
  type ProjectSensitivityInput,
  projectSensitivityAmountFields,
  projectSensitivityFields,
  projectSensitivityFieldText,
} from "./project-sensitivity-fields.ts";

// FAMA-87 (D1332 ⑤, S63 rule 31, D1253 ②): the method sentence, the fixed price sentence, the
// words for each claim value and the teaching paragraph, in Chinese and English, word for word as
// the PO's recompute script (recompute-fama87.py) counts them. The page, the demo answer and the
// Copilot instruction take their sentences from here, chosen only by `result.claims`. Amounts and
// the volume are grouped by `format`; the annuity factor, changes and coefficients are not.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote. */
export type ProjectSensitivityClaimSource = Pick<
  ProjectSensitivityFigures,
  | "contributionMargin"
  | "depreciation"
  | "operatingCashFlow"
  | "annuityFactor"
  | "netPresentValue"
  | "variables"
>;
/** The results the sentences quote, by name. */
const quotedKeys = [
  "contributionMargin",
  "depreciation",
  "operatingCashFlow",
  "annuityFactor",
  "netPresentValue",
  "priceBreakEven",
  "priceChange",
  "priceCoefficient",
  "volumeCoefficient",
  "unitVariableCostCoefficient",
] as const;
/** The eight inputs and the quoted results, formatted for the language, no "%". */
export type ProjectSensitivityClaimFigures = Readonly<
  Record<ProjectSensitivityField | (typeof quotedKeys)[number], string>
>;
type Say = (figures: ProjectSensitivityClaimFigures) => string;
interface Language {
  readonly method: Say;
  readonly top: Say;
  readonly runnerUp: Record<ProjectSensitivityRunnerUp, Say>;
  readonly adverseTen: Record<ProjectSensitivityAdverseKind, (list: string) => string>;
  /** The variables as named inside a sentence. */
  readonly names: Record<ProjectSensitivityVariable, string>;
  readonly list: (names: readonly string[]) => string;
  readonly teaching: readonly string[];
}

const zh: Language = {
  method: (f) =>
    `年折旧 ${f.depreciation}，年税后营业现金流量 ${f.operatingCashFlow}，年金现值系数 ${f.annuityFactor}，净现值 ${f.netPresentValue}；敏感系数 = 净现值变动百分比 ÷ 变量变动百分比（各变量单独 +10%）。`,
  top: (f) =>
    `单价的敏感系数 ${f.priceCoefficient} 绝对值最大，临界值 ${f.priceBreakEven}，变动率 ${f.priceChange}%。`,
  runnerUp: {
    volume: (f) =>
      `其次是销量（敏感系数 ${f.volumeCoefficient}）：单位边际贡献 ${f.contributionMargin} 高于单位变动成本 ${f.unitVariableCost}。`,
    unitVariableCost: (f) =>
      `其次是单位变动成本（敏感系数 ${f.unitVariableCostCoefficient}）：单位变动成本 ${f.unitVariableCost} 高于单位边际贡献 ${f.contributionMargin}。`,
    tie: (f) =>
      `销量与单位变动成本并列其次（敏感系数 ${f.volumeCoefficient} 与 ${f.unitVariableCostCoefficient}）：单位边际贡献 ${f.contributionMargin} 等于单位变动成本。`,
  },
  adverseTen: {
    fragile: (list) => `按本页口径，${list}单独不利变动 10% 就会使净现值不为正。`,
    robust: () => "按本页口径，各变量单独不利变动 10%，净现值仍为正。",
  },
  names: {
    price: "单价",
    volume: "销量",
    unitVariableCost: "单位变动成本",
    fixedCost: "年固定付现成本",
    investment: "初始投资",
  },
  list: (names) => names.join("、"),
  teaching: [
    "临界值是使净现值为 0 的变量取值，变动率 = −1 ÷ 敏感系数。",
    "敏感系数绝对值越大，净现值对该变量越敏感。",
    "净现值为正时，单价总是最敏感。",
  ],
};

const en: Language = {
  method: (f) =>
    `Depreciation ${f.depreciation}, after-tax operating cash flow ${f.operatingCashFlow} a year, annuity factor ${f.annuityFactor}, NPV ${f.netPresentValue}; coefficient = % change in NPV ÷ % change in the variable (each +10% alone).`,
  top: (f) =>
    `Price is the most sensitive (coefficient ${f.priceCoefficient}; break-even ${f.priceBreakEven}, change ${f.priceChange}%).`,
  runnerUp: {
    volume: (f) =>
      `Next is volume (${f.volumeCoefficient}): the unit contribution margin ${f.contributionMargin} exceeds the unit variable cost ${f.unitVariableCost}.`,
    unitVariableCost: (f) =>
      `Next is unit variable cost (${f.unitVariableCostCoefficient}): ${f.unitVariableCost} exceeds the unit contribution margin ${f.contributionMargin}.`,
    tie: (f) =>
      `Volume and unit variable cost tie next (${f.volumeCoefficient}, ${f.unitVariableCostCoefficient}): the unit contribution margin ${f.contributionMargin} equals the unit variable cost.`,
  },
  adverseTen: {
    fragile: (list) =>
      `On this page's basis, a 10% adverse change in ${list} alone leaves NPV not positive.`,
    robust: () => "On this page's basis, NPV stays positive after any single 10% adverse change.",
  },
  names: {
    price: "price",
    volume: "volume",
    unitVariableCost: "unit variable cost",
    fixedCost: "fixed cash cost",
    investment: "investment",
  },
  list: (names) =>
    names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names.at(-1)}` : names.join(""),
  teaching: [
    "A break-even value makes NPV 0; its change = −1 ÷ the coefficient.",
    "The larger the coefficient's size, the more sensitive NPV is.",
    "With a positive NPV, price always ranks first.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const projectSensitivityTeaching = (language: ClaimLanguage) => words[language].teaching;

/** The inputs and results `format` groups: amounts, the volume and the price's break-even. */
const GROUPED: ReadonlySet<string> = new Set([
  ...projectSensitivityAmountFields,
  "volume",
  "contributionMargin",
  "depreciation",
  "operatingCashFlow",
  "netPresentValue",
  "priceBreakEven",
]);

/**
 * The figures the sentences quote: the inputs normalised (two places, or whole) and the shown
 * results, the amounts and the volume passed through `format` (the page groups digits).
 */
export function projectSensitivityClaimFigures(
  result: ProjectSensitivityClaimSource,
  input: ProjectSensitivityInput,
  format: (value: string) => string = (value) => value,
): ProjectSensitivityClaimFigures {
  const inputs = projectSensitivityFields.map((field): [string, string] => [
    field,
    projectSensitivityFieldText(field, input[field]),
  ]);
  const { price, volume, unitVariableCost } = result.variables;
  const results: [string, string][] = Object.entries({
    contributionMargin: result.contributionMargin,
    depreciation: result.depreciation,
    operatingCashFlow: result.operatingCashFlow,
    annuityFactor: result.annuityFactor,
    netPresentValue: result.netPresentValue,
    priceBreakEven: price.breakEven,
    priceChange: price.change,
    priceCoefficient: price.coefficient,
    volumeCoefficient: volume.coefficient,
    unitVariableCostCoefficient: unitVariableCost.coefficient,
  } satisfies Record<(typeof quotedKeys)[number], string>);
  const entries = [...inputs, ...results].map(([key, value]) => [
    key,
    GROUPED.has(key) ? format(value) : value,
  ]);
  return Object.fromEntries(entries) as ProjectSensitivityClaimFigures;
}

/** The variables named in a sentence and listed as the language lists them. */
export const projectSensitivityVariableList = (
  language: ClaimLanguage,
  variables: readonly ProjectSensitivityVariable[],
) => words[language].list(variables.map((variable) => words[language].names[variable]));

/** The method sentence, then the fixed price sentence, then the runnerUp and adverseTen claims. */
export function projectSensitivityClaimText(
  language: ClaimLanguage,
  claims: ProjectSensitivityClaims,
  figures: ProjectSensitivityClaimFigures,
): readonly string[] {
  const table = words[language];
  const { kind, variables } = claims.adverseTen;
  return [
    table.method(figures),
    table.top(figures),
    table.runnerUp[claims.runnerUp](figures),
    table.adverseTen[kind](projectSensitivityVariableList(language, variables)),
  ];
}
