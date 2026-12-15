import { Link, useLocation } from "react-router-dom";
import type { Language } from "../../ui/labels.ts";

// FG32-B §9: the two tabs atop `/deferral-schedules/*`. Their text lives here, not in the lazy
// accruals subtree, because the schedules tab shows them too.
export const deferralTabText = {
  zh: { nav: "摊销与应计", schedules: "摊销计划", accruals: "应计与冲回" },
  en: { nav: "Deferrals and accruals", schedules: "Deferral schedules", accruals: "Accruals" },
} as const;

/** [Deferral schedules] [Accruals]; the open one is `aria-current="page"`. */
export function DeferralTabs({ company, language }: { company: string; language: Language }) {
  const onAccruals = useLocation().pathname.startsWith("/deferral-schedules/accruals");
  const query = new URLSearchParams({ company });
  const tabs = [
    ["schedules", "/deferral-schedules", !onAccruals],
    ["accruals", "/deferral-schedules/accruals", onAccruals],
  ] as const;
  return (
    <nav className="actions" aria-label={deferralTabText[language].nav}>
      {tabs.map(([tab, path, current]) => (
        <Link
          key={tab}
          to={`${path}?${query}`}
          className={`btn ${current ? "btn-primary" : "btn-secondary"}`}
          aria-current={current ? "page" : undefined}
        >
          {deferralTabText[language][tab]}
        </Link>
      ))}
    </nav>
  );
}
