import type { ClosePreviewDto } from "@erp/core/contracts/period-close";
import { Link } from "react-router-dom";
import { MessageBar } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";

// FG32-B §9 (D1209 ①): a month with pending accruals cannot close until each gets its R or V.
// The text stays in this page's own module (not `ui/labels.ts`).
const text = {
  zh: {
    title: "以下应计待冲回，生成冲回或作废后才能关闭：",
    item: (name: string, period: string, date: string) => `${name}（${period}，冲回日 ${date}）`,
    link: "生成冲回",
    total: (count: number) => `共 ${count} 笔`,
  },
  en: {
    title: "These accruals await reversal; reverse or void them before closing:",
    item: (name: string, period: string, date: string) => `${name} (${period}, reversal ${date})`,
    link: "Generate reversal",
    total: (count: number) => `${count} in all`,
  },
};

/** Whether [Confirm close] must stay off for pending accruals. */
export const hasPendingAccruals = (preview: ClosePreviewDto) =>
  (preview.pendingAccruals?.length ?? 0) > 0;

export function PendingAccruals({
  preview,
  language,
}: {
  preview: ClosePreviewDto;
  language: Language;
}) {
  const pending = preview.pendingAccruals ?? [];
  if (!pending.length) return null;
  const t = text[language];
  const count = preview.pendingAccrualCount ?? pending.length;
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t.title}</p>
      <ul>
        {pending.map((accrual) => (
          <li key={accrual.id}>
            {t.item(accrual.name, accrual.period, accrual.reversalDate)}{" "}
            <Link
              to={`/deferral-schedules/accruals/${accrual.id}?${new URLSearchParams({ company: preview.company })}`}
            >
              {t.link}
            </Link>
          </li>
        ))}
      </ul>
      {count > pending.length && <p>{t.total(count)}</p>}
    </MessageBar>
  );
}
