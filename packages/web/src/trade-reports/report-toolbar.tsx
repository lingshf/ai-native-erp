import type { Preferences } from "../ui/index.ts";
import { TradeInterpret } from "./trade-interpret.tsx";
import type { T } from "./types.ts";
import type { CompanyReportsState } from "./use-company-reports.ts";
export function ReportToolbar({
  state,
  t,
  company,
  preferences,
}: {
  state: CompanyReportsState;
  t: T;
  company: string;
  preferences: Preferences;
}) {
  const { view, dirty, change, refresh, month, side } = state;
  const scope =
    view === "ageing"
      ? { kind: "ageing" as const, ...(side === "AP" || side === "AR" ? ({ side } as const) : {}) }
      : view === "reconciliation"
        ? { kind: "reconciliation" as const }
        : null;
  return (
    <div className="toolbar-row">
      <nav className="segmented" aria-label={t("trpt.title")}>
        {(["openItems", "ageing", "reconciliation"] as const).map((value) => (
          <button
            key={value}
            type="button"
            disabled={dirty}
            aria-pressed={view === value}
            onClick={() => change({ view: value })}
          >
            {t(`trpt.${value}`)}
          </button>
        ))}
      </nav>
      <button type="button" className="btn btn-secondary" disabled={dirty} onClick={refresh}>
        {t("trpt.refresh")}
      </button>
      {scope && (
        <TradeInterpret company={company} month={month} scope={scope} preferences={preferences} />
      )}
    </div>
  );
}
