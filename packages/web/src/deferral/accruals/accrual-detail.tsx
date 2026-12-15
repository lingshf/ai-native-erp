import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { AccrualDetail } from "@erp/core/contracts/accrual";
import { accrualIdSchema } from "@erp/core/contracts/accrual-schema";
import { Link } from "react-router-dom";
import { MasterDataFailure } from "../../master-data-client.ts";
import type { Preferences } from "../../ui/index.ts";
import { minorText } from "../deferral-api.ts";
import { type SettleAction, accrualKeys, fetchAccrual, journalLink } from "./accrual-api.ts";
import type { AccrualText } from "./accrual-labels.ts";
import { AccrualError, AccrualState, EntryTable, TwoPeriodImpact } from "./accrual-shared.tsx";
import { type AccrualSettle, useAccrualSettle } from "./use-accrual-settle.ts";

type Shown = { company: string; t: AccrualText; preferences: Preferences };
const settleActions: readonly SettleAction[] = ["reverse", "void"];

/** A journal of the accrual: its id (a link to it) and its date. */
function JournalFact({
  label,
  id,
  date,
  company,
}: {
  label: string;
  id: string;
  date: string;
  company: string;
}) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <Link to={journalLink(company, id)}>{id}</Link> · {date}
      </dd>
    </div>
  );
}

function AccrualFacts({ accrual, company, t, preferences }: Shown & { accrual: AccrualDetail }) {
  const { settlement } = accrual;
  const settledLabel =
    settlement?.outcome === "voided" ? "accrual.voidEntry" : "accrual.reversalEntry";
  return (
    <dl className="deferral-facts">
      <div>
        <dt>{t("accrual.column.status")}</dt>
        <dd>
          <AccrualState status={accrual.status} t={t} />
        </dd>
      </div>
      <div>
        <dt>{t("accrual.field.kind")}</dt>
        <dd>{t(`accrual.kind.${accrual.kind}`)}</dd>
      </div>
      <div>
        <dt>{t("accrual.column.amount")}</dt>
        <dd>{minorText(accrual.amountMinor, preferences.language)}</dd>
      </div>
      <div>
        <dt>{t("accrual.field.basis")}</dt>
        <dd>{accrual.basis}</dd>
      </div>
      <JournalFact
        label={t("accrual.accrualEntry")}
        id={accrual.accrualEntryId}
        date={accrual.accrualDate}
        company={company}
      />
      {settlement && (
        <JournalFact
          label={t(settledLabel)}
          id={settlement.entryId}
          date={settlement.date}
          company={company}
        />
      )}
    </dl>
  );
}

/** §9: the R or V a pending accrual would get, [Confirm], and [Preview again] after a refusal. */
function SettlePanel({
  settle,
  t,
  preferences,
}: Omit<Shown, "company"> & { settle: AccrualSettle }) {
  const { action, entry } = settle;
  if (!action) return null;
  const title = t(action === "reverse" ? "accrual.reversalEntry" : "accrual.voidEntry");
  return (
    <section aria-label={t(`accrual.${action}`)}>
      {settle.busy && !entry && <p role="status">{t("master.loading")}</p>}
      {entry && <EntryTable title={title} entry={entry} t={t} language={preferences.language} />}
      <AccrualError error={settle.error} retry={settle.retry} t={t} />
      <div className="ui-form-actions">
        <button type="button" className="btn btn-secondary" onClick={settle.cancel}>
          {t("accrual.cancel")}
        </button>
        {!entry && (
          <button
            type="button"
            className="btn btn-secondary"
            disabled={settle.busy}
            onClick={() => settle.ask(action)}
          >
            {t("accrual.previewAgain")}
          </button>
        )}
        <button
          type="button"
          className="btn btn-primary"
          disabled={!settle.canConfirm}
          onClick={settle.confirm}
        >
          {t("accrual.confirm")}
        </button>
      </div>
    </section>
  );
}

function AccrualView({ accrual, ...shown }: Shown & { accrual: AccrualDetail }) {
  const { company, t, preferences } = shown;
  const client = useQueryClient();
  const settle = useAccrualSettle(company, accrual.id, () => {
    void client.invalidateQueries({ queryKey: accrualKeys.accrual(company, accrual.id) });
    void client.invalidateQueries({ queryKey: accrualKeys.accruals(company) });
  });
  return (
    <section aria-labelledby="accrual-detail">
      <h2 id="accrual-detail">{accrual.name}</h2>
      <AccrualFacts accrual={accrual} {...shown} />
      {accrual.settlement && <p>{t("accrual.reversalSource")}</p>}
      {accrual.status === "pending" && !settle.action && (
        <div className="ui-form-actions">
          {settleActions.map((action) => (
            <button
              key={action}
              type="button"
              className="btn btn-secondary"
              onClick={() => settle.ask(action)}
            >
              {t(`accrual.${action}`)}
            </button>
          ))}
        </div>
      )}
      <SettlePanel settle={settle} t={t} preferences={preferences} />
      <TwoPeriodImpact
        {...accrual}
        teaching={preferences.teaching}
        t={t}
        language={preferences.language}
      />
    </section>
  );
}

const missing = (error: unknown) => error instanceof MasterDataFailure && error.status === 404;

function LoadedAccrual({ id, ...shown }: Shown & { id: string }) {
  const { company, t } = shown;
  const detail = useQuery({
    queryKey: accrualKeys.accrual(company, id),
    meta: { company },
    queryFn: ({ signal }) => fetchAccrual(company, id, signal),
  });
  if (detail.isPending) return <p role="status">{t("master.loading")}</p>;
  if (missing(detail.error)) return <p role="alert">{t("accrual.notFound")}</p>;
  if (detail.isError)
    return <AccrualError error={detail.error} retry={() => void detail.refetch()} t={t} />;
  return <AccrualView accrual={detail.data} {...shown} />;
}

/** §9 entry: a malformed id is refused here, before any request. */
export function AccrualDetailPage(props: Shown & { id: string }) {
  if (!accrualIdSchema.safeParse(props.id).success)
    return <p role="alert">{props.t("accrual.invalidId")}</p>;
  return <LoadedAccrual {...props} />;
}
