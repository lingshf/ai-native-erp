import { useEffect, useRef, type KeyboardEvent, type ReactNode, lazy, Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import {
  tradeInvoiceDetailSchema,
  type TradeInvoiceDetailDto,
} from "@erp/core/contracts/trade-documents";
import { label, type LabelKey, type Preferences } from "./ui/index.ts";
import {
  detailLabel,
  isDetailKey,
  type TradeInvoiceDetailKey,
} from "./ui/trade-invoice-detail-labels.ts";
import { masterRequest, MasterDataFailure } from "./master-data-client.ts";
import { useCurrencyReads, useTradeMoney } from "./trade-money.ts";
import { CurrencyScaleFailure } from "./fx/currency-scale-failure.tsx";
import { InvoiceFxSummary, useFxEntry } from "./trade-fx/fx-lazy.tsx";
import { Badge, MessageBar, TeachingTip } from "./ui/components/index.tsx";
import { openItemTone, poMatchTone } from "./trade-invoice-status.ts";
import { formatDecimal } from "./decimal-format.ts";

const AiDrafted = lazy(() => import("./ai-drafted.tsx"));

type Key = Exclude<LabelKey, "shell.httpError"> | TradeInvoiceDetailKey;
type T = (key: Key) => string;

/** Query key of one invoice's detail; every open fetches it again (staleTime 0, gcTime 0). */
export const invoiceDetailKey = (company: string, documentId: string) =>
  ["trade-invoice", company, documentId] as const;

const focusable =
  "button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex='0']";
// Same lowercase UUIDv4 rule as packages/infra/src/http/trade-document-http.ts: others cannot exist.
const documentIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

// TINV-06: read-only modal in the same shape as Journals.tsx `Modal` (showModal, focus on open,
// Esc / cancel closes, Tab cycles inside), written here so the invoice page does not import
// Journals.tsx or journals.css. It never touches the address, history or the leave guard.
export function TradeInvoiceDetail({
  company,
  documentId,
  externalNo,
  preferences,
  close,
}: {
  company: CompanyDto;
  documentId: string;
  // Unknown for a deep link to an invoice that is not in the loaded rows (TINV-07).
  externalNo: string | undefined;
  preferences: Preferences;
  close: () => void;
}) {
  const t: T = (key) =>
    isDetailKey(key) ? detailLabel(preferences.language, key) : label(preferences.language, key);
  const ref = useRef<HTMLDialogElement>(null);
  // A malformed id from the address is reported as not found without a request.
  const wellFormed = documentIdPattern.test(documentId);
  const detail = useQuery({
    queryKey: invoiceDetailKey(company.code, documentId),
    staleTime: 0,
    gcTime: 0,
    enabled: wellFormed,
    queryFn: ({ signal }) =>
      masterRequest(
        `/api/v1/trade/invoices/${encodeURIComponent(documentId)}?company=${encodeURIComponent(company.code)}`,
        tradeInvoiceDetailSchema,
        { signal },
      ),
  });
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.focus();
    return () => dialog.close();
  }, []);
  const keyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
    if (event.key !== "Tab") return;
    const nodes = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(focusable));
    const first = nodes[0];
    const last = nodes.at(-1);
    if (!first) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === ref.current)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && (active === last || active === ref.current)) {
      event.preventDefault();
      first.focus();
    }
  };
  const number = externalNo ?? (detail.isSuccess ? detail.data.document.externalNo : undefined);
  const title =
    number === undefined ? t("tinv.detail.title") : `${t("tinv.detail.title")} · ${number}`;
  const notFound =
    !wellFormed || (detail.error instanceof MasterDataFailure && detail.error.status === 404);
  const code = detail.error instanceof MasterDataFailure ? detail.error.detail?.code : undefined;
  return (
    <dialog
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      ref={ref}
      className="tinv-detail"
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onKeyDown={keyDown}
    >
      <header className="tinv-detail-head">
        <h3>{title}</h3>
        {detail.data?.aiFilled && (
          <Suspense fallback={null}>
            <AiDrafted language={preferences.language} />
          </Suspense>
        )}
        <button type="button" className="btn btn-secondary" onClick={close}>
          {t("tinv.detail.close")}
        </button>
      </header>
      {wellFormed && detail.isPending && <p role="status">{t("tinv.detail.loading")}</p>}
      {(detail.isError || !wellFormed) && (
        <MessageBar tone="danger" role="alert">
          <p>
            {t(notFound ? "tinv.detail.notFound" : "tinv.detail.error")}
            {!notFound && code ? ` (${code})` : ""}
          </p>
          {!notFound && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void detail.refetch()}
            >
              {t("master.retry")}
            </button>
          )}
        </MessageBar>
      )}
      {detail.isSuccess && (
        <DetailBody value={detail.data} company={company} preferences={preferences} t={t} />
      )}
    </dialog>
  );
}

function DetailBody({
  value,
  company,
  preferences,
  t,
}: {
  value: TradeInvoiceDetailDto;
  company: CompanyDto;
  preferences: Preferences;
  t: T;
}) {
  const { document: invoice, openItem } = value;
  const { fx } = invoice;
  useCurrencyReads(company, [invoice.currency]);
  const tradeMoney = useTradeMoney(company, preferences.language);
  const money = (minor: number) => tradeMoney.money(minor, invoice.currency);
  // FX-08a amounts appear once the FX chunk (D830) has loaded; a company-currency invoice never loads it.
  const fxEntry = useFxEntry(Boolean(fx));
  const accounting = fxEntry?.accountingMoney(company, preferences.language);
  const day = (iso: string) => iso.slice(0, 10);
  const settlements = value.settlements
    .flatMap((settlement) => {
      const allocation = settlement.allocations.find((item) => item.itemId === openItem.itemId);
      return allocation ? [{ settlement, allocation }] : [];
    })
    .sort((a, b) => a.settlement.postedAt.localeCompare(b.settlement.postedAt));
  const actions = [...value.actions].sort((a, b) =>
    a.receipt.postedAt.localeCompare(b.receipt.postedAt),
  );
  const decimal = (value: string) => formatDecimal(value, preferences.language);
  const facts: [Key, ReactNode][] = [
    ["tinv.side", t(`trade.${invoice.side}`)],
    ["tinv.party", invoice.party],
    ["tinv.externalInvoice", invoice.externalNo],
    ["tinv.accountingDate", invoice.accountingDate],
    ["tinv.documentDate", invoice.documentDate],
    ["tinv.taxDate", invoice.taxDate],
    ["tinv.dueDate", invoice.dueDate],
    [
      "tinv.detail.currency",
      fx && fxEntry
        ? `${invoice.currency} · ${fxEntry.rateLine(preferences.language, fx.rate)}`
        : invoice.currency,
    ],
    ["tinv.controlAccount", invoice.controlAccount],
    [
      "tinv.poMatch",
      <Badge key="poMatch" tone={poMatchTone[invoice.poMatch]}>
        {t(`tinv.${invoice.poMatch}`)}
      </Badge>,
    ],
    ...(invoice.exceptionReason
      ? [["tinv.exceptionReason", invoice.exceptionReason] as [Key, ReactNode]]
      : []),
    ["tinv.sourceOrder", invoice.orderId ?? t("tinv.noSourceOrder")],
  ];
  const lineHeaders = [
    "tinv.detail.lineNo",
    "tinv.product",
    "tinv.quantity",
    "tinv.unitPrice",
    "tinv.discountPercent",
    "tinv.net",
    "tinv.tax",
    "tinv.gross",
    "tinv.detail.matchStatus",
  ] as const;
  return (
    <div className="tinv-detail-body">
      <TeachingTip teaching={preferences.teaching} title={t("master.teachingTitle")}>
        {t("tinv.detail.teachingPosting")} {invoice.journalId}
        <br />
        {t("tinv.detail.teachingControl")} {invoice.controlAccount}
        <br />
        {t("tinv.detail.teachingSettle")}
      </TeachingTip>
      <CurrencyScaleFailure money={tradeMoney} language={preferences.language} />
      <section aria-label={t("tinv.detail.header")}>
        <h4>{t("tinv.detail.header")}</h4>
        <dl className="tinv-facts">
          {facts.map(([key, text]) => (
            <div key={key}>
              <dt>{t(key)}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      {/* A Tab stop so the lines can be scrolled sideways with the keyboard at narrow widths. */}
      <section
        className="grid-wrap tinv-detail-lines"
        aria-label={t("tinv.lines")}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Named scroll regions must stay keyboard-focusable.
        tabIndex={0}
      >
        <table className="grid" aria-label={t("tinv.lines")}>
          <caption>{t("tinv.lines")}</caption>
          <thead>
            <tr>
              {lineHeaders.map((key) => (
                <th key={key} scope="col">
                  {t(key)}
                </th>
              ))}
              {fx && fxEntry && (
                <th scope="col">{fxEntry.fxLabel(preferences.language, "tfx.accounting")}</th>
              )}
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line) => (
              <tr key={line.lineId}>
                <td>{line.lineNo}</td>
                <td>{line.product}</td>
                <td>{decimal(line.quantity)}</td>
                <td>{decimal(line.unitPrice)}</td>
                <td>{decimal(line.discountPercent)}</td>
                <td>{money(line.net)}</td>
                <td>{money(line.tax)}</td>
                <td>{money(line.gross)}</td>
                <td>
                  <Badge tone={poMatchTone[line.matchStatus]}>
                    {t(`tinv.${line.matchStatus}`)}
                  </Badge>
                </td>
                {fx && fxEntry && accounting && (
                  <td>{fxEntry.lineAccountingGross(fx, line.lineNo, accounting)}</td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className="tinv-split">
        <section aria-label={t("tinv.detail.totals")}>
          <h4>{t("tinv.detail.totals")}</h4>
          <dl className="tinv-facts tinv-totals">
            <div>
              <dt>{t("tinv.net")}</dt>
              <dd>{money(invoice.net)}</dd>
            </div>
            <div>
              <dt>{t("tinv.tax")}</dt>
              <dd>{money(invoice.tax)}</dd>
            </div>
            <div>
              <dt>{t("tinv.gross")}</dt>
              <dd>{money(invoice.gross)}</dd>
            </div>
          </dl>
        </section>
        {fx && <InvoiceFxSummary fx={fx} company={company} language={preferences.language} t={t} />}
        <section aria-label={t("tinv.detail.openItem")}>
          <h4>{t("tinv.detail.openItem")}</h4>
          <dl className="tinv-facts">
            <div>
              <dt>{t("tadj.status")}</dt>
              <dd>
                <Badge tone={openItemTone[openItem.status]}>{t(`tadj.${openItem.status}`)}</Badge>
              </dd>
            </div>
            <div>
              <dt>{t("tinv.detail.remaining")}</dt>
              <dd>{money(openItem.remainingGross)}</dd>
            </div>
          </dl>
        </section>
      </div>
      <section aria-label={t("tinv.detail.settlements")}>
        <h4>{t("tinv.detail.settlements")}</h4>
        {settlements.length === 0 ? (
          <p className="empty-state">{t("tinv.detail.noSettlements")}</p>
        ) : (
          <div className="grid-wrap">
            <table
              className="grid tinv-detail-settlements"
              aria-label={t("tinv.detail.settlements")}
            >
              <thead>
                <tr>
                  <th scope="col">{t("tinv.detail.date")}</th>
                  <th scope="col">{t("tinv.detail.sourceRef")}</th>
                  <th scope="col">{t("tinv.gross")}</th>
                  <th scope="col">{t("tinv.detail.cash")}</th>
                  <th scope="col">{t("tinv.detail.discount")}</th>
                </tr>
              </thead>
              <tbody>
                {settlements.map(({ settlement, allocation }) => (
                  <tr key={settlement.paymentId}>
                    <td>{day(settlement.postedAt)}</td>
                    <td>{settlement.sourceRef}</td>
                    <td>{money(allocation.gross)}</td>
                    <td>{money(allocation.cash)}</td>
                    <td>{money(allocation.discount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <section aria-label={t("tinv.detail.actions")}>
        <h4>{t("tinv.detail.actions")}</h4>
        {actions.length === 0 ? (
          <p className="empty-state">{t("tinv.detail.noActions")}</p>
        ) : (
          <div className="grid-wrap">
            <table className="grid tinv-detail-actions" aria-label={t("tinv.detail.actions")}>
              <thead>
                <tr>
                  <th scope="col">{t("tinv.detail.date")}</th>
                  <th scope="col">{t("tadj.kind")}</th>
                  <th scope="col">{t("tinv.detail.amount")}</th>
                  <th scope="col">{t("tinv.detail.sourceRef")}</th>
                </tr>
              </thead>
              <tbody>
                {actions.map(({ receipt }) => (
                  <tr key={receipt.actionId}>
                    <td>{day(receipt.postedAt)}</td>
                    <td>{t(`tadj.${receipt.kind}`)}</td>
                    <td>{money(receipt.gross)}</td>
                    <td>{receipt.sourceRef}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
