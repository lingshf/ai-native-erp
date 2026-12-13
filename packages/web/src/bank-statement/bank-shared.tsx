import { useQueryClient } from "@tanstack/react-query";
import { BANK_CSV_HEADER, type BankStatementStatus } from "@erp/core/contracts/bank-statement";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { BankText } from "./bank-labels.ts";
import { type Refusal, bankKeys, issueOfError, paramsOfError, refusalOf } from "./bank-api.ts";

// FG26-A §11: what the list, the import form and the detail all show the same way.

const statusIcons: Record<BankStatementStatus, string> = {
  open: "○ ",
  completed: "✓ ",
  voided: "⊘ ",
};

/**
 * A statement's status in text and an icon, never colour alone. `label` replaces the status's own
 * words where a judgment says more, e.g. FG26-C §7 "Completed (invalidated matches)".
 */
export function StatementStatus({
  status,
  t,
  label,
}: {
  status: BankStatementStatus;
  t: BankText;
  label?: string | null;
}) {
  return (
    <span className={`bank-status-${status}`}>
      <span aria-hidden="true">{statusIcons[status]}</span>
      {label ?? t(`bankStatement.status.${status}`)}
    </span>
  );
}

/** Any other failed read or write (network, 5xx, unexpected): `loadFailed` with [Retry]. */
export function LoadFailed({ t, retry }: { t: BankText; retry: () => void }) {
  return (
    <MessageBar tone="danger" role="alert">
      <p>{t("bankStatement.loadFailed")}</p>
      <button type="button" className="btn btn-secondary" onClick={retry}>
        {t("master.retry")}
      </button>
    </MessageBar>
  );
}

/** Lines §7 cannot complete until their standing adjustment is reversed (§6), when any. */
const owingText = (t: BankText, reverseRequired: string | undefined) =>
  reverseRequired
    ? ` ${t("bankStatement.error.reverseRequiredLines", { lines: reverseRequired })}`
    : "";

/** A refusal's sentence with the service's params; a CSV line's starts with its line number. */
export function refusalText(t: BankText, { issue, key, params = {} }: Refusal): string {
  const message =
    t(key, { ...params, reason: issue.code, header: BANK_CSV_HEADER }) +
    owingText(t, params.reverseRequired);
  return issue.line === undefined
    ? message
    : t("bankStatement.lineIssue", { line: issue.line, message });
}

/** Refusals outside any field, each its own sentence. */
export function Refusals({ refusals, t }: { refusals: readonly Refusal[]; t: BankText }) {
  if (!refusals.length) return null;
  return (
    <MessageBar tone="danger" role="alert">
      {refusals.map((refusal, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: refusals are a fixed list per response.
        <p key={index}>{refusalText(t, refusal)}</p>
      ))}
    </MessageBar>
  );
}

/** A failed command: the service's refusal sentence, else `loadFailed` with [Retry]. */
export function ActionError({
  error,
  retry,
  t,
}: {
  error: unknown;
  retry: () => void;
  t: BankText;
}) {
  if (!error) return null;
  const refused = issueOfError(error);
  return refused ? (
    <Refusals refusals={[refusalOf(refused, paramsOfError(error))]} t={t} />
  ) : (
    <LoadFailed t={t} retry={retry} />
  );
}

/**
 * A match, posting, completion or reopening changes the statement, its reconciliation, its lines'
 * candidates and its row in the account's list: refetch them all.
 */
export function useStatementRefresh(
  company: string,
  { id, bankAccount }: { id: string; bankAccount: string },
) {
  const client = useQueryClient();
  return () =>
    Promise.all(
      [
        bankKeys.statement(company, id),
        bankKeys.reconciliation(company, id),
        bankKeys.candidatesOf(company, id),
        bankKeys.statements(company, bankAccount),
      ].map((queryKey) => client.invalidateQueries({ queryKey })),
    );
}

/** [Load more] under a paged list, while the service has a next page. */
export function LoadMore({
  pages,
  t,
}: {
  pages: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => unknown };
  t: BankText;
}) {
  if (!pages.hasNextPage) return null;
  return (
    <button
      type="button"
      className="btn btn-secondary"
      disabled={pages.isFetchingNextPage}
      onClick={() => void pages.fetchNextPage()}
    >
      {t("bankStatement.loadMore")}
    </button>
  );
}

export const listLink = (company: string, bankAccount: string) =>
  `/bank-statements?${new URLSearchParams({ company, ...(bankAccount ? { bankAccount } : {}) })}`;
/** A statement keeps its account in the address, so [Back to the list] returns to that account. */
export const statementLink = (company: string, bankAccount: string, id: string, page?: number) =>
  `/bank-statements/${id}?${new URLSearchParams({ company, bankAccount, ...(page ? { page: String(page) } : {}) })}`;
