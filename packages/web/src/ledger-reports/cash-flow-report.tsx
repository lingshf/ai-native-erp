// FAMA-04 (D843): the direct-method cash flow view: three classes, the cash roll-forward and the
// vouchers that could not be classified without guessing.
import type { ReportDto } from "@erp/core/contracts/reports";
import { Badge, MessageBar } from "../ui/components/index.tsx";
import { CashFlowIndirect } from "./cash-flow-indirect.tsx";
import { ReportKpis } from "./report-kpis.tsx";
import type { Format, T } from "./types.ts";

type CashFlow = ReportDto["cashFlow"];
export const UNCLASSIFIED_ANCHOR = "cash-flow-unclassified";

function ClassTable({ cashFlow, fmt, t }: { cashFlow: CashFlow; fmt: Format; t: T }) {
  return (
    <div className="card">
      <header>
        <h3>{t("ledger.cash-flow")}</h3>
      </header>
      <div className="grid-wrap">
        <table className="grid" aria-label={t("ledger.cash-flow")}>
          <thead>
            <tr>
              <th>{t("cashFlow.class")}</th>
              <th className="num">{t("cashFlow.inflow")}</th>
              <th className="num">{t("cashFlow.outflow")}</th>
              <th className="num">{t("cashFlow.net")}</th>
            </tr>
          </thead>
          <tbody>
            {cashFlow.classes.map((row) => (
              <tr key={row.cashFlowClass}>
                <th scope="row">{t(`cashFlow.${row.cashFlowClass}`)}</th>
                <td className="num">{fmt(row.inflow)}</td>
                <td className="num">{fmt(row.outflow)}</td>
                <td className="num">{fmt(row.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UnclassifiedList({ cashFlow, fmt, t }: { cashFlow: CashFlow; fmt: Format; t: T }) {
  const { count, cashNet, items } = cashFlow.unclassified;
  return (
    <div className="card" id={UNCLASSIFIED_ANCHOR}>
      <header>
        <h3>{t("cashFlow.unclassified")}</h3>
        <span className="summary">
          <Badge tone={count === 0 ? "success" : "danger"}>{count}</Badge> · {t("cashFlow.cashNet")}
          : {fmt(cashNet)}
        </span>
      </header>
      {count === 0 ? (
        <p>{t("cashFlow.unclassifiedNone")}</p>
      ) : (
        <div className="grid-wrap">
          <table className="grid" aria-label={t("cashFlow.unclassified")}>
            <thead>
              <tr>
                <th>{t("cashFlow.sourceRef")}</th>
                <th>{t("cashFlow.date")}</th>
                <th className="num">{t("cashFlow.cashNet")}</th>
                <th>{t("ledger.result")}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.entryId}>
                  <th scope="row">{item.sourceRef}</th>
                  <td>{item.date}</td>
                  <td className="num">{fmt(item.cashNet)}</td>
                  <td>{t("cashFlow.reason")}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {count > items.length && <p className="ledger-meta">{t("cashFlow.listed")}</p>}
        </div>
      )}
    </div>
  );
}

export function CashFlowReport({
  report,
  language,
  unclassifiedLink,
  fmt,
  t,
}: {
  report: ReportDto;
  language: "zh" | "en";
  unclassifiedLink: string;
  fmt: Format;
  t: T;
}) {
  const { cashFlow } = report;
  const check = report.reconciliation.checks.find((item) => item.id === "cashFlow");
  return (
    <>
      <MessageBar tone={check?.pass ? "info" : "danger"}>
        {t("cashFlow.scope")} {t("ledger.check.cashFlow")}:{" "}
        {t(check?.pass ? "ledger.pass" : "ledger.fail")}
      </MessageBar>
      <ReportKpis
        kpis={[
          [t("cashFlow.opening"), cashFlow.opening],
          [t("cashFlow.change"), cashFlow.change, true],
          [t("cashFlow.closing"), cashFlow.closing],
        ]}
        fmt={fmt}
      />
      <ClassTable cashFlow={cashFlow} fmt={fmt} t={t} />
      <CashFlowIndirect
        report={report}
        language={language}
        unclassifiedLink={unclassifiedLink}
        fmt={fmt}
        t={t}
      />
      <UnclassifiedList cashFlow={cashFlow} fmt={fmt} t={t} />
    </>
  );
}
