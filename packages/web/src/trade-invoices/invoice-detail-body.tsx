import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeInvoiceDetailDto } from "@erp/core/contracts/trade-documents";
import type { Preferences } from "../ui/index.ts";
import { TeachingTip } from "../ui/components/index.tsx";
import { useCurrencyReads, useTradeMoney } from "../trade-money.ts";
import { CurrencyScaleFailure } from "../fx/currency-scale-failure.tsx";
import { useFxEntry } from "../trade-fx/fx-lazy.tsx";
import type { InvoiceDetailT } from "./invoice-detail-text.ts";
import { InvoiceDetailFacts } from "./invoice-detail-facts.tsx";
import { InvoiceDetailLines } from "./invoice-detail-lines.tsx";
import { InvoiceDetailAmounts } from "./invoice-detail-amounts.tsx";
import { InvoiceDetailActions, InvoiceDetailSettlements } from "./invoice-detail-history.tsx";

/** The loaded invoice: teaching tip, header facts, lines, amounts, settlements, then actions. */
export function InvoiceDetailBody({
  value,
  company,
  preferences,
  t,
}: {
  value: TradeInvoiceDetailDto;
  company: CompanyDto;
  preferences: Preferences;
  t: InvoiceDetailT;
}) {
  const { document: invoice } = value;
  const { language } = preferences;
  useCurrencyReads(company, [invoice.currency]);
  const tradeMoney = useTradeMoney(company, language);
  const money = (minor: number) => tradeMoney.money(minor, invoice.currency);
  // FX-08a amounts appear once the FX chunk (D830) has loaded; a company-currency invoice never loads it.
  const fxEntry = useFxEntry(Boolean(invoice.fx));
  return (
    <div className="tinv-detail-body">
      <TeachingTip teaching={preferences.teaching} title={t("master.teachingTitle")}>
        {t("tinv.detail.teachingPosting")} {invoice.journalId}
        <br />
        {t("tinv.detail.teachingControl")} {invoice.controlAccount}
        <br />
        {t("tinv.detail.teachingSettle")}
      </TeachingTip>
      <CurrencyScaleFailure money={tradeMoney} language={language} />
      <InvoiceDetailFacts invoice={invoice} fxEntry={fxEntry} language={language} t={t} />
      <InvoiceDetailLines
        invoice={invoice}
        company={company}
        fxEntry={fxEntry}
        money={money}
        language={language}
        t={t}
      />
      <InvoiceDetailAmounts
        value={value}
        company={company}
        money={money}
        language={language}
        t={t}
      />
      <InvoiceDetailSettlements value={value} money={money} t={t} />
      <InvoiceDetailActions value={value} money={money} t={t} />
    </div>
  );
}
