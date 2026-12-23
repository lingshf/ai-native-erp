import {
  type SaleLeasebackContext,
  type SaleLeasebackInput,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackFieldText,
  saleLeasebackTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<SaleLeasebackContext, "input" | "result">;
type Result = Exclude<Context["result"], { status: unknown }>;
type Input = SaleLeasebackInput;

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

type NumberField = Exclude<keyof Input, "transfer">;
/** A typed field as the facts quote it: the term in years, the rate to two places. */
const typed = (input: Input, field: NumberField) => saleLeasebackFieldText(field, input[field]);
/** A typed amount, grouped. */
const amount = (input: Input, field: NumberField) => demoAmount(typed(input, field));

/** {S}: the user's choice, the same words as the page's radio options. */
const transfer: Record<DemoLanguage, Record<Input["transfer"], string>> = {
  zh: { sale: "属于销售", notSale: "不属于销售" },
  en: { sale: "is a sale", notSale: "is not a sale" },
};

/** Step 1 of the answer (D1336 演示回答): the seven inputs, the same in both branches. */
const facts: Record<DemoLanguage, (input: Input) => string> = {
  zh: (i) =>
    `转让${transfer.zh[i.transfer]}；资产账面价值 ${amount(i, "carryingAmount")}、公允价值 ${amount(i, "fairValue")}，转让价格 ${amount(i, "price")}；租回 ${typed(i, "term")} 年，每年年末支付租金 ${amount(i, "annualRent")}，折现率 ${typed(i, "discountRate")}%。`,
  en: (i) =>
    `The transfer ${transfer.en[i.transfer]}; carrying amount ${amount(i, "carryingAmount")}, fair value ${amount(i, "fairValue")}, price ${amount(i, "price")}; ${typed(i, "term")}-year leaseback, ${amount(i, "annualRent")} a year in arrears at ${typed(i, "discountRate")}%.`,
};

/** Step 2: for a sale the factor, the present value, the asset, the liability and the gain. */
const outcome: Record<DemoLanguage, (r: Result) => string> = {
  zh: (r) =>
    "annuityFactor" in r
      ? `年金现值系数 ${r.annuityFactor}，租赁付款额现值 ${demoAmount(r.presentValue)}；使用权资产 ${demoAmount(r.rightOfUseAsset)}，租赁负债 ${demoAmount(r.leaseLiability)}，确认的资产处置损益 ${demoAmount(r.recognisedGain)}。`
      : "本次不计算租赁付款额现值与使用权资产。",
  en: (r) =>
    "annuityFactor" in r
      ? `Annuity factor ${r.annuityFactor}, present value ${demoAmount(r.presentValue)}; right-of-use asset ${demoAmount(r.rightOfUseAsset)}, lease liability ${demoAmount(r.leaseLiability)}, gain recognised ${demoAmount(r.recognisedGain)}.`
      : "No lease present value or right-of-use asset is computed.",
};
const separator: Record<DemoLanguage, string> = { zh: "", en: " " };

// The teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${saleLeasebackTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${saleLeasebackTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the outcome, then the two claims. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  if ("status" in result) throw new TypeError("a refused result is never interpreted");
  const figures = saleLeasebackClaimFigures(
    {
      ...result,
      carryingAmount: typed(input, "carryingAmount"),
      price: typed(input, "price"),
    },
    demoAmount,
  );
  const claims = saleLeasebackClaimText(language, result.claims, figures);
  return [facts[language](input), outcome[language](result), ...claims].join(separator[language]);
}

/**
 * FAMA-88 (D1336): the demo interpretation of FA-43, quoting only the context's own figures. The
 * claim sentences are those sale-leaseback-claim-text.ts gives for `result.claims`, the same
 * words the page and the Copilot instruction use (S63 rule 31).
 */
export function demoSaleLeaseback(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
