import { useState } from "react";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { PageHeader, TeachingTip } from "../ui/components/index.tsx";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Preferences } from "../ui/index.ts";
import { AllocationForm } from "./allocation-form.tsx";
import { CompanyPage } from "./company-page.tsx";
import { ListMore } from "./list-more.tsx";
import { failureText, type SegmentsText, segmentsText } from "./segments-labels.ts";
import { SegmentsTable } from "./segments-table.tsx";
import { type SegmentOptions, useSegmentOptions, useSegments } from "./use-segments.ts";
import "./segments.css";

/**
 * FAMA-06 (D862): the month's revenue, expense and profit by one dimension, with an AI reading of
 * it and an allocation journal candidate. Read only; the candidate is saved on the journals page.
 */
export function Segments({ preferences }: { preferences: Preferences }) {
  const { language, teaching } = preferences;
  const t = segmentsText(language);
  return (
    <CompanyPage
      language={language}
      t={t}
      render={(selector, company) => (
        <section className="page segments">
          <PageHeader
            title={t("seg.title")}
            description={t("seg.description")}
            context={selector}
          />
          <TeachingTip teaching={teaching} title={t("seg.teachingTitle")}>
            {t("seg.teaching")}
          </TeachingTip>
          <SegmentsWorkspace key={company} company={company} preferences={preferences} />
        </section>
      )}
    />
  );
}

function SegmentsWorkspace({
  company,
  preferences,
}: {
  company: string;
  preferences: Preferences;
}) {
  const { language, teaching } = preferences;
  const t = segmentsText(language);
  const options = useSegmentOptions(company);
  const [chosenMonth, setMonth] = useState("");
  const [chosenDimension, setDimension] = useState("");
  const month = chosenMonth || options.months[0] || "";
  const dimension = chosenDimension || options.dimensions[0]?.code || "";
  const ready = !options.monthsLoading && month !== "" && dimension !== "";
  const report = useSegments(ready ? { company, month, dimension } : null);
  const shown = report.data;
  return (
    <>
      <SegmentFilters
        options={options}
        month={month}
        setMonth={setMonth}
        dimension={dimension}
        setDimension={setDimension}
        t={t}
      />
      {!options.dimensionsLoading && options.dimensions.length === 0 && (
        <MessageBar tone="info" role="status">
          {t("seg.noDimension")}
        </MessageBar>
      )}
      {report.isPending && ready && <p role="status">{t("master.loading")}</p>}
      {report.isError && (
        <MessageBar tone="danger" role="alert">
          {failureText(report.error, t)}{" "}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => report.refetch()}
          >
            {t("master.retry")}
          </button>
        </MessageBar>
      )}
      {shown && !report.isError && (
        <>
          <SegmentsTable report={shown} month={month} language={language} t={t} />
          <InterpretButton
            key={`${month} ${dimension}`}
            target={{ company, month, scope: { kind: "segment", dimension } }}
            teaching={teaching}
            language={language}
            label={t("seg.explain")}
          />
          <AllocationForm
            key={`${month} ${dimension}`}
            company={company}
            month={month}
            report={shown}
            options={options}
            language={language}
            t={t}
          />
        </>
      )}
    </>
  );
}

type FiltersProps = {
  options: SegmentOptions;
  month: string;
  setMonth: (month: string) => void;
  dimension: string;
  setDimension: (dimension: string) => void;
  t: SegmentsText;
};

/** Month and dimension; the P&L reads again on every change. */
function SegmentFilters({ options, month, setMonth, dimension, setDimension, t }: FiltersProps) {
  const listText = { failed: t("seg.listFailed"), retry: t("master.retry") };
  return (
    <div className="card ui-form-grid segments-filters">
      <div className="ui-field">
        <label htmlFor="seg-month">{t("seg.month")}</label>
        <select id="seg-month" value={month} onChange={(e) => setMonth(e.target.value)}>
          {options.months.map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <ListMore list={{ failed: options.monthsFailed }} label="" text={listText} />
      </div>
      <div className="ui-field">
        <label htmlFor="seg-dimension">{t("seg.dimension")}</label>
        <select id="seg-dimension" value={dimension} onChange={(e) => setDimension(e.target.value)}>
          {options.dimensions.map((item) => (
            <option key={item.code} value={item.code}>
              {item.code} · {item.name}
            </option>
          ))}
        </select>
        <ListMore list={options.moreDimensions} label={t("seg.moreDimensions")} text={listText} />
      </div>
    </div>
  );
}
