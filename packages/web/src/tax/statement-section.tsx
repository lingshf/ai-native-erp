import { useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import type { TaxStatementPreviewDto } from "@erp/core/contracts";
import { MessageBar } from "../ui/components/index.tsx";
import { lastDay, periodFrom, periodPattern } from "./tax-address.ts";
import { confirmStatement, previewStatement, type StatementInput } from "./tax-api.ts";
import { GroupTable } from "./group-table.tsx";
import { Field, Problem, type TaxPage, useAction } from "./tax-parts.tsx";

const same = (a: StatementInput, b: StatementInput) =>
  a.company === b.company && a.taxPeriod === b.taxPeriod && a.accountingDate === b.accountingDate;

/** The tax period lives in the address (`?period=`); the text field only commits valid months. */
function usePeriod() {
  const [params, setParams] = useSearchParams();
  const { period, ignored } = periodFrom(params);
  const [typed, setTyped] = useState({ period, text: period });
  const text = typed.period === period ? typed.text : period;
  const type = (value: string) => {
    const valid = periodPattern.test(value);
    setTyped({ period: valid ? value : period, text: value });
    if (valid)
      setParams((current) => {
        current.set("period", value);
        return current;
      });
  };
  return { period, text, ignored, type };
}

/** Preview, then confirm the same period and date; any change after the preview voids it (AC 4). */
export function StatementSection({ page }: { page: TaxPage }) {
  const { company, t } = page;
  const { period, text, ignored, type } = usePeriod();
  const [dated, setDated] = useState({ period, date: lastDay(period) });
  const date = dated.period === period ? dated.date : lastDay(period);
  const input = { company: company.code, taxPeriod: period, accountingDate: date };
  const current = useRef(input);
  current.current = input;
  const [preview, setPreview] = useState<{
    input: StatementInput;
    result: TaxStatementPreviewDto;
  }>();
  const [recorded, setRecorded] = useState("");
  const ask = useAction(
    () => previewStatement(input).then((result) => ({ input, result })),
    // A late answer for a period or date the user has since left is dropped.
    (answer) => same(answer.input, current.current) && setPreview(answer),
  );
  const fresh = preview && same(preview.input, input) ? preview.result : null;
  const settle = useAction(
    () => confirmStatement({ ...input, fingerprint: fresh?.fingerprint ?? "" }),
    (answer) => {
      setPreview(undefined);
      setRecorded(answer.event?.eventId ?? "");
    },
    company.code,
  );
  const start = () => {
    setRecorded("");
    settle.clear();
    ask.run();
  };
  return (
    <section aria-labelledby="tax-settle-title">
      <h3 id="tax-settle-title">{t("tax.settle")}</h3>
      {ignored && (
        <MessageBar tone="warning" role="status">
          {t("tax.preview.address", { period })}
        </MessageBar>
      )}
      <Field id="tax-period" label={t("tax.preview.period")}>
        <input
          id="tax-period"
          inputMode="numeric"
          placeholder="YYYY-MM"
          value={text}
          onChange={(event) => type(event.target.value)}
        />
      </Field>
      <Field id="tax-date" label={t("tax.preview.accountingDate")}>
        <input
          id="tax-date"
          type="date"
          value={date}
          onChange={(event) => setDated({ period, date: event.target.value })}
        />
      </Field>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={ask.pending || text !== period}
        onClick={start}
      >
        {t("tax.preview")}
      </button>
      {ask.error !== null && <Problem page={page} error={ask.error} onRetry={start} />}
      {preview && !fresh && <p role="status">{t("tax.preview.stale")}</p>}
      {fresh && <PreviewResult page={page} preview={fresh} />}
      {settle.error !== null && <Problem page={page} error={settle.error} onRetry={start} />}
      {recorded && <p role="status">{t("tax.recorded", { event: recorded })}</p>}
      <button
        type="button"
        className="btn btn-primary"
        disabled={fresh?.status !== "ready" || settle.pending}
        onClick={settle.run}
      >
        {t("tax.confirm")}
      </button>
    </section>
  );
}

function PreviewResult({ page, preview }: { page: TaxPage; preview: TaxStatementPreviewDto }) {
  const { t, money } = page;
  const { earlierPeriods, legacy } = preview;
  return (
    <div>
      {earlierPeriods.length > 0 && (
        <MessageBar tone="warning" role="status">
          {t("tax.preview.earlier", { periods: earlierPeriods.join(", ") })}
        </MessageBar>
      )}
      {preview.status === "unchanged" ? (
        <p role="status">
          {t("tax.preview.unchanged", { period: preview.taxPeriod })}{" "}
          {t("tax.preview.unchangedNext")}
        </p>
      ) : (
        <>
          <GroupTable page={page} groups={preview.groups} />
          <p>
            {t("tax.preview.totals", {
              output: money(preview.outputMinor),
              input: money(preview.inputMinor),
              amount: money(preview.amountMinor),
            })}
          </p>
        </>
      )}
      {legacy.count > 0 && (
        <p>{t("tax.preview.legacy", { count: legacy.count, amount: money(legacy.netMinor) })}</p>
      )}
    </div>
  );
}
