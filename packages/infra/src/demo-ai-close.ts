import type { AiInterpretContext, CloseContext } from "@erp/core/application";
import type { DemoLanguage } from "./demo-ai-scripts.ts";

type Text = Record<DemoLanguage, string>;
type Entry = CloseContext["checklist"][number];

const lead: Text = {
  zh: "演示解读（由本次发送的清单计算）：",
  en: "Demo interpretation (computed from the checklist sent): ",
};

function step(entry: Entry, language: DemoLanguage): string {
  const { key, count, earliestPrior } = entry;
  if (language === "zh") {
    if (key === "priorPeriods")
      return count === 1 ? `结 ${earliestPrior}` : `结 ${earliestPrior} 起的 ${count} 个前期`;
    return key === "drafts" ? `处理 ${count} 张草稿` : `处理 ${count} 条队列事件`;
  }
  if (key === "priorPeriods")
    return count === 1
      ? `close ${earliestPrior}`
      : `close the ${count} earlier periods from ${earliestPrior}`;
  const noun = key === "drafts" ? "journal draft" : "queue event";
  return `resolve ${count} ${noun}${count === 1 ? "" : "s"}`;
}

/** "先 A，再 B，最后 C" / "First A, then B, and finally C", in the checklist's fixed order. */
function ordered(steps: string[], language: DemoLanguage): string {
  const last = steps.length - 1;
  if (language === "zh")
    return `${steps.map((text, i) => `${i === 0 ? "先" : i === last ? "最后" : "再"}${text}`).join("，")}。`;
  const words = steps.map((text, i) =>
    i === 0 ? `First ${text}` : i === last ? `and finally ${text}` : `then ${text}`,
  );
  return `${words.join(", ")}.`;
}

function closeText({ language, checklist }: CloseContext): string {
  const empty: Text = {
    zh: "没有阻断，可以结账。",
    en: "Nothing blocks the close; the month can be closed.",
  };
  const steps = checklist.map((entry) => step(entry, language));
  return `${lead[language]}${steps.length ? ordered(steps, language) : empty[language]}`;
}

const principles: Text = {
  zh: "会计原理：会计分期——各期间按时间顺序结账，前期未结则本期余额不确定；草稿和待处理的业务事件都还没有入账，结账前必须过账或删除，报表才完整。",
  en: "Accounting principles: the periodicity assumption — periods close in time order, because an open earlier period leaves this month's balances uncertain; drafts and pending business events are not yet in the ledger, so they must be posted or removed before the close for the statements to be complete.",
};

/** AI-09 (D867): the demo answer for `close`, computed from the checklist; undefined otherwise. */
export function demoCloseAnswer(context: AiInterpretContext) {
  if (context.scope !== "close") return undefined;
  return { text: closeText(context), principles: principles[context.language] };
}
