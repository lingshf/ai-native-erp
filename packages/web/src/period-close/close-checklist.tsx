import { Link } from "react-router-dom";
import type { CloseChecklistItemDto } from "@erp/core/contracts/close-checklist";
import type { ClosePreviewDto } from "@erp/core/contracts/period-close";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language, Preferences } from "../ui/index.ts";
import { useCloseChecklist } from "./use-close-checklist.ts";
import "./close-checklist.css";

const text = {
  zh: {
    heading: "结账清单",
    loading: "正在读取结账清单…",
    error: "暂时无法读取结账清单。",
    retry: "重试",
    empty: "没有阻断，可以结账",
    keys: {
      priorPeriods: "未结账的前期",
      drafts: "未过账的凭证草稿",
      queue: "待转凭证的业务事件",
    },
    count: ({ key, count, earliestPrior }: CloseChecklistItemDto) =>
      key === "priorPeriods"
        ? `${count} 个，最早 ${earliestPrior}`
        : `${count} ${key === "drafts" ? "张" : "条"}`,
  },
  en: {
    heading: "Close checklist",
    loading: "Reading the close checklist…",
    error: "The close checklist could not be read.",
    retry: "Retry",
    empty: "Nothing blocks the close; you can close this month",
    keys: {
      priorPeriods: "Earlier periods not closed",
      drafts: "Unposted journal drafts",
      queue: "Business events waiting to post",
    },
    count: ({ key, count, earliestPrior }: CloseChecklistItemDto) =>
      key === "priorPeriods" ? `${count}, earliest ${earliestPrior}` : `${count}`,
  },
} satisfies Record<Language, unknown>;

/**
 * AI-09 (D867): above the close preview's blockers, each blocker as one row with its count and the
 * page that resolves it, in the fixed order. Links come only from this list; the AI interpretation
 * explains the order in plain text. Nothing here resolves a blocker.
 */
export default function CloseChecklist({
  preview: { company, month, fingerprint },
  preferences: { language, teaching },
}: {
  preview: Pick<ClosePreviewDto, "company" | "month" | "fingerprint">;
  preferences: Preferences;
}) {
  const t = text[language];
  const checklist = useCloseChecklist(company, month, fingerprint);
  const items = checklist.data?.items;
  return (
    <section className="card close-checklist" aria-labelledby="close-checklist-heading">
      <header>
        <h3 id="close-checklist-heading">{t.heading}</h3>
        <InterpretButton
          key={month}
          target={{ company, month, scope: { kind: "close" } }}
          teaching={teaching}
          language={language}
        />
      </header>
      <div className="body">
        {checklist.isPending && <p role="status">{t.loading}</p>}
        {checklist.isError && (
          <MessageBar tone="danger" role="alert">
            {t.error}{" "}
            <button type="button" className="btn btn-secondary" onClick={() => checklist.refetch()}>
              {t.retry}
            </button>
          </MessageBar>
        )}
        {items?.length === 0 && <p className="close-checklist-empty">{t.empty}</p>}
        {!!items?.length && (
          <ol className="close-checklist-list">
            {items.map((item) => (
              <li key={item.key}>
                <Link to={item.href}>{t.keys[item.key]}</Link>
                <span className="close-checklist-count">{t.count(item)}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
