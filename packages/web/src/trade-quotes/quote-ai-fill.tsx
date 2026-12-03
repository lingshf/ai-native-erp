import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { AiFillBars } from "../ai-fill.tsx";
import { linesFromCommand, useAiDraftFill } from "../trade-orders/order-ai-fill.tsx";
import { blankQuoteDraft } from "./quote-draft.ts";
import type { QuoteEntryState } from "./use-quote-entry.ts";

/** AI-07 (D865): fills a new unsaved quote from the command bar. Loaded lazily (D837). */
export default function QuoteAiFill(props: {
  entry: QuoteEntryState;
  company: CompanyDto;
  confirm: string;
  language: Language;
}) {
  const { entry } = props;
  const { notice, aiFilled } = useAiDraftFill("tradeQuotes", props.company.code, {
    busy: entry.busy,
    dirty: entry.dirty,
    confirm: props.confirm,
    fill: ({ command }) => {
      entry.setDraft({
        ...blankQuoteDraft(entry.businessDay),
        party: command.party,
        quoteDate: command.quoteDate,
        validUntil: command.validUntil,
        priceIncludesTax: command.priceIncludesTax,
        rounding: command.rounding,
        lines: linesFromCommand(command.lines),
      });
      entry.setDirty(true);
      entry.setAiOrigin(true);
      entry.setPreview(null);
      entry.setFailure(null);
      entry.setSaved(null);
    },
  });
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={props.language} />;
}
