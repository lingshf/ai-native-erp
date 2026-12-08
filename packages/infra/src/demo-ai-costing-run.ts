import type { CostingRunContext } from "@erp/core/application";
import { demoCostingPosting } from "./demo-ai-costing-posting.ts";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Script = Record<DemoLanguage, { text: string; principles: string }>;

// AI-22 (D1067): a recorded run reads as its preview would, with what being recorded or reversed
// means said right after the demo disclaimer, so a reversed run says so in its first sentences,
// teaching on or off. The widest job and process previews leave 40 en characters (D990), so a
// reversed run's principles drop their own reversal clause, which the note now says.

const notes = {
  recorded: {
    zh: "这次结转已入账，以下金额按过账时记录。",
    en: "This posting is recorded. ",
  },
  reversed: {
    zh: "这次结转已冲销：原凭证已被一张借贷相反的冲销凭证抵消，成本回到结转前的科目，无需再次冲销。",
    en: "This posting has been reversed: an opposite journal offsets it, returning costs to their accounts; do not reverse again. ",
  },
} as const;
/** Where each language's demo disclaimer, the answer's first sentence, ends. */
const disclaimerEnd = { zh: "。", en: ". " } as const;
/** The reversal clause ending every costing preview's principles, and what replaces it. */
const reversalClause = {
  zh: ["；冲销时生成一张方向相反的凭证，原凭证不改。", "。"],
  en: [
    "; a reversal posts a journal on the opposite sides and leaves the original unchanged.",
    ".",
  ],
} as const;

function withoutReversalClause(principles: string, language: DemoLanguage) {
  const [clause, end] = reversalClause[language];
  if (!principles.endsWith(clause))
    throw new Error("costing principles end with their reversal clause");
  return principles.slice(0, -clause.length) + end;
}

function afterDisclaimer(text: string, note: string, language: DemoLanguage) {
  const end = text.indexOf(disclaimerEnd[language]) + disclaimerEnd[language].length;
  return text.slice(0, end) + note + text.slice(end);
}

export function demoCostingRun({ reversed, ...run }: CostingRunContext): Script {
  const preview = demoCostingPosting({ ...run, scope: "costingPosting" });
  const note = notes[reversed ? "reversed" : "recorded"];
  const answer = (key: DemoLanguage) => ({
    text: afterDisclaimer(preview[key].text, note[key], key),
    principles: reversed
      ? withoutReversalClause(preview[key].principles, key)
      : preview[key].principles,
  });
  return { zh: answer("zh"), en: answer("en") };
}
