import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Preferences } from "../ui/index.ts";
import { FastTab } from "../ui/components/index.tsx";
import { useTradeMoney } from "../trade-money.ts";
import { CurrencyScaleFailure } from "../fx/currency-scale-failure.tsx";
import type { Guard } from "../trade-orders/order-model.ts";
import type { QT } from "./quote-model.ts";
import { QuoteEntry } from "./quote-entry.tsx";
import { QuoteList } from "./quote-list.tsx";
import { QuoteView } from "./quote-view.tsx";

type QuoteWorkspaceProps = {
  company: CompanyDto;
  language: Preferences["language"];
  teaching: boolean;
  t: QT;
  /** The quote named in the address, shown read-only; null when none is open. */
  openQuote: string | null;
  onOpen: (quoteId: string | null) => void;
  onGuard: (guard: Guard) => void;
};

export function QuoteWorkspace(props: QuoteWorkspaceProps) {
  const { company, language, teaching, t, openQuote, onOpen, onGuard } = props;
  const tradeMoney = useTradeMoney(company, language);
  const { money } = tradeMoney;
  return (
    <>
      <CurrencyScaleFailure money={tradeMoney} language={language} />
      <QuoteEntry
        company={company}
        language={language}
        money={money}
        t={t}
        onGuard={onGuard}
        onSaved={(quote) => onOpen(quote.quoteId)}
      />
      {openQuote && (
        <FastTab
          id="tquo-open"
          title={t("tquo.detail", { quoteId: openQuote })}
          summary={openQuote}
        >
          <QuoteView
            key={openQuote}
            company={company}
            quoteId={openQuote}
            language={language}
            teaching={teaching}
            money={money}
            t={t}
            onClose={() => onOpen(null)}
          />
        </FastTab>
      )}
      <QuoteList
        company={company}
        language={language}
        teaching={teaching}
        money={money}
        t={t}
        onOpen={onOpen}
      />
    </>
  );
}
