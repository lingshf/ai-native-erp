import type { TaxStatementPreviewDto } from "@erp/core/contracts/tax-settlement";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MessageBar } from "../ui/components/index.tsx";
import { GroupTable } from "./group-table.tsx";
import { useStatement } from "./statement-state.ts";
import { Field, Problem, type TaxPage } from "./tax-parts.tsx";

type Statement = ReturnType<typeof useStatement>;

/** Preview, then confirm the same period and date; any change after the preview voids it (AC 4). */
export function StatementSection({ page }: { page: TaxPage }) {
  const { t } = page;
  const statement = useStatement(page.company.code);
  const { ask, settle, preview, recorded, start } = statement;
  return (
    <section aria-labelledby="tax-settle-title">
      <h3 id="tax-settle-title">{t("tax.settle")}</h3>
      {statement.ignored && (
        <MessageBar tone="warning" role="status">
          {t("tax.preview.address", { period: statement.period })}
        </MessageBar>
      )}
      <StatementForm page={page} statement={statement} />
      {ask.error !== null && <Problem page={page} error={ask.error} onRetry={start} />}
      {statement.stale && <p role="status">{t("tax.preview.stale")}</p>}
      {preview && <PreviewResult page={page} preview={preview} />}
      {settle.error !== null && <Problem page={page} error={settle.error} onRetry={start} />}
      {recorded && <p role="status">{t("tax.recorded", { event: recorded })}</p>}
      <button
        type="button"
        className="btn btn-primary"
        disabled={!statement.confirmable}
        onClick={settle.run}
      >
        {t("tax.confirm")}
      </button>
    </section>
  );
}

/** Tax period, accounting date and [Preview]; a partly typed month cannot be previewed. */
function StatementForm({ page, statement }: { page: TaxPage; statement: Statement }) {
  const { t } = page;
  return (
    <>
      <Field id="tax-period" label={t("tax.preview.period")}>
        <input
          id="tax-period"
          inputMode="numeric"
          placeholder="YYYY-MM"
          value={statement.text}
          onChange={(event) => statement.type(event.target.value)}
        />
      </Field>
      <Field id="tax-date" label={t("tax.preview.accountingDate")}>
        <input
          id="tax-date"
          type="date"
          value={statement.date}
          onChange={(event) => statement.setDate(event.target.value)}
        />
      </Field>
      <button
        type="button"
        className="btn btn-secondary"
        disabled={statement.ask.pending || !statement.complete}
        onClick={statement.start}
      >
        {t("tax.preview")}
      </button>
      <TaxInterpret page={page} statement={statement} />
    </>
  );
}

const periodHint = { zh: "选择税期后可解读", en: "Pick a tax period to interpret" } as const;
const inline = {
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--space-2)",
  margin: 0,
  padding: 0,
  border: 0,
  color: "var(--color-text-muted)",
} as const;

/**
 * AI-12 (D893): "✦ AI interpretation" of the chosen tax period; read-only, it previews nothing.
 * Disabled (by its fieldset) while the period is partly typed; keyed by period, so another period
 * starts a fresh panel.
 */
function TaxInterpret({ page, statement }: { page: TaxPage; statement: Statement }) {
  const { company, language, teaching } = page;
  const chosen = statement.complete;
  return (
    <fieldset
      style={inline}
      disabled={!chosen}
      aria-describedby={chosen ? undefined : "tax-interpret-hint"}
    >
      <InterpretButton
        key={statement.period}
        target={{ company: company.code, month: statement.period, scope: { kind: "taxStatement" } }}
        teaching={teaching}
        language={language}
      />
      {!chosen && <span id="tax-interpret-hint">{periodHint[language]}</span>}
    </fieldset>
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
              offset: money(preview.creditOffsetMinor),
              payable: money(preview.payableAfterMinor),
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
