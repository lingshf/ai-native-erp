import { useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TradeOrderPreviewDto } from "@erp/core/contracts/trade-documents";
import { type Guard, idleGuard } from "../trade-orders/order-model.ts";
import type { Failure } from "../trade-orders/order-draft.ts";
import { useTradeOptions } from "../trade-orders/use-order-entry.ts";
import { blankQuoteDraft } from "./quote-draft.ts";
import type { Quote } from "./quote-model.ts";

// Same focus rules as the order form: the saved notice after a save; the preview result after a
// preview, or the Preview button when it failed.
function useEntryFocus(saved: Quote | null) {
  const [previewFocus, setPreviewFocus] = useState<{ to: "result" | "button" } | null>(null);
  const savedNotice = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewResult = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (saved) savedNotice.current?.focus();
  }, [saved]);
  useLayoutEffect(() => {
    if (previewFocus)
      (previewFocus.to === "result" ? previewResult : previewButton).current?.focus();
  }, [previewFocus]);
  return { setPreviewFocus, savedNotice, previewButton, previewResult };
}

export function useQuoteEntryState(
  company: CompanyDto,
  businessDay: string,
  onGuard: (guard: Guard) => void,
) {
  const [draft, setDraft] = useState(() => blankQuoteDraft(businessDay));
  const [dirty, setDirty] = useState(false);
  // AI-10 (D870): the draft came from an AI hand-off; cleared when it is saved or discarded.
  const [aiOrigin, setAiOrigin] = useState(false);
  const [working, setWorking] = useState<"save" | "preview" | null>(null);
  const busy = working !== null;
  const [failure, setFailure] = useState<Failure | null>(null);
  const [saved, setSaved] = useState<Quote | null>(null);
  const [preview, setPreview] = useState<TradeOrderPreviewDto | null>(null);
  const focus = useEntryFocus(saved);
  const client = useQueryClient();
  const parties = useTradeOptions(company.code, "tradeParty");
  const products = useTradeOptions(company.code, "tradeProduct");
  const taxes = useTradeOptions(company.code, "taxCode");
  useLayoutEffect(() => onGuard({ busy, unsaved: dirty }), [onGuard, busy, dirty]);
  useLayoutEffect(() => () => onGuard(idleGuard), [onGuard]);
  return {
    businessDay,
    draft,
    setDraft,
    dirty,
    setDirty,
    aiOrigin,
    setAiOrigin,
    working,
    setWorking,
    busy,
    failure,
    setFailure,
    saved,
    setSaved,
    preview,
    setPreview,
    ...focus,
    client,
    parties,
    products,
    taxes,
  };
}
export type QuoteEntryState = ReturnType<typeof useQuoteEntryState>;
