import { render } from "@testing-library/react";
import type { BankStatementStatus } from "@erp/core/contracts/bank-statement";
import { afterAll, beforeAll } from "vitest";
import { App } from "../../src/App.tsx";
import type { DetailLine } from "../../src/bank-statement/bank-api.ts";
import { bankText } from "../../src/bank-statement/bank-labels.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { company } from "../trade-orders-fixtures.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// FG26-A web support: the `/bank-statements` page over stubbed bank account and statement replies.

export const base = `/api/v1/companies/${company.code}`;
export const accountId = "6f1c2b9e-1d2a-4c3b-9e8f-7a6b5c4d3e2f";
export const statementId = "0b7d4e1a-5c6f-4a8b-9c0d-1e2f3a4b5c6d";
export const fingerprint = "a".repeat(64);
export const account = {
  id: accountId,
  accountCode: "1002",
  name: "Main bank",
  createdAt: "2026-03-01T00:00:00.000Z",
};

export const line = (lineNo: number, amount = "100.00") => ({
  lineNo,
  date: "2026-03-05",
  amount,
  reference: `R${lineNo}`,
  description: "",
  bankRef: `B${lineNo}`,
});

export const summary = (status: BankStatementStatus = "open") => ({
  id: statementId,
  bankAccount: accountId,
  number: "2026-03",
  startDate: "2026-03-01",
  endDate: "2026-03-31",
  opening: "1000.00",
  closing: "1100.00",
  lineCount: 1,
  status,
  replacesNumber: null,
  createdAt: "2026-04-01T00:00:00.000Z",
});

/** A detail line as FG26-B reads it: no match yet, auto-match would find none. */
export const detailLine = (lineNo: number, amount = "100.00"): DetailLine => ({
  ...line(lineNo, amount),
  status: "noCandidate",
  match: null,
  adjustments: [],
});

export const detail = (status: BankStatementStatus = "open", lines = [detailLine(1)]) => ({
  ...summary(status),
  page: 1,
  pageCount: 1,
  lines,
  invalidatedLines: [],
});

/** A refusal as the service sends it: `code` with the bank reason (and field / line) in params. */
export const refused = (status: number, code: string, params: Record<string, string> = {}) =>
  json(
    {
      code,
      messageKey: "error.invalid",
      params,
      fieldErrors: [],
      requestId: "3f0e9c55-6a43-4b2e-8f7a-0c1d2e3f4a5b",
      retryable: false,
    },
    status,
  );

type Handler = Parameters<typeof stubFetch>[0];

/** Opens `/bank-statements` + `path`; `handler` answers the bank routes, the rest is the shell's. */
export function openPage(
  path: string,
  handler: Handler,
  language: Language = "en",
  teaching = false,
) {
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching }),
  );
  window.history.replaceState(null, "", `/#/bank-statements${path}`);
  const fetchMock = stubFetch(
    (url) =>
      url.startsWith("/api/v1/ai/status")
        ? json({ provider: "demo", modes: ["interpret"] })
        : undefined,
    handler,
    companiesOf(company),
  );
  render(<App />);
  return { t: bankText(language), fetchMock };
}

/** The path of a request, without its query. */
export const pathOf = (url: string) => url.split("?")[0] ?? "";

/** jsdom lacks modal dialogs; [Choose entry] only needs `open` to follow showModal / close. */
export function stubModalDialogs() {
  const { showModal, close } = HTMLDialogElement.prototype;
  const setOpen = (open: boolean) =>
    function (this: HTMLDialogElement) {
      this.open = open;
    };
  beforeAll(() =>
    Object.assign(HTMLDialogElement.prototype, { showModal: setOpen(true), close: setOpen(false) }),
  );
  afterAll(() => Object.assign(HTMLDialogElement.prototype, { showModal, close }));
}
