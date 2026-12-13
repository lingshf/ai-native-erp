import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { Link } from "react-router-dom";
import { bankStatementIdSchema } from "@erp/core/contracts/bank-statement";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { decimalText } from "../management/page-text.ts";
import { MasterDataFailure } from "../master-data-client.ts";
import { MessageBar } from "../ui/components/message-bar.tsx";
import type { Language } from "../ui/labels.ts";
import { type StatementDetail, bankKeys, fetchStatement, postVoid } from "./bank-api.ts";
import type { BankText } from "./bank-labels.ts";
import { ActionError, LoadFailed, StatementStatus, statementLink } from "./bank-shared.tsx";
import { CloseActions } from "./close-actions.tsx";
import { MatchedLines } from "./line-matching.tsx";
import { type ReconcileJudgment, reconcileStatus } from "./match-judgment.ts";
import { ReconciliationPanel, useReconciliation } from "./reconciliation-panel.tsx";

type Shown = { t: BankText; language: Language };
type Where = { company: string; id: string; page: string; teaching: boolean };

/** §4 void: an inline question, then the service decides whether this statement may go. */
function VoidAction({
  company,
  statement,
  t,
}: {
  company: string;
  statement: StatementDetail;
  t: BankText;
}) {
  const client = useQueryClient();
  const [asking, setAsking] = useState(false);
  const voiding = useMutation({
    mutationFn: () => postVoid(company, statement.id),
    onSuccess: () => {
      setAsking(false);
      void client.invalidateQueries({
        queryKey: bankKeys.statements(company, statement.bankAccount),
      });
      void client.invalidateQueries({ queryKey: bankKeys.statement(company, statement.id) });
    },
  });
  if (statement.status === "voided") return null;
  return (
    <div className="bank-void">
      <ActionError error={voiding.error} retry={() => voiding.mutate()} t={t} />
      {asking ? (
        <MessageBar tone="warning">
          <p>{t("bankStatement.voidQuestion")}</p>
          <div className="ui-form-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={voiding.isPending}
              onClick={() => voiding.mutate()}
            >
              {t("bankStatement.voidConfirm")}
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setAsking(false)}>
              {t("bankStatement.voidCancel")}
            </button>
          </div>
        </MessageBar>
      ) : (
        <button type="button" className="btn btn-secondary" onClick={() => setAsking(true)}>
          {t("bankStatement.void")}
        </button>
      )}
    </div>
  );
}

/** The detail's header facts as a description list. */
function StatementFacts({
  statement,
  statusLabel,
  t,
  language,
}: Shown & { statement: StatementDetail; statusLabel: string | null }) {
  const facts: [string, ReactNode][] = [
    [
      t("bankStatement.column.period"),
      t("bankStatement.periodRange", { start: statement.startDate, end: statement.endDate }),
    ],
    [t("bankStatement.column.opening"), decimalText(statement.opening, language)],
    [t("bankStatement.column.closing"), decimalText(statement.closing, language)],
    [t("bankStatement.column.lineCount"), statement.lineCount],
    [
      t("bankStatement.column.status"),
      <StatementStatus key="status" status={statement.status} label={statusLabel} t={t} />,
    ],
  ];
  return (
    <dl className="bank-facts">
      {facts.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** §11 performance: 100 lines a page; the service clamps a page outside the statement. */
function LinePages({
  company,
  statement,
  t,
}: {
  company: string;
  statement: StatementDetail;
  t: BankText;
}) {
  if (statement.pageCount <= 1) return null;
  const { page, pageCount } = statement;
  return (
    <nav className="bank-pages" aria-label={t("bankStatement.lines")}>
      {page > 1 && (
        <Link to={statementLink(company, statement.bankAccount, statement.id, page - 1)}>
          {t("bankStatement.previousPage")}
        </Link>
      )}
      <span>{t("bankStatement.pageOf", { page, pageCount })}</span>
      {page < pageCount && (
        <Link to={statementLink(company, statement.bankAccount, statement.id, page + 1)}>
          {t("bankStatement.nextPage")}
        </Link>
      )}
    </nav>
  );
}

/** FG26-C §10: ✦ explains this statement's reconciliation; a voided one has none to explain. */
function StatementInterpret({
  company,
  statement,
  teaching,
  t,
  language,
}: Shown & { company: string; statement: StatementDetail; teaching: boolean }) {
  if (statement.status === "voided") return null;
  return (
    <InterpretButton
      key={statement.id}
      target={{
        company,
        month: statement.endDate.slice(0, 7),
        scope: { kind: "bankStatement", statementId: statement.id },
      }}
      label={t("bankStatement.interpret")}
      teaching={teaching}
      language={language}
    />
  );
}

function StatementView({
  company,
  statement,
  teaching,
  t,
  language,
}: Shown & { company: string; statement: StatementDetail; teaching: boolean }) {
  const live = statement.status !== "voided";
  const pages = useReconciliation(company, statement.id, live);
  const judgment: ReconcileJudgment = reconcileStatus(statement, pages.data?.pages[0], t, language);
  return (
    <section aria-labelledby="bank-detail">
      <h2 id="bank-detail">{t("bankStatement.detail", { number: statement.number })}</h2>
      <StatementInterpret
        company={company}
        statement={statement}
        teaching={teaching}
        t={t}
        language={language}
      />
      {statement.replacesNumber && (
        <p>{t("bankStatement.replaces", { number: statement.replacesNumber })}</p>
      )}
      <StatementFacts
        statement={statement}
        statusLabel={judgment.statusLabel}
        t={t}
        language={language}
      />
      {judgment.warning && (
        <MessageBar tone="warning" role="status">
          <p>{judgment.warning}</p>
        </MessageBar>
      )}
      <CloseActions company={company} statement={statement} t={t} />
      <VoidAction company={company} statement={statement} t={t} />
      <MatchedLines company={company} statement={statement} t={t} language={language} />
      <LinePages company={company} statement={statement} t={t} />
      {live && (
        <ReconciliationPanel
          pages={pages}
          judgment={judgment}
          teaching={teaching}
          t={t}
          language={language}
        />
      )}
    </section>
  );
}
const missing = (error: unknown) => error instanceof MasterDataFailure && error.status === 404;

function LoadedStatement({ company, id, page, teaching, t, language }: Shown & Where) {
  const detail = useQuery({
    queryKey: [...bankKeys.statement(company, id), page],
    queryFn: ({ signal }) => fetchStatement(company, id, page, signal),
  });
  if (detail.isPending) return <p role="status">{t("master.loading")}</p>;
  if (missing(detail.error)) return <p role="alert">{t("bankStatement.notFound")}</p>;
  if (detail.isError) return <LoadFailed t={t} retry={() => void detail.refetch()} />;
  return (
    <StatementView
      company={company}
      statement={detail.data}
      teaching={teaching}
      t={t}
      language={language}
    />
  );
}

/** §11 entry: a malformed id is refused here, before any request. */
export function StatementDetailPage(props: Shown & Where) {
  if (!bankStatementIdSchema.safeParse(props.id).success)
    return <p role="alert">{props.t("bankStatement.invalidId")}</p>;
  return <LoadedStatement {...props} />;
}
