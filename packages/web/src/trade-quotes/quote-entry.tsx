import { lazy, Suspense } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { MessageBar } from "../ui/components/index.tsx";
import type { Guard } from "../trade-orders/order-model.ts";
import { fieldErrors, fieldLabel } from "../trade-orders/order-entry-fields.tsx";
import { OrderCommandBar } from "../trade-orders/order-command-bar.tsx";
import { OrderErrorBar, OrderPreviewResult } from "../trade-orders/order-messages.tsx";
import {
  OrderOptionLists,
  OrderOptionsFailed,
  orderOptions,
} from "../trade-orders/order-option-lists.tsx";
import { OrderLinesTab } from "../trade-orders/order-lines-tab.tsx";
import type { CompanyMoney } from "../trade-money.ts";
import { useQuoteEntryState } from "./use-quote-entry.ts";
import { WithBusinessDay } from "./business-day.tsx";
import { bindQuoteCommands } from "./quote-entry-commands.ts";
import { QuoteGeneralTab } from "./quote-general-tab.tsx";
import type { QT, Quote } from "./quote-model.ts";

const QuoteAiFill = lazy(() => import("./quote-ai-fill.tsx"));

const quoteHeaderKeys = {
  quoteId: "tquo.quoteId",
  party: "tquo.customer",
  quoteDate: "tquo.quoteDate",
  validUntil: "tquo.validUntil",
} as const;

/** The quote's own header names; line and shared paths read as on the order form. */
const quoteFieldName = (t: QT) => (path: string) =>
  path in quoteHeaderKeys
    ? t(quoteHeaderKeys[path as keyof typeof quoteHeaderKeys])
    : fieldLabel(t, path);

type QuoteEntryProps = {
  company: CompanyDto;
  language: Preferences["language"];
  money: CompanyMoney;
  t: QT;
  onGuard: (guard: Guard) => void;
  onSaved: (quote: Quote) => void;
};

/** The new-quote form, dated by the server's business day once it has answered (D659). */
export function QuoteEntry(props: QuoteEntryProps) {
  return (
    <WithBusinessDay language={props.language}>
      {(businessDay) => <QuoteEntryForm {...props} businessDay={businessDay} />}
    </WithBusinessDay>
  );
}

function QuoteEntryForm({
  company,
  language,
  money,
  t,
  onGuard,
  onSaved,
  businessDay,
}: QuoteEntryProps & { businessDay: string }) {
  const entry = useQuoteEntryState(company, businessDay, onGuard);
  const commands = bindQuoteCommands({ ...entry, company, t, onSaved });
  const { draft, busy, failure, saved, preview } = entry;
  const options = orderOptions(entry, "AR");
  const errors = fieldErrors(failure, t);
  return (
    <form
      className="tord-entry"
      aria-label={t("tord.entry")}
      onSubmit={(event) => void commands.save(event)}
    >
      <OrderCommandBar
        t={t}
        working={entry.working}
        busy={busy}
        dirty={entry.dirty}
        previewed={preview !== null}
        previewButton={entry.previewButton}
        onPreview={commands.preview}
        onDiscard={commands.discard}
      />
      {failure && <OrderErrorBar t={t} failure={failure} fieldName={quoteFieldName(t)} />}
      {saved && (
        <div className="tord-saved" ref={entry.savedNotice} tabIndex={-1}>
          <MessageBar tone="success" role="status">
            <p>{t("tquo.saved", { quoteId: saved.quoteId })}</p>
          </MessageBar>
        </div>
      )}
      {preview && (
        <OrderPreviewResult t={t} preview={preview} money={money} result={entry.previewResult} />
      )}
      <Suspense fallback={null}>
        <QuoteAiFill
          entry={entry}
          company={company}
          confirm={t("tord.leaveConfirm")}
          language={language}
        />
      </Suspense>
      {options.failed && <OrderOptionsFailed t={t} />}
      <QuoteGeneralTab
        t={t}
        currency={company.currency}
        draft={draft}
        busy={busy}
        errors={errors}
        onEdit={commands.edit}
      />
      <OrderLinesTab
        t={t}
        draft={draft}
        busy={busy}
        preview={preview}
        money={money}
        errors={errors}
        commands={commands}
      />
      <OrderOptionLists options={options} />
    </form>
  );
}
