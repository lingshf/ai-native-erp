import { Fragment, lazy, Suspense } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoicePreviewDto } from "@erp/core/contracts/trade-documents";
import type { Preferences } from "../ui/index.ts";
import { formatMinor } from "../reports-data.ts";
import { useCurrencyReads, useTradeMoney } from "../trade-money.ts";
import { MessageBar, TeachingTip } from "../ui/components/index.tsx";
import type { Failure, Guard, T } from "./invoice-model.ts";
import { bindInvoiceCommands } from "./invoice-entry-commands.ts";
import { invoiceEntryContext } from "./invoice-entry-context.ts";
import { InvoiceCommandBar } from "./invoice-command-bar.tsx";
import { InvoiceErrorBar, InvoiceReceiptBar, OrderIntakeBar } from "./invoice-messages.tsx";
import { InvoiceGeneralTab } from "./invoice-general-tab.tsx";
import { InvoiceLinesTab } from "./invoice-lines-tab.tsx";
import { InvoicePreviewTab } from "./invoice-preview-tab.tsx";
import { useAddLineShortcut, useInvoiceEntryState, useOrderIntake } from "./use-invoice-entry.ts";

const InvoiceAiFill = lazy(() => import("./invoice-ai-fill.tsx"));

// Teaching lines for stock invoices (design §8): the posting effect, and why dates cannot go back.
const kindTeaching = {
  receipt: "tinv.inventory.teachingReceipt",
  issue: "tinv.inventory.teachingIssue",
} as const;
function inventoryTeaching(preview: TradeInvoicePreviewDto | null, error: Failure | null) {
  const kind = preview?.inventory.lines[0]?.kind;
  const keys = kind ? [kindTeaching[kind]] : [];
  return error?.inventory?.reason === "INVENTORY_DATE_ORDER"
    ? [...keys, "tinv.inventory.teachingDateOrder" as const]
    : keys;
}

type InvoiceEntryProps = {
  company: CompanyDto;
  preferences: Preferences;
  t: T;
  onGuard: (guard: Guard) => void;
  intake: string | null;
  onIntake: (done: null) => void;
};

export function InvoiceEntry(props: InvoiceEntryProps) {
  const { company, preferences, t, onGuard, intake, onIntake } = props;
  const entry = invoiceEntryContext(useInvoiceEntryState(company, onGuard), company, t);
  const { draft, dirty, preview, pending, busy, error, retry, receipt, fromOrder } = entry;
  const { firstField, stale, locked } = entry;
  const commands = bindInvoiceCommands(entry);
  useOrderIntake(fromOrder, intake, onIntake, commands.fillFromOrder);
  useAddLineShortcut(locked, commands.addLine);
  const { language } = preferences;
  // Document amounts in the draft's (or posted invoice's) currency; journal and stock values are
  // always in the accounting currency (FX-08b).
  const currency = draft.currency || company.currency;
  const posted = receipt?.fx?.rate.currency ?? company.currency;
  useCurrencyReads(company, [currency, posted]);
  const trade = useTradeMoney(company, language).money;
  const money = (value: number) => trade(value, currency);
  const ledger = (value: number) => formatMinor(value, language, company.scale);

  return (
    <form
      className="tinv-entry"
      aria-label={t("tinv.entry")}
      onSubmit={(event) => void commands.runPreview(event)}
    >
      <InvoiceCommandBar
        t={t}
        busy={busy}
        dirty={dirty}
        locked={locked}
        previewed={preview !== null}
        stale={stale}
        onConfirm={commands.confirm}
        onDiscard={commands.discard}
      />
      {error && (
        <InvoiceErrorBar
          t={t}
          error={error}
          retry={retry}
          pending={pending}
          busy={busy}
          onRetry={commands.post}
          company={company.code}
          language={language}
        />
      )}
      {receipt && (
        <InvoiceReceiptBar
          t={t}
          receipt={receipt}
          money={(value) => trade(value, posted)}
          ledger={ledger}
          language={language}
        />
      )}
      <Suspense fallback={null}>
        <InvoiceAiFill entry={entry} language={language} />
      </Suspense>
      {fromOrder && (
        <OrderIntakeBar t={t} fromOrder={fromOrder} busy={busy} onRetry={commands.fillFromOrder} />
      )}
      {stale && (
        <MessageBar tone="warning" role="alert">
          {t("tinv.stale")}
        </MessageBar>
      )}
      <TeachingTip teaching={preferences.teaching} title={t("master.teachingTitle")}>
        {t("tinv.teaching")}
        {fromOrder?.status === "loaded" && (
          <>
            <br />
            {t("tinv.fromOrder.teaching")}
          </>
        )}
        {inventoryTeaching(preview?.value ?? null, error).map((key) => (
          <Fragment key={key}>
            <br />
            {t(key)}
          </Fragment>
        ))}
      </TeachingTip>
      <InvoiceGeneralTab
        t={t}
        company={company}
        language={language}
        rate={stale ? null : preview?.value.fx?.rate}
        draft={draft}
        locked={locked}
        firstField={firstField}
        onEdit={commands.edit}
        onCurrency={commands.changeCurrency}
      />
      <InvoiceLinesTab
        t={t}
        draft={draft}
        locked={locked}
        onEdit={commands.edit}
        onAddLine={commands.addLine}
        onEditLine={commands.editLine}
        onRemoveLine={commands.removeLine}
      />
      {preview && (
        <InvoicePreviewTab
          t={t}
          preview={preview.value}
          money={money}
          ledger={ledger}
          company={company}
          language={language}
        />
      )}
    </form>
  );
}
