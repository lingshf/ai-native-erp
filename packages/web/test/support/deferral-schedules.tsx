import { render } from "@testing-library/react";
import type { DeferralPeriodState } from "@erp/core/contracts/deferral-schedule";
import { App } from "../../src/App.tsx";
import { deferralText } from "../../src/deferral/deferral-labels.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { company } from "../trade-orders-fixtures.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// FG32-A web support: the `/deferral-schedules` page over stubbed schedule replies.

export const base = `/api/v1/companies/${company.code}/deferral-schedules`;
export const scheduleId = "4d2c1b0a-9e8f-4a7b-8c6d-5e4f3a2b1c0d";
export const fingerprint = "b".repeat(64);

/** Case 1 of §3: 1,000.00 over 2026-01 … 2026-03, monthly-even. */
const amounts = [33334, 33333, 33333];
const months = ["2026-01", "2026-02", "2026-03"];
export const comparison = { monthly: amounts, daily: [34445, 31111, 34444] };

export const period = (seq: number, state: DeferralPeriodState) => ({
  period: months[seq - 1] ?? "2026-01",
  days: 0,
  amountMinor: amounts[seq - 1] ?? 0,
  seq,
  state,
  entryId: state === "posted" ? `entry-${seq}` : null,
  postCount: state === "posted" ? 1 : 0,
  reversalEntryIds: [],
});

/** The list row of the schedule: the summary fields only (the page schema is strict). */
export const summary = (
  overrides: { nextPeriod?: string | null; sourceStatus?: "valid" | "reversed" } = {},
) => ({
  id: scheduleId,
  kind: "prepaid" as const,
  method: "monthly" as const,
  name: "Office rent Q1",
  totalMinor: 100000,
  startDate: "2026-01-01",
  endDate: "2026-03-31",
  periodCount: 3,
  postedMinor: 0,
  remainingMinor: 100000,
  nextPeriod: "2026-01",
  sourceStatus: "valid" as const,
  createdAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

export const detail = (
  states: readonly DeferralPeriodState[],
  overrides: Parameters<typeof summary>[0] = {},
) => ({
  ...summary(overrides),
  balanceAccount: "1123",
  plAccount: "6602",
  sourceJournalId: "J-1",
  periods: states.map((state, index) => period(index + 1, state)),
  comparison,
});

export const preview = {
  status: "ok",
  preview: {
    periods: months.map((month, index) => ({
      period: month,
      days: 0,
      amountMinor: amounts[index] ?? 0,
    })),
    comparison,
    source: {
      netIncreaseMinor: 100000,
      inheritedMinor: 0,
      quotaMinor: 100000,
      usedMinor: 0,
      availableMinor: 100000,
    },
    fingerprint,
  },
};

export const entry = (month: string) => ({
  period: month,
  date: `${month}-31`,
  sourceRef: `DEFER:${scheduleId}:${month}:1`,
  amountMinor: 33334,
  lines: [
    { account: "6602", name: "Rent", debitMinor: 33334, creditMinor: 0 },
    { account: "1123", name: "Prepaid", debitMinor: 0, creditMinor: 33334 },
  ],
  fingerprint,
});

/** A refusal as the service sends it: the reason (and period) in params. */
export const refused = (status: number, code: string, params: Record<string, string>) =>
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

/** Opens `/deferral-schedules` + `path`; `handler` answers the schedule routes. */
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
  return { t: deferralText(language), fetchMock };
}

export const pathOf = (url: string) => url.split("?")[0] ?? "";
export const detailPath = `${base}/${scheduleId}`;
export const companyQuery = `?company=${company.code}`;
