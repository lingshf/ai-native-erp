import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import { type StatementSummary, bankKeys, fetchStatements } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { LoadFailed, StatementStatus, statementLink } from "./bank-shared.tsx";

type Props = { company: string; bankAccount: string; t: BankText; language: Language };
const columns = ["number", "period", "opening", "closing", "lineCount", "status"] as const;

function StatementRow({
  company,
  statement,
  t,
  language,
}: Omit<Props, "bankAccount"> & {
  statement: StatementSummary;
}) {
  return (
    <tr>
      <td>
        <Link to={statementLink(company, statement.bankAccount, statement.id)}>
          {statement.number}
        </Link>
      </td>
      <td>
        {t("bankStatement.periodRange", { start: statement.startDate, end: statement.endDate })}
      </td>
      <td className="num">{decimalText(statement.opening, language)}</td>
      <td className="num">{decimalText(statement.closing, language)}</td>
      <td className="num">{statement.lineCount}</td>
      <td>
        <StatementStatus status={statement.status} t={t} />
      </td>
    </tr>
  );
}

/** §9: the account's statements, latest start date first, 50 a page, and [Import]. */
export function StatementList({ company, bankAccount, t, language }: Props) {
  const pages = useInfiniteQuery({
    queryKey: bankKeys.statements(company, bankAccount),
    initialPageParam: "",
    queryFn: ({ pageParam, signal }) => fetchStatements(company, bankAccount, pageParam, signal),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    // Importing and voiding invalidate the list while it is unmounted.
    refetchOnMount: true,
  });
  const statements = pages.data?.pages.flatMap((page) => page.items) ?? [];
  return (
    <section aria-labelledby="bank-list">
      <h2 id="bank-list">{t("bankStatement.list")}</h2>
      <Link
        className="btn btn-primary"
        to={`/bank-statements/import?${new URLSearchParams({ company, bankAccount })}`}
      >
        {t("bankStatement.import")}
      </Link>
      {pages.isPending && <p role="status">{t("master.loading")}</p>}
      {pages.isError && <LoadFailed t={t} retry={() => void pages.refetch()} />}
      {pages.isSuccess && !statements.length && <p>{t("bankStatement.none")}</p>}
      {statements.length > 0 && (
        <div className="grid-wrap">
          <table className="grid" aria-labelledby="bank-list">
            <thead>
              <tr>
                {columns.map((column) => (
                  <th key={column} scope="col">
                    {t(`bankStatement.column.${column}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {statements.map((statement) => (
                <StatementRow
                  key={statement.id}
                  company={company}
                  statement={statement}
                  t={t}
                  language={language}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
      {pages.hasNextPage && (
        <button
          type="button"
          className="btn btn-secondary"
          disabled={pages.isFetchingNextPage}
          onClick={() => void pages.fetchNextPage()}
        >
          {t("bankStatement.loadMore")}
        </button>
      )}
    </section>
  );
}
