import { render } from "@testing-library/react";
import { App } from "../../src/App.tsx";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// AI-25 (D1088): the ledger page's fake API for ledger-reports-interpret.test.tsx.
export const answer = "演示解读：合成回答";
export const company = {
  code: "DEFAULT",
  name: "Synthetic",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "annual" as const,
  revision: 1,
};
export const pinned =
  "company=DEFAULT&month=2026-01&stage=unadjusted&account=1000&watermark=7&accountRevision=3";

/** A one-row ledger page at the given snapshot numbers. */
export const ledgerPage = (watermark = 7, accountRevision = 3) => ({
  ...{ company: "DEFAULT", month: "2026-01", account: "1000", currency: "CNY", scale: 2 },
  ...{ stage: "unadjusted", opening: 0, debit: 12000, credit: 0, closing: 12000, total: 1 },
  ...{ watermark, accountRevision, nextCursor: null },
  items: [
    {
      ...{ entryId: "00000000-0000-4000-8000-000000000001", lineNo: 1, date: "2026-01-05" },
      ...{ sourceRef: "manual", memo: "Cash", debit: 12000, credit: 0, dimensions: {} },
      balance: 12000,
    },
  ],
});
export const conflictBody = () =>
  json(
    {
      ...{ code: "CONFLICT", messageKey: "api.error.conflict", params: {}, fieldErrors: [] },
      ...{ requestId: "00000000-0000-4000-8000-000000000099", retryable: false },
    },
    409,
  );

export type LedgerApi = {
  /** The ledger read; undefined never answers. */
  ledger: (query: URLSearchParams) => Response | Promise<Response> | undefined;
  /** The interpret reply; a demo answer by default. */
  interpret?: () => Response;
};

/** Opens the ledger at `query` with the given preferences; returns the interpret bodies sent. */
export function openLedger(query: string, api: LedgerApi, language: Language = "zh") {
  const theme = language === "en" ? "green" : "red";
  const teaching = language === "en";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/ledger?${query}`);
  const sent: unknown[] = [];
  const handler = (url: string, init?: RequestInit) => {
    const [path, search] = url.split("?");
    if (path === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (path === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return api.interpret?.() ?? json({ status: "answer", text: answer });
    }
    if (path === "/api/v1/periods")
      return json({ items: [{ month: "2026-01", status: "open", revision: 1 }], nextCursor: null });
    if (path === "/api/v1/ledger")
      return api.ledger(new URLSearchParams(search)) ?? new Promise<Response>(() => {});
    return undefined;
  };
  const fetchMock = stubFetch(handler, companiesOf(company));
  render(<App />);
  return { sent, fetchMock };
}
