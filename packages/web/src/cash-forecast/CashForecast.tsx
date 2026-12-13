import {
  CASH_FORECAST_MAX_MINOR,
  type CashForecastResultDto,
} from "@erp/core/contracts/cash-forecast";
import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import type { InterpretTarget, PanelState } from "../ai-interpret/use-interpret.ts";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import type { Preferences } from "../ui/index.ts";
import { CompanyPage } from "../management/company-page.tsx";
import { useCompanyPages } from "../companies/sandbox-banner.tsx";
import { CashForecastFormCard } from "./cash-forecast-form.tsx";
import { type CashForecastText, cashForecastText } from "./cash-forecast-labels.ts";
import { CashForecastTables, moneyIn } from "./cash-forecast-table.tsx";
import { type CashForecastState, thisMonth, useCashForecast } from "./use-cash-forecast.ts";
import "./cash-forecast.css";

/**
 * FG27-A (D1185): a read-only cash forecast. Today's open receivables and payables are spread
 * over the coming weeks by their due dates and the assumptions; nothing is posted or saved.
 */
export default function CashForecast({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = cashForecastText(language);
  return (
    <CompanyPage
      language={language}
      render={(selector, company) => (
        <section className="page cf">
          <PageHeader title={t("cf.title")} description={t("cf.description")} context={selector} />
          <TeachingTip teaching={teaching} title={t("cf.teachingTitle")}>
            {t("cf.teaching")}
          </TeachingTip>
          <Workspace key={company} company={company} preferences={preferences} t={t} />
        </section>
      )}
    />
  );
}

const closed: PanelState = { open: false, pending: false, answered: null, error: null };

/** ✦'s target: always the committed, current forecast's own values (D1185). */
function targetOf(company: string, result: CashForecastResultDto | undefined): InterpretTarget {
  const { weeks = 0, arDelay = 0, apDelay = 0, overdue = "firstWeek" } = result?.assumptions ?? {};
  // Without a current forecast the snapshot is empty, so a send from an open panel is a 400 and
  // never interprets an old table under new assumptions (S59 a′, g′).
  const snapshot = result?.snapshot ?? "";
  const scope = { kind: "cashForecast", weeks, arDelay, apDelay, overdue, snapshot } as const;
  return { company, month: result?.month ?? thisMonth(), scope };
}

/** The business key of a target: company, assumptions and snapshot. */
function targetKey(target: InterpretTarget | null) {
  if (target?.scope?.kind !== "cashForecast") return undefined;
  const { weeks, arDelay, apDelay, overdue, snapshot } = target.scope;
  return JSON.stringify([target.company, target.month, weeks, arDelay, apDelay, overdue, snapshot]);
}

/**
 * Why ✦ cannot open now, or undefined (FAMA-42's rule): field problems and a read in flight block
 * only a closed ✦, so an open one can still be collapsed (row i); a pending answer blocks it.
 */
function blockedReason(
  state: CashForecastState,
  panel: PanelState,
  opened: boolean,
  t: CashForecastText,
) {
  if (panel.pending) return t("cf.pending");
  if (state.current || opened) return undefined;
  if (state.issues.length > 0) return t("cf.fixFields");
  return t(state.calculating ? "cf.calculating" : "cf.noResult");
}

/** D1190: the 422 limit is the minor-unit cap shown at the company's scale. */
function failureText(
  state: CashForecastState,
  t: CashForecastText,
  money: (minor: number) => string,
) {
  if (state.failure === "range")
    return t("cf.amountRange", { max: money(Number(CASH_FORECAST_MAX_MINOR)) });
  return state.failure === "period" ? t("cf.period") : t("master.error");
}

type WorkspaceProps = { company: string; preferences: Preferences; t: CashForecastText };

/**
 * The form, the read's time and snapshot, then the result with one ✦ keyed by the company. A
 * changed assumption or snapshot keeps the panel and marks its answer stale; Esc and the panel's
 * own collapse reach the page through `onPanel` only, so `opened` follows its closing report.
 */
function Workspace({ company, preferences, t }: WorkspaceProps) {
  const { language, teaching } = preferences;
  const state = useCashForecast(company);
  const scale = useCompanyScale(company);
  const [panel, setPanel] = useState(closed);
  const [opened, setOpened] = useState(false);
  const { current } = state;
  const answered = targetKey(panel.answered);
  const stale =
    answered !== undefined && answered !== targetKey(current ? targetOf(company, current) : null);
  const money = moneyIn(language, scale);
  const blocked = blockedReason(state, panel, opened, t);
  const reportPanel = (next: PanelState) => {
    setPanel(next);
    if (!next.open) setOpened(false);
  };
  return (
    <>
      <CashForecastFormCard state={state} t={t} />
      <ReadLine state={state} language={language} t={t} />
      <section className="cf-results" aria-labelledby="cf-results" aria-busy={state.calculating}>
        <div className="cf-head">
          <h3 id="cf-results">{t("cf.result")}</h3>
          <InterpretButton
            key={company}
            target={targetOf(company, current)}
            teaching={teaching}
            language={language}
            label={t("cf.explain")}
            ariaLabel={t("cf.explain")}
            onPanel={reportPanel}
            onToggle={setOpened}
            blocked={blocked}
          />
        </div>
        {blocked && !panel.pending && <p className="cf-note">{blocked}</p>}
        <div role="status" className="cf-stale">
          {stale ? t("cf.staleAnswer") : ""}
        </div>
        {panel.error === "conflict" && <p role="alert">{t("cf.staleBooks")}</p>}
        {state.failure && <p role="alert">{failureText(state, t, money)}</p>}
        {current && <CashForecastTables result={current} money={money} t={t} />}
        <p className="cf-note">{t("cf.note")}</p>
      </section>
    </>
  );
}

/** Refresh, the time of the read on show and its snapshot's short fingerprint. */
function ReadLine({
  state,
  language,
  t,
}: { state: CashForecastState } & Pick<Preferences, "language"> & { t: CashForecastText }) {
  const { committed } = state;
  return (
    <div className="cf-read">
      <button type="button" className="ui-button" disabled={!state.valid} onClick={state.refresh}>
        {t("cf.refresh")}
      </button>
      {committed && (
        <span className="cf-note">
          {t("cf.generatedAt", { time: new Date(committed.generatedAt).toLocaleString(language) })}{" "}
          {t("cf.snapshot", { fingerprint: committed.snapshot.slice(0, 8) })}
        </span>
      )}
      <div role="status" className="cf-stale">
        {state.calculating ? t("cf.calculating") : state.updated ? t("cf.updated") : ""}
      </div>
    </div>
  );
}

/** The company's minor-unit scale for its amounts; 2 until the list is in. */
function useCompanyScale(company: string) {
  const companies = useCompanyPages();
  const items = companies.data?.pages.flatMap((page) => page.items) ?? [];
  return items.find((item) => item.code === company)?.scale ?? 2;
}
