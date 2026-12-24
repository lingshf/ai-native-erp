import type { UnequalLifeProjectsFigures } from "./unequal-life-projects-calc.ts";
import type {
  UnequalLifeProjectsChoice,
  UnequalLifeProjectsClaims,
  UnequalLifeProjectsNaive,
} from "./unequal-life-projects-claims.ts";
import {
  type UnequalLifeProjectsField,
  type UnequalLifeProjectsInput,
  unequalLifeProjectsFields,
  unequalLifeProjectsFieldText,
} from "./unequal-life-projects-fields.ts";
import { groupedDecimal } from "./grouped-decimal.ts";

// FAMA-97 (D1362, S63 rule 31, D1253 ②): the facts, method, claim and closing sentences and the
// teaching paragraph, in Chinese and English, word for word as the PO's recompute script
// (recompute-fama97.py: FACTS, METHOD, CHOICE_TEXT, NAIVE_TEXT, CLOSE, TEACH) counts them. The
// page, the demo answer and the Copilot instruction take their sentences from here, chosen only
// by `result.claims`. Every quoted figure is grouped by `format`, as the page and answers show it.

export type ClaimLanguage = "zh" | "en";
/** The shown results the sentences quote. */
export type UnequalLifeProjectsClaimSource = Pick<
  UnequalLifeProjectsFigures,
  "commonLife" | "projectA" | "projectB"
>;
const quotedKeys = [
  "factorA",
  "factorB",
  "npvA",
  "npvB",
  "annuityA",
  "annuityB",
  "commonLife",
  "timesA",
  "timesB",
  "chainA",
  "chainB",
] as const;
/** The seven inputs and the quoted results, formatted for the language. */
export type UnequalLifeProjectsClaimFigures = Readonly<
  Record<UnequalLifeProjectsField | (typeof quotedKeys)[number], string>
>;
type Say = (figures: UnequalLifeProjectsClaimFigures) => string;
interface Language {
  readonly facts: Say;
  readonly method: Say;
  readonly choice: Record<UnequalLifeProjectsChoice, Say>;
  readonly naive: Record<UnequalLifeProjectsNaive, string>;
  readonly close: Say;
  readonly teaching: readonly string[];
}

const zh: Language = {
  facts: (f) =>
    `资本成本 ${f.discountRate}%；项目 A 原始投资 ${f.investmentA}，每年现金净流量 ${f.annualCashFlowA}，寿命 ${f.lifeA} 年；项目 B 原始投资 ${f.investmentB}，每年现金净流量 ${f.annualCashFlowB}，寿命 ${f.lifeB} 年。`,
  method: (f) =>
    `年金现值系数分别为 ${f.factorA} 与 ${f.factorB}，净现值分别为 ${f.npvA} 与 ${f.npvB}，等额年金分别为 ${f.annuityA} 与 ${f.annuityB}。`,
  choice: {
    projectA: (f) => `项目 A 的等额年金 ${f.annuityA} 高于项目 B 的 ${f.annuityB}：选择项目 A。`,
    projectB: (f) => `项目 B 的等额年金 ${f.annuityB} 高于项目 A 的 ${f.annuityA}：选择项目 B。`,
    tie: (f) => `两个项目的等额年金相等，都是 ${f.annuityA}：按等额年金无法区分。`,
    neither: () => "两个项目的净现值都小于零：两个都不可取。",
  },
  naive: {
    agrees: "直接比较净现值得出的排序与等额年金相同。",
    misleads: "直接比较净现值会得出不同的排序：寿命期不同，净现值不能直接比较。",
  },
  close: (f) =>
    `按共同年限 ${f.commonLife} 年重复投资（A ${f.timesA} 次，B ${f.timesB} 次），净现值分别为 ${f.chainA} 与 ${f.chainB}，排序与等额年金相同。`,
  teaching: [
    "互斥项目寿命期相同时，直接比较净现值。",
    "寿命期不同时，可以用共同年限法：把项目重复投资到相同的年限，再比较净现值；也可以用等额年金法：净现值除以年金现值系数，比较每年相当的金额。",
    "两种方法的排序相同，都假设项目可以按原样重复投资。",
  ],
};

/** "1 year", else "n years" (cases d and e). */
const years = (life: string) => (life === "1" ? "year" : "years");

const en: Language = {
  facts: (f) =>
    `Cost of capital ${f.discountRate}%; project A: investment ${f.investmentA}, ${f.annualCashFlowA} a year for ${f.lifeA} ${years(f.lifeA)}; project B: investment ${f.investmentB}, ${f.annualCashFlowB} a year for ${f.lifeB} ${years(f.lifeB)}.`,
  method: (f) =>
    `Annuity factors ${f.factorA} and ${f.factorB}; net present values ${f.npvA} and ${f.npvB}; equivalent annuities ${f.annuityA} and ${f.annuityB}.`,
  choice: {
    projectA: (f) =>
      `Project A's equivalent annuity ${f.annuityA} is higher than B's ${f.annuityB}: choose project A.`,
    projectB: (f) =>
      `Project B's equivalent annuity ${f.annuityB} is higher than A's ${f.annuityA}: choose project B.`,
    tie: (f) => `Both equivalent annuities are ${f.annuityA}: the method cannot tell them apart.`,
    neither: () => "Both net present values are below zero: neither project is acceptable.",
  },
  naive: {
    agrees: "Comparing net present values directly gives the same ranking.",
    misleads:
      "Comparing net present values directly gives a different ranking: with unequal lives they are not comparable.",
  },
  close: (f) =>
    `Repeated over a common ${f.commonLife} years (A × ${f.timesA}, B × ${f.timesB}), the net present values are ${f.chainA} and ${f.chainB}, ranked as the annuities are.`,
  teaching: [
    "When mutually exclusive projects have equal lives, compare net present values directly.",
    "With unequal lives, either repeat each project over a common period and compare net present values, or divide each net present value by its annuity factor and compare the equivalent annuities.",
    "Both rank the projects the same way and assume each can be repeated unchanged.",
  ],
};

const words = { zh, en } as const;

/** The teaching paragraph's three sentences, the same on every surface. */
export const unequalLifeProjectsTeaching = (language: ClaimLanguage) => words[language].teaching;

const quoted = ({
  commonLife,
  projectA: a,
  projectB: b,
}: UnequalLifeProjectsClaimSource): Record<(typeof quotedKeys)[number], string> => ({
  factorA: a.annuityFactor,
  factorB: b.annuityFactor,
  npvA: a.netPresentValue,
  npvB: b.netPresentValue,
  annuityA: a.equivalentAnnuity,
  annuityB: b.equivalentAnnuity,
  commonLife,
  timesA: a.timesInvested,
  timesB: b.timesInvested,
  chainA: a.commonPeriodValue,
  chainB: b.commonPeriodValue,
});

/** The figures the sentences quote: the inputs as canonical text and the shown results, grouped. */
export function unequalLifeProjectsClaimFigures(
  result: UnequalLifeProjectsClaimSource,
  input: UnequalLifeProjectsInput,
  format: (value: string) => string = groupedDecimal,
): UnequalLifeProjectsClaimFigures {
  const inputs = unequalLifeProjectsFields.map((field): [string, string] => [
    field,
    unequalLifeProjectsFieldText(field, input[field]),
  ]);
  const entries = [...inputs, ...Object.entries(quoted(result))].map(([key, value]) => [
    key,
    format(value),
  ]);
  return Object.fromEntries(entries) as UnequalLifeProjectsClaimFigures;
}

/** The facts sentence: the seven inputs as the answers open with them. */
export const unequalLifeProjectsFactsText = (
  language: ClaimLanguage,
  figures: UnequalLifeProjectsClaimFigures,
) => words[language].facts(figures);

/** The method sentence: each project's annuity factor, net present value and annuity. */
export const unequalLifeProjectsMethodText = (
  language: ClaimLanguage,
  figures: UnequalLifeProjectsClaimFigures,
) => words[language].method(figures);

/** The closing sentence: the common period, the times invested and the repeated values. */
export const unequalLifeProjectsCloseText = (
  language: ClaimLanguage,
  figures: UnequalLifeProjectsClaimFigures,
) => words[language].close(figures);

/** The choice and naive claims, as the page lists them. */
export function unequalLifeProjectsClaimText(
  language: ClaimLanguage,
  claims: UnequalLifeProjectsClaims,
  figures: UnequalLifeProjectsClaimFigures,
): readonly string[] {
  const table = words[language];
  return [table.choice[claims.choice](figures), table.naive[claims.naive]];
}
