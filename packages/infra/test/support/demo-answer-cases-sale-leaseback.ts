import {
  type AiInterpretContext,
  calculateSaleLeaseback,
  type SaleLeasebackInput,
  saleLeasebackContextResult,
} from "@erp/core/application";
import type { AnswerCase } from "./demo-answer-cases-calculators.ts";
import { fa43Cases, fa43Sample } from "./sale-leaseback-cases.ts";

// FAMA-88 (D1336, D990): the `saleLeaseback` scope's cases for the demo answer length guard and
// the search's starts: the sample and the contrasts a–k, r1′, r2′, r3″, r3s and w, which together
// cover all ten combinations of the two claims. n1–n8 are field errors and r1, r1s, r2, r3, r3′
// and r13 whole-set rules: none reaches a model.

/** Claims never allowed in any answer (D1336 三端措辞 · 不说, the recompute's NEVER list). */
export const NEVER =
  /减值|折旧|利息|摊销|实际利率|所得税|应当|建议|保证|impairment|depreciat|interest|amortis|amortiz|effective rate|income tax|should|recommend|guarantee/iu;

/** The demo answer's opening sentence, as FA-42's. */
export const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};
/** The task book's teaching table (中英教学段) as the answer closes with it. */
export const principles = {
  zh: "\n\n会计原理：售后租回中，转让是否属于销售按收入准则中控制权是否转移判断；不属于销售的，卖方继续确认该资产，收到的款项确认为金融负债。属于销售的，卖方按原账面价值中与租回获得的使用权有关的部分计量使用权资产，只确认转让给出租人的权利有关的利得。转让价格高于公允价值的部分作为额外融资，低于公允价值的部分作为预付租金，均先按市场条款调整后再计量。本页只计算，不记账。",
  en: "\n\nAccounting principles: The sale test is the revenue standard's control test; if it fails, the seller keeps the asset and books the cash as a financial liability. If it is a sale, the right-of-use asset is the retained share of the carrying amount; only the gain on rights passed to the lessor is recognised. A price off fair value is adjusted first: any excess is extra financing, any shortfall prepaid rent. Nothing is posted.",
};

/** The context's result, recomputed as the scope does: the whitelist only. */
export function saleLeasebackResult(input: SaleLeasebackInput) {
  const result = calculateSaleLeaseback(input);
  if (result.status !== "calculated") throw new Error("FA-43 inputs are calculated");
  return saleLeasebackContextResult(result);
}

/** The context the scope builds for `input`; the tests set the language and teaching. */
export const saleLeasebackContext = (input: SaleLeasebackInput, language: "zh" | "en" = "zh") =>
  ({
    scope: "saleLeaseback",
    teaching: true,
    language,
    input,
    result: saleLeasebackResult(input),
  }) satisfies AiInterpretContext;

export const saleLeasebackAnswerCases: readonly AnswerCase[] = [
  { name: "FA-43", context: saleLeasebackContext(fa43Sample) },
  ...Object.entries(fa43Cases).map(([name, { input }]) => ({
    name: `FA-43 ${name}`,
    context: saleLeasebackContext(input),
  })),
];
