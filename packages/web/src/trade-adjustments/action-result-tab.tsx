import { lazy, Suspense } from "react";
import type {
  TradeActionPreviewDto,
  TradeActionReceiptDto,
} from "@erp/core/contracts/trade-documents";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { FastTab } from "../ui/components/index.tsx";
import type { Language } from "../ui/index.ts";
import { AdvanceFxSummary, RealizedKpi } from "../trade-fx/fx-lazy.tsx";
import { advanceFx, type Key, type Money, type T } from "./action-draft.ts";
import type { ReturnText } from "../ui/inventory-return-labels.ts";
import type { PreviewTarget, usePreviewLines } from "./use-action-entry.ts";

const ActionInterpretButton = lazy(() => import("./action-interpret-button.tsx"));

type Result = TradeActionPreviewDto | TradeActionReceiptDto;
type PreviewLines = ReturnType<typeof usePreviewLines>;

function head(t: T, keys: Key[], extra: string[] = []) {
  return (
    <thead>
      <tr>
        {[...keys.map(t), ...extra].map((text) => (
          <th key={text}>{text}</th>
        ))}
      </tr>
    </thead>
  );
}

function ChangesTable({ t, money, result }: { t: T; money: Money; result: Result }) {
  return (
    <div className="grid-wrap">
      <table className="grid tadj-changes">
        {head(t, [
          "tset.item",
          "trpt.kind",
          "tset.remaining",
          "tinv.net",
          "tinv.tax",
          "tadj.revision",
          "tadj.status",
        ])}
        <tbody>
          {result.changes.map(({ after }) => (
            <tr key={after.itemId}>
              <td>{after.itemId}</td>
              <td>{t(`tadj.${after.kind}`)}</td>
              <td>{money(after.remainingGross, after.currency)}</td>
              <td>{money(after.remainingNet, after.currency)}</td>
              <td>{money(after.remainingTax, after.currency)}</td>
              <td>v{after.revision}</td>
              <td>{t(`tadj.${after.status}`)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// §15.11: returned goods' cost and margin come from the server (accounting currency, as the
// inventory cost is); a purchase has no margin effect.
const orDash = (money: Money, value: number | undefined) =>
  value === undefined ? "—" : money(value);

function CreditLinesTable({
  t,
  r,
  money,
  result,
}: {
  t: T;
  r: ReturnText;
  money: Money;
  result: Result;
}) {
  const returns = result.creditLines.some((line) => line.returnCost !== undefined);
  const currency = documentCurrency(result);
  return (
    <div className="grid-wrap">
      <table className="grid tadj-credit">
        {head(
          t,
          ["tadj.sourceLine", "tinv.quantity", "tinv.net", "tinv.tax"],
          returns ? [r.returnCost, r.marginEffect] : [],
        )}
        <tbody>
          {result.creditLines.map((line) => (
            <tr key={line.sourceLineId}>
              <td>{line.sourceLineId}</td>
              <td>{line.quantity}</td>
              <td>{money(line.net, currency)}</td>
              <td>{money(line.tax, currency)}</td>
              {returns && <td>{orDash(money, line.returnCost)}</td>}
              {returns && <td>{orDash(money, line.marginEffect)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function JournalPreviewTable({ t, money, lines }: { t: T; money: Money; lines: PreviewLines }) {
  return (
    <div className="grid-wrap">
      <table className="grid tadj-journal" aria-label={t("tinv.previewTitle")}>
        {head(t, ["journal.account", "journal.debit", "journal.credit", "journal.dimensions"])}
        <tbody>
          {lines.map(({ id, line }) => (
            <tr key={id}>
              <td>{line.account}</td>
              <td>{money(line.debit)}</td>
              <td>{money(line.credit)}</td>
              <td>
                {Object.entries(line.dimensions)
                  .map(([key, value]) => `${key}=${value}`)
                  .join(", ")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Every item an action touches is in one currency; `changes` always has at least one. */
const documentCurrency = (result: Result) => result.changes[0]?.after.currency;
const realizedItems = (result: Result) =>
  result.fx && "items" in result.fx ? result.fx.items : [];

type AccountingProps = { company: Pick<CompanyDto, "currency" | "scale">; language: Language };

type ActionResultTabProps = AccountingProps & {
  t: T;
  r: ReturnText;
  money: Money;
  result: Result;
  preview: TradeActionPreviewDto | null;
  previewLines: PreviewLines;
  /** AI-24 (D1079 ⑤): only for the latest successful preview's command and fingerprint. */
  interpret?: PreviewTarget & { teaching: boolean };
};

export function ActionResultTab(props: ActionResultTabProps) {
  const { t, r, company, language, money, result, preview, previewLines, interpret } = props;
  const advance = advanceFx(result);
  return (
    <FastTab id="tadj-result" title={t("tadj.result")}>
      <section className="tadj-result" aria-label={t("tadj.result")}>
        <dl className="kpis">
          <div className="kpi emphasis">
            <dt className="label">{t(`tadj.${result.kind}`)}</dt>
            <dd className="value">{money(result.gross, documentCurrency(result))}</dd>
          </div>
          <RealizedKpi language={language} money={money} items={realizedItems(result)} />
        </dl>
        {interpret && (
          <Suspense fallback={null}>
            <ActionInterpretButton key={interpret.fingerprint} {...interpret} language={language} />
          </Suspense>
        )}
        {advance && <AdvanceFxSummary fx={advance} company={company} language={language} />}
        <ChangesTable t={t} money={money} result={result} />
        {result.creditLines.length > 0 && (
          <CreditLinesTable t={t} r={r} money={money} result={result} />
        )}
        {preview && <JournalPreviewTable t={t} money={money} lines={previewLines} />}
        <p className="tadj-links">
          {t("tadj.links")}: {result.links.join(", ")}
        </p>
      </section>
    </FastTab>
  );
}
