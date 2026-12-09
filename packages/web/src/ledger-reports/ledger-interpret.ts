import { useEffect } from "react";
import type { LedgerDto } from "@erp/core/contracts/reports";
import type { InterpretTarget } from "../ai-interpret/use-interpret.ts";

/**
 * AI-25 (D1088 ④): the ledger snapshot on screen — a successful first page that is neither
 * reloading nor in conflict. Company, month, account, stage and both snapshot numbers come from the
 * page itself; the dimension filter from the query that read it.
 */
export type RenderedLedger = {
  company: string;
  month: string;
  account: string;
  stage: LedgerDto["stage"];
  dimension: string | null;
  value: string | null;
  watermark: number;
  accountRevision: number;
};

export const ledgerInterpretWords = {
  zh: "解读这个科目的明细",
  en: "Explain this account's ledger",
} as const;

/** Reports what LedgerGrid shows, or null while nothing settled is shown or after it unmounts. */
export function useRenderedLedger(
  first: LedgerDto | undefined,
  filters: URLSearchParams,
  onRendered: (rendered: RenderedLedger | null) => void,
) {
  const shown: RenderedLedger | null = first
    ? {
        company: first.company,
        month: first.month,
        account: first.account,
        stage: first.stage,
        dimension: filters.get("dimension"),
        value: filters.get("value"),
        watermark: first.watermark,
        accountRevision: first.accountRevision,
      }
    : null;
  const key = shown && JSON.stringify(shown);
  useEffect(() => {
    onRendered(key ? (JSON.parse(key) as RenderedLedger) : null);
    return () => onRendered(null);
  }, [key, onRendered]);
}

/**
 * The ✦ target, only when the rendered snapshot is exactly the one the URL names: a deep link still
 * loading or failed, a filter change reloading, or a conflict all leave it null.
 */
/** What the address bar asks for; the snapshot must match it. */
export type LedgerUrl = {
  company: string;
  month: string;
  account: string;
  stage: string;
  params: URLSearchParams;
};

export function ledgerInterpretTarget(
  rendered: RenderedLedger | null,
  url: LedgerUrl,
): InterpretTarget | null {
  const { params } = url;
  if (
    !rendered ||
    rendered.company !== url.company ||
    rendered.month !== url.month ||
    rendered.account !== url.account ||
    rendered.stage !== url.stage ||
    rendered.dimension !== params.get("dimension") ||
    rendered.value !== params.get("value") ||
    String(rendered.watermark) !== params.get("watermark") ||
    String(rendered.accountRevision) !== params.get("accountRevision")
  )
    return null;
  const { account, stage, dimension, value, watermark, accountRevision } = rendered;
  const filter = dimension === null ? {} : { dimension, value: value ?? "" };
  return {
    company: rendered.company,
    month: rendered.month,
    scope: { kind: "ledgerAccount", account, stage, ...filter, watermark, accountRevision },
  };
}
