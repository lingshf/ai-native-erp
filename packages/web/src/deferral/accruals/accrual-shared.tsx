import type { AccrualEntryView, AccrualKind, AccrualStatus } from "@erp/core/contracts/accrual";
import { MessageBar } from "../../ui/components/message-bar.tsx";
import type { Language } from "../../ui/labels.ts";
import { minorText } from "../deferral-api.ts";
import { conflictOf } from "./accrual-api.ts";
import { type AccrualText, refusalText } from "./accrual-labels.ts";

// FG32-B §9: what the list, the form and the detail show the same way.

type Shown = { t: AccrualText; language: Language };

const statusIcons: Record<AccrualStatus, string> = {
  pending: "◷ ",
  reversed: "↺ ",
  voided: "⊘ ",
};

/** An accrual's status in text and an icon, never colour alone. */
export function AccrualState({ status, t }: { status: AccrualStatus; t: AccrualText }) {
  return (
    <span className={`accrual-state-${status}`}>
      <span aria-hidden="true">{statusIcons[status]}</span>
      {t(`accrual.status.${status}`)}
    </span>
  );
}

/** One journal the accrual writes: its date and its two lines. */
export function EntryTable({
  title,
  entry,
  t,
  language,
}: Shown & { title: string; entry: AccrualEntryView }) {
  const money = (minor: number) => (minor ? minorText(minor, language) : "");
  return (
    <div className="grid-wrap">
      <table className="grid" aria-label={title}>
        <caption>{`${title} · ${t("accrual.entry.date")} ${entry.date}`}</caption>
        <thead>
          <tr>
            <th scope="col">{t("accrual.entry.account")}</th>
            <th scope="col">{t("accrual.entry.debit")}</th>
            <th scope="col">{t("accrual.entry.credit")}</th>
          </tr>
        </thead>
        <tbody>
          {entry.lines.map((line) => (
            <tr key={`${line.account} ${line.debitMinor}`}>
              <th scope="row">{`${line.account} ${line.name}`}</th>
              <td className="num">{money(line.debitMinor)}</td>
              <td className="num">{money(line.creditMinor)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A 409 in words; any other failure says `loadFailed` and offers `retry`. */
export function AccrualError({
  error,
  retry,
  t,
}: {
  error: unknown;
  retry: () => void;
  t: AccrualText;
}) {
  if (!error) return null;
  const conflict = conflictOf(error);
  return (
    <MessageBar tone="danger" role="alert">
      <p>{conflict ? refusalText(t, conflict.reason, conflict.field) : t("accrual.loadFailed")}</p>
      {!conflict && (
        <button type="button" className="btn btn-secondary" onClick={retry}>
          {t("master.retry")}
        </button>
      )}
    </MessageBar>
  );
}

/**
 * §9 teaching: A moves profit in M, R moves it back on day 1 of M+1, so once the actual invoice
 * lands in M+1 only the difference stays there.
 */
export function TwoPeriodImpact({
  kind,
  amountMinor,
  accrualDate,
  reversalDate,
  teaching,
  ...shown
}: Shown & {
  kind: AccrualKind;
  amountMinor: number;
  accrualDate: string;
  reversalDate: string;
  teaching: boolean;
}) {
  if (!teaching) return null;
  const { t, language } = shown;
  const inM = kind === "expense" ? -amountMinor : amountMinor;
  const rows = [
    [accrualDate.slice(0, 7), inM],
    [t("accrual.impact.reversal", { date: reversalDate }), -inM],
  ] as const;
  return (
    <section aria-labelledby="accrual-impact">
      <h3 id="accrual-impact">{t("accrual.impact.title")}</h3>
      <table className="grid" aria-labelledby="accrual-impact">
        <thead>
          <tr>
            <th scope="col">{t("accrual.impact.when")}</th>
            <th scope="col">{t("accrual.impact.profit")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([when, minor]) => (
            <tr key={when}>
              <th scope="row">{when}</th>
              <td className="num">{`${minor > 0 ? "+" : ""}${minorText(minor, language)}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>{t("accrual.impact.note")}</p>
    </section>
  );
}

/** [Load more] under the list, while the service has a next page. */
export function LoadMore({
  pages,
  t,
}: {
  pages: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown };
  t: AccrualText;
}) {
  if (!pages.hasNextPage) return null;
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pages.isFetchingNextPage}
      onClick={() => void pages.fetchNextPage()}
    >
      {t("accrual.loadMore")}
    </button>
  );
}
