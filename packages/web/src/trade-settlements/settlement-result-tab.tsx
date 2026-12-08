import { lazy, Suspense } from "react";
import type {
  TradeSettlementCommandDto,
  TradeSettlementPreviewDto,
  TradeSettlementReceiptDto,
} from "@erp/core/contracts/trade-documents";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { FastTab } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import type { Money, T } from "./settlement-model.ts";
import { SettlementFxSummary } from "../trade-fx/fx-lazy.tsx";
import { SettlementKpis, SettlementTableHead } from "./settlement-table-parts.tsx";

const SettlementInterpretButton = lazy(() => import("./settlement-interpret-button.tsx"));

type SettlementResultTabProps = {
  t: T;
  company: CompanyDto;
  language: Language;
  money: Money;
  result: TradeSettlementPreviewDto | TradeSettlementReceiptDto;
  /** AI-23 (D1072 ③): only for a settled preview of this command, so a receipt has no ✦. */
  interpret?: { command: TradeSettlementCommandDto; fingerprint: string; teaching: boolean };
};

export function SettlementResultTab(props: SettlementResultTabProps) {
  const { t, company, language, money, result, interpret } = props;
  return (
    <FastTab id="tset-result" title={t("tset.result")}>
      <section className="tset-result" aria-label={t("tset.result")}>
        <SettlementKpis
          t={t}
          money={money}
          entries={[
            ["tset.amount", result.gross],
            ["tset.cash", result.cash],
            ["tset.discountAmount", result.discount],
          ]}
        />
        {interpret && (
          <Suspense fallback={null}>
            <SettlementInterpretButton {...interpret} language={language} />
          </Suspense>
        )}
        {result.fx && <SettlementFxSummary fx={result.fx} company={company} language={language} />}
        <div className="grid-wrap">
          <table className="grid">
            <SettlementTableHead
              t={t}
              keys={["tset.item", "tinv.net", "tinv.tax", "tset.settled", "tset.remaining"]}
            />
            <tbody>
              {result.allocations.map((a) => (
                <tr key={a.itemId}>
                  <td>{a.itemId}</td>
                  <td>{money(a.net)}</td>
                  <td>{money(a.tax)}</td>
                  <td>{money(a.settledGross)}</td>
                  <td>{money(a.remainingGross)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </FastTab>
  );
}
