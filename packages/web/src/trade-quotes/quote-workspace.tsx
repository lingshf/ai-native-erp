import type { CompanyDto } from "@erp/core/contracts";
import type { Preferences } from "../ui/index.ts";
import { FastTab } from "../ui/components/index.tsx";
import { formatMinor } from "../reports-data.ts";
import type { Guard } from "../trade-orders/order-model.ts";
import type { QT } from "./quote-model.ts";
import { QuoteEntry } from "./quote-entry.tsx";
import { QuoteList } from "./quote-list.tsx";
import { QuoteView } from "./quote-view.tsx";

type QuoteWorkspaceProps = {
  company: CompanyDto;
  language: Preferences["language"];
  t: QT;
  /** The quote named in the address, shown read-only; null when none is open. */
  openQuote: string | null;
  onOpen: (quoteId: string | null) => void;
  onGuard: (guard: Guard) => void;
};

export function QuoteWorkspace(props: QuoteWorkspaceProps) {
  const { company, language, t, openQuote, onOpen, onGuard } = props;
  const money = (value: number) => formatMinor(value, language, company.scale);
  return (
    <>
      <QuoteEntry
        company={company}
        language={language}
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
            money={money}
            t={t}
            onClose={() => onOpen(null)}
          />
        </FastTab>
      )}
      <QuoteList company={company} language={language} money={money} t={t} onOpen={onOpen} />
    </>
  );
}
