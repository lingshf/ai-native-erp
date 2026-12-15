import { render } from "@testing-library/react";
import type { AccrualStatus } from "@erp/core/contracts/accrual";
import { App } from "../../src/App.tsx";
import { accrualText } from "../../src/deferral/accruals/accrual-labels.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { company } from "../trade-orders-fixtures.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// FG32-B web support: the accruals tab of `/deferral-schedules` over stubbed accrual replies.

export const base = `/api/v1/companies/${company.code}/accruals`;
export const accrualId = "7b6a5c4d-3e2f-4a1b-9c8d-7e6f5a4b3c2d";
export const detailPath = `${base}/${accrualId}`;
export const fingerprint = "a".repeat(64);
export const pathOf = (url: string) => url.split("?")[0] ?? "";

const lines = (debit: string, credit: string, minor: number) => [
  { account: debit, name: "Debit", debitMinor: minor, creditMinor: 0 },
  { account: credit, name: "Credit", debitMinor: 0, creditMinor: minor },
];

/** Case 1: an accrued expense of 1,200.00 for 2026-01, reversed on 2026-02-01. */
export const summary = (status: AccrualStatus = "pending") => ({
  id: accrualId,
  kind: "expense" as const,
  name: "Utilities January",
  amountMinor: 120000,
  period: "2026-01",
  accrualDate: "2026-01-31",
  reversalDate: "2026-02-01",
  status,
  createdAt: "2026-01-31T00:00:00.000Z",
});

export const detail = (status: AccrualStatus = "pending") => ({
  ...summary(status),
  basis: "Meter reading 31 Jan",
  balanceAccount: "2241",
  plAccount: "6602",
  accrualEntryId: "entry-a",
  settlement:
    status === "pending"
      ? null
      : {
          outcome: status,
          entryId: "entry-r",
          date: status === "reversed" ? "2026-02-01" : "2026-01-31",
          originalId: "entry-a",
        },
});

/** The form's preview: paired (A and R) or pending (A, R once M+1 opens). */
export const preview = (path: "paired" | "pending", print = fingerprint) => ({
  status: "ok",
  preview: {
    path,
    accrualDate: "2026-01-31",
    reversalDate: "2026-02-01",
    accrual: { date: "2026-01-31", lines: lines("6602", "2241", 120000) },
    reversal:
      path === "paired" ? { date: "2026-02-01", lines: lines("2241", "6602", 120000) } : null,
    fingerprint: print,
  },
});

/** The R or V a pending accrual would get. */
export const settlePreview = (outcome: "reversed" | "voided", print = fingerprint) => ({
  date: outcome === "reversed" ? "2026-02-01" : "2026-01-31",
  lines: lines("2241", "6602", 120000),
  outcome,
  fingerprint: print,
});

export const receipt = (outcome: "reversed" | "voided") => ({
  accrualId,
  outcome,
  entryId: "entry-r",
  date: "2026-02-01",
});

/** A refusal as the service sends it: the reason (and field) in params. */
export const refused = (status: number, params: Record<string, string>) =>
  json(
    {
      code: status === 409 ? "CONFLICT" : "VALIDATION",
      messageKey: "error.invalid",
      params,
      fieldErrors: [],
      requestId: "3f0e9c55-6a43-4b2e-8f7a-0c1d2e3f4a5b",
      retryable: false,
    },
    status,
  );

/** The write reached the service but its answer never came back. */
export const lostResponse = () => Promise.reject(new TypeError("Failed to fetch"));

/** A reply the test sends when it chooses: `hold` hands out the pending answer. */
export function held() {
  let release: (reply: Response) => void = () => undefined;
  const reply = new Promise<Response>((resolve) => {
    release = resolve;
  });
  return { reply, release };
}

type Handler = Parameters<typeof stubFetch>[0];

/** Opens `/deferral-schedules` + `path`; `handler` answers the accrual routes. */
export function openPage(path: string, handler: Handler, language: Language, teaching = false) {
  window.localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme: "red", teaching }),
  );
  window.history.replaceState(null, "", `/#/deferral-schedules${path}`);
  const fetchMock = stubFetch(
    (url) =>
      url.startsWith("/api/v1/ai/status")
        ? json({ provider: "demo", modes: ["interpret"] })
        : undefined,
    handler,
    companiesOf(company),
  );
  render(<App />);
  return { t: accrualText(language), fetchMock };
}
