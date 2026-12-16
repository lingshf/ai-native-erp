import {
  type SubsequentEventsContext,
  type SubsequentEventsContextResult,
  subsequentEventsClaimFigures,
  subsequentEventsClaimText,
  subsequentEventsTeaching,
} from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";
import { demoAmount } from "./demo-ai-variance.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;
type Context = Pick<SubsequentEventsContext, "input" | "result">;
type Input = SubsequentEventsContext["input"];

const opening = {
  zh: "演示解读：这是演示模式的模板，只把这组数字填进来，不是真实分析。",
  en: "Demo interpretation: a template with these numbers filled in, not a real analysis.",
};

/** A typed number (field rules passed: at most two places, never negative) grouped to the cent. */
function typed(text: string): string {
  const [whole = "0", part = ""] = text.trim().split(".");
  return demoAmount(`${BigInt(whole)}.${part.padEnd(2, "0")}`);
}

interface Words {
  readonly facts: (i: Input) => string;
  readonly changes: (r: SubsequentEventsContextResult) => string;
  readonly separator: string;
}

/** Steps 1 and 3 of the answer (D1261 回答顺序); each amount appears once. */
const words: Record<DemoLanguage, Words> = {
  zh: {
    facts: (i) =>
      `已确认的预计负债 ${typed(i.recognisedProvision)}，判决赔偿额 ${typed(i.settlement)}，所得税税率 ${typed(i.taxRate)}%，法定盈余公积提取比例 ${typed(i.reserveRate)}%。`,
    changes: (r) =>
      `所得税费用调减 ${demoAmount(r.taxExpenseReduction)}，净利润调减 ${demoAmount(r.netProfitReduction)}，盈余公积调减 ${demoAmount(r.surplusReserveReduction)}，未分配利润调减 ${demoAmount(r.retainedEarningsReduction)}；负数表示相反方向。`,
    separator: "",
  },
  en: {
    facts: (i) =>
      `Provision recognised ${typed(i.recognisedProvision)}, settlement ${typed(i.settlement)}, income tax rate ${typed(i.taxRate)}%, statutory surplus reserve rate ${typed(i.reserveRate)}%.`,
    changes: (r) =>
      `Income tax expense decreases by ${demoAmount(r.taxExpenseReduction)}, net profit by ${demoAmount(r.netProfitReduction)}, the surplus reserve by ${demoAmount(r.surplusReserveReduction)} and retained earnings by ${demoAmount(r.retainedEarningsReduction)}; a negative amount means the opposite direction.`,
    separator: " ",
  },
};

// Step 4: the teaching paragraph's three sentences, then that nothing is posted.
const principles = {
  zh: `会计原理：${subsequentEventsTeaching("zh").join("")}本页只计算，不记账。`,
  en: `Accounting principles: ${subsequentEventsTeaching("en").join(" ")} Nothing is posted.`,
};

/** The answer in order: the facts, the claims, then the changes an adjusting event makes. */
function sentences(language: DemoLanguage, { input, result }: Context): string {
  const say = words[language];
  const claims = subsequentEventsClaimText(
    language,
    result.claims,
    subsequentEventsClaimFigures(result, demoAmount),
  );
  const adjusting = result.claims.classification === "adjusting";
  return [say.facts(input), ...claims, ...(adjusting ? [say.changes(result)] : [])].join(
    say.separator,
  );
}

/**
 * FAMA-66 (D1261): the demo interpretation of FA-34, quoting only the context's own figures.
 * The claims are the sentences subsequent-events-claim-text.ts gives for `result.claims`, the
 * same words the page and the Copilot instruction use (S63 rule 31). A non-adjusting event's
 * figures are all zero and are not read out: it is only disclosed in the notes.
 */
export function demoSubsequentEvents(context: Context): Script {
  return {
    zh: { text: `${opening.zh}${sentences("zh", context)}`, principles: principles.zh },
    en: { text: `${opening.en} ${sentences("en", context)}`, principles: principles.en },
  };
}
