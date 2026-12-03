import { useEffect, useRef, useState } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import type { AiHandoffFor, AiHandoffPage } from "../ai-handoff.ts";
import { AiFillBars, useAiHandoff } from "../ai-fill.tsx";
import type { Draft } from "./order-draft.ts";
import type { OrderEntryState } from "./use-order-entry.ts";

type OrderLines = AiHandoffFor<"tradeOrders">["command"]["lines"];

/** AI-07 (D865): the form lines of an AI order or quote candidate; the line ids restart at L1. */
export const linesFromCommand = (lines: OrderLines): Draft["lines"] =>
  lines.map((line, index) => ({
    lineId: `L${index + 1}`,
    product: line.product,
    taxCode: line.taxCode ?? "",
    quantity: line.quantity,
    unitPrice: line.unitPrice,
    discountPercent: line.discountPercent,
  }));

/** AI-07 (D865): the order form draft of an AI candidate, numbered by the user (not the AI). */
export function draftFromCommand(
  command: AiHandoffFor<"tradeOrders">["command"],
  company: CompanyDto,
): Draft {
  return {
    orderId: "",
    side: command.side,
    party: command.party,
    currency: command.currency === company.currency ? "" : command.currency,
    orderDate: command.orderDate,
    priceIncludesTax: command.priceIncludesTax,
    rounding: command.rounding,
    lines: linesFromCommand(command.lines),
  };
}

type DraftFill<P extends AiHandoffPage> = {
  busy: boolean;
  dirty: boolean;
  /** The page's own unsaved-draft question, asked before replacing other input. */
  confirm: string;
  fill: (value: AiHandoffFor<P>) => void;
};

/**
 * AI-07 (D865): takes the hand-off into an order-like form (rules in ai-fill.tsx). The "filled by
 * AI" bar stays until the draft is no longer unsaved (saved or discarded).
 */
export function useAiDraftFill<P extends AiHandoffPage>(
  page: P,
  company: string,
  options: DraftFill<P>,
) {
  const [active, setActive] = useState(false);
  const wasDirty = useRef(options.dirty);
  const { notice } = useAiHandoff(page, company, {
    locked: () => options.busy,
    fill: (value) => {
      if (options.dirty && !window.confirm(options.confirm)) return null;
      options.fill(value);
      setActive(true);
      return crypto.randomUUID();
    },
  });
  useEffect(() => {
    if (wasDirty.current && !options.dirty) setActive(false);
    wasDirty.current = options.dirty;
  }, [options.dirty]);
  return { notice, aiFilled: active && options.dirty };
}

/** AI-07 (D865): fills a new unsaved order from the command bar. Loaded lazily (D837). */
export default function OrderAiFill(props: {
  entry: OrderEntryState;
  company: CompanyDto;
  confirm: string;
  language: Language;
}) {
  const { entry, company } = props;
  const { notice, aiFilled } = useAiDraftFill("tradeOrders", company.code, {
    busy: entry.busy,
    dirty: entry.dirty,
    confirm: props.confirm,
    fill: ({ command }) => {
      entry.setDraft(draftFromCommand(command, company));
      entry.setDirty(true);
      entry.setAiOrigin(true);
      entry.setPreview(null);
      entry.setFailure(null);
      entry.setSaved(null);
    },
  });
  return <AiFillBars notice={notice} aiFilled={aiFilled} language={props.language} />;
}
