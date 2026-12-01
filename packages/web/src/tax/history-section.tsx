import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { TaxEventDto } from "@erp/core/contracts/tax-settlement";
import { Badge } from "../ui/components/index.tsx";
import type { TaxKey } from "../ui/tax-labels.ts";
import { CancelDialog } from "./cancel-dialog.tsx";
import { Problem, type TaxPage } from "./tax-parts.tsx";

type Events = UseInfiniteQueryResult<InfiniteData<{ items: TaxEventDto[] }>>;

/**
 * The event's type, from the row alone. TAX-03 events carry no "correction" fact, so a later
 * statement of a settled period reads as a settlement rather than a guessed correction.
 */
export function kindOf(event: TaxEventDto): TaxKey {
  if (event.kind !== "statement") return `tax.kind.${event.kind}`;
  return event.journalId === null && event.amountMinor === 0
    ? "tax.kind.zero"
    : "tax.kind.statement";
}

/** Position events, newest first; only the latest event after the last settings change can be cancelled. */
export function HistorySection({
  page,
  events,
  last,
  boundary,
}: {
  page: TaxPage;
  events: Events;
  last: TaxEventDto | null;
  boundary: number;
}) {
  const { t } = page;
  const [asking, setAsking] = useState<TaxEventDto | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const rows = events.data?.pages.flatMap((loaded) => loaded.items) ?? [];
  const cancellable = last && last.sequence > boundary ? last.sequence : null;
  const returning = useRef(false);
  // Focus goes back once the modal dialog has left the page; while it is open the rest is inert.
  useEffect(() => {
    if (asking || !returning.current) return;
    returning.current = false;
    trigger.current?.focus();
  }, [asking]);
  const close = () => {
    returning.current = true;
    setAsking(null);
  };
  return (
    <section aria-labelledby="tax-history-title">
      <h3 id="tax-history-title">{t("tax.history")}</h3>
      {events.isPending && <p role="status">{t("master.loading")}</p>}
      {events.isError && (
        <Problem page={page} error={events.error} onRetry={() => events.refetch()} />
      )}
      {events.isSuccess && rows.length === 0 && <p role="status">{t("tax.history.none")}</p>}
      {rows.length > 0 && (
        <table aria-label={t("tax.history")}>
          <thead>
            <tr>
              {(
                [
                  "tax.sequence",
                  "tax.kind",
                  "tax.preview.period",
                  "tax.preview.accountingDate",
                  "tax.amount",
                  "tax.status",
                  "tax.journal",
                ] as const
              ).map((key) => (
                <th key={key} scope="col">
                  {t(key)}
                </th>
              ))}
              <th scope="col" />
            </tr>
          </thead>
          <tbody>
            {rows.map((event) => (
              <EventRow
                key={event.sequence}
                page={page}
                event={event}
                kind={kindOf(event)}
                cancel={event.sequence === cancellable ? () => setAsking(event) : null}
                trigger={trigger}
              />
            ))}
          </tbody>
        </table>
      )}
      {events.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={events.isFetchingNextPage}
          onClick={() => events.fetchNextPage()}
        >
          {t("tax.loadMore")}
        </button>
      )}
      {asking && <CancelDialog page={page} event={asking} onClose={close} />}
    </section>
  );
}

function EventRow({
  page,
  event,
  kind,
  cancel,
  trigger,
}: {
  page: TaxPage;
  event: TaxEventDto;
  kind: TaxKey;
  cancel: (() => void) | null;
  trigger: React.RefObject<HTMLButtonElement | null>;
}) {
  const { t, money, company } = page;
  // The journal's own detail; Back returns to this page and its `?period=`.
  const journal = (id: string) => `/journals?${new URLSearchParams({ company: company.code, id })}`;
  return (
    <tr>
      <td>{event.sequence}</td>
      <td>{t(kind)}</td>
      <td>{event.taxPeriod ?? ""}</td>
      <td>{event.accountingDate}</td>
      <td>{money(event.amountMinor)}</td>
      <td>
        {event.cancelledBy ? (
          <Badge tone="warning">{t("tax.status.cancelled", { event: event.cancelledBy })}</Badge>
        ) : (
          <Badge tone="success">{t("tax.status.active")}</Badge>
        )}
      </td>
      <td>
        {event.journalId ? (
          <Link to={journal(event.journalId)}>{event.eventId}</Link>
        ) : (
          event.eventId
        )}
      </td>
      <td>
        {cancel && (
          <button ref={trigger} type="button" className="btn btn-secondary" onClick={cancel}>
            {t("tax.cancel", { event: event.eventId })}
          </button>
        )}
      </td>
    </tr>
  );
}
