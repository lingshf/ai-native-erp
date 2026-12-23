import {
  type DefinedBenefitPlanContext,
  type DefinedBenefitPlanInput,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanFieldText,
  definedBenefitPlanTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<DefinedBenefitPlanContext, "input" | "result">;
type Result = Exclude<Context["result"], { status: unknown }>;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** An amount as the answer quotes it: grouped, to the cent and without its sign (D1326). */
const quoted = (value: string) => demoAmount(value.replace(/^-/u, ""));

/** The eight inputs as the facts quote them; the rate keeps its two places without grouping. */
function inputFigures(input: DefinedBenefitPlanInput) {
  const amount = (field: Exclude<keyof DefinedBenefitPlanInput, "discountRate">) =>
    quoted(definedBenefitPlanFieldText(input[field]));
  return {
    dbo0: amount("openingObligation"),
    dbo1: amount("closingObligation"),
    a0: amount("openingAssets"),
    a1: amount("closingAssets"),
    rate: definedBenefitPlanFieldText(input.discountRate),
    sc: amount("currentServiceCost"),
    c: amount("contributions"),
    b: amount("benefitsPaid"),
  };
}

/** The profit or loss and the closing net liability, as the result sentence quotes them. */
function resultFigures(result: Result) {
  return {
    pl: quoted(result.profitOrLoss),
    ni: quoted(result.netInterest),
    ic: quoted(result.interestCost),
    ii: quoted(result.interestIncome),
    nl1: quoted(result.closingNetLiability),
  };
}

type Inputs = ReturnType<typeof inputFigures>;
type Results = ReturnType<typeof resultFigures>;

/** Step 1 of the answer (D1326 演示回答): the eight inputs. */
const facts: Record<DemoLanguage, (x: Inputs) => string> = {
  zh: (x) =>
    `义务期初 ${x.dbo0}、期末 ${x.dbo1}；计划资产期初 ${x.a0}、期末 ${x.a1}；折现率 ${x.rate}%；当期服务成本 ${x.sc}；缴存额 ${x.c}；支付的福利 ${x.b}。`,
  en: (x) =>
    `Obligation ${x.dbo0} to ${x.dbo1}; plan assets ${x.a0} to ${x.a1}; discount rate ${x.rate}%; service cost ${x.sc}; contributions ${x.c}; benefits paid ${x.b}.`,
};

/** Step 2: what profit or loss bears, and the closing net liability. */
const outcome: Record<DemoLanguage, (x: Inputs, y: Results) => string> = {
  zh: (x, y) =>
    `计入当期损益 ${y.pl}：服务成本 ${x.sc} 加净利息 ${y.ni}（利息费用 ${y.ic} 减利息收入 ${y.ii}）；期末净负债 ${y.nl1}。`,
  en: (x, y) =>
    `Profit or loss bears ${y.pl}: service cost ${x.sc} plus net interest ${y.ni} (${y.ic} interest cost less ${y.ii} interest income); closing net liability ${y.nl1}.`,
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${definedBenefitPlanTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${definedBenefitPlanTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, profit or loss, then the remeasurement claim. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const inputs = inputFigures(input);
  const claim = definedBenefitPlanClaimText(
    language,
    result.claims,
    definedBenefitPlanClaimFigures(result, demoAmount),
  );
  return [facts[language](inputs), outcome[language](inputs, resultFigures(result)), claim].join(
    separator[language],
  );
}

/**
 * FAMA-84 (D1326): the demo interpretation of FA-41, quoting only the context's own figures and
 * never a minus sign. The claim is the sentence defined-benefit-plan-claim-text.ts gives for
 * `result.claims`, the same words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoDefinedBenefitPlan(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
