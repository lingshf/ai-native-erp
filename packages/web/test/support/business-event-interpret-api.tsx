import { fireEvent, render, screen, within } from "@testing-library/react";
import { Profiler } from "react";
import { vi } from "vitest";
import type { BusinessEventDto, BusinessResultDto } from "@erp/core/contracts/business-events";
import { App } from "../../src/App.tsx";
import { eventInterpretWords } from "../../src/business-events/event-interpret.tsx";
import { label, type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// AI-26 (D1092): the events page's fake API for business-events-interpret.test.tsx — a recorded
// statistics fact, a posted cash receipt and a pending queued journal.
export const answer = "演示解读：合成回答";
const company = {
  ...{ code: "DEFAULT", name: "Synthetic", currency: "CNY", scale: 2, year: 2026 },
  ...{ closeMode: "annual" as const, revision: 1 },
};
export const ids = {
  statistics: "30000000-0000-4000-8000-000000000001",
  cash: "30000000-0000-4000-8000-000000000002",
  queued: "30000000-0000-4000-8000-000000000003",
} as const;
const createdAt = "2026-01-20T10:00:00.000Z";
const fingerprint = "a".repeat(64);
const base = (id: string, sourceRef: string) => ({ id, sourceRef, date: "2026-01-20", memo: "M" });

const cashLines = ["1000", "4000"].map((account, index) => ({
  ...{ account, debit: index ? 0 : 100000, credit: index ? 100000 : 0, dimensions: {} },
  ...{ dimensionOrigins: {}, role: "business" as const, suspense: null, historical: null },
  ...{ balancing: null, group: null },
}));

function plan(event: { id: string; sourceRef: string; date: string; memo: string }, cash: boolean) {
  const journals = cash
    ? [{ kind: "normal", role: "normal", ...{ debit: 100000, credit: 100000 } }]
    : [];
  return {
    ...{ version: 1, company: company.code, currency: "CNY", scale: 2, draftId: event.id },
    ...{ draftRevision: 0, sourceRef: event.sourceRef, date: event.date, memo: event.memo },
    ...{ documentDate: event.date, taxDate: event.date, module: null, operation: "journal" },
    originalId: null,
    journals: journals.map((journal) => ({ ...journal, lines: cashLines })),
  } as BusinessResultDto["preview"]["plan"];
}

const statisticsEvent: BusinessEventDto = {
  ...base(ids.statistics, "STAT-1"),
  ...{ operation: "statistics", code: "HOURS", quantity: "1.25", unit: "hours", dimensions: {} },
};
const cashEvent: BusinessEventDto = {
  ...base(ids.cash, "CASH-1"),
  ...{ operation: "cash_service", direction: "receive", service: "S", party: null },
  ...{ currency: "CNY", amount: "1000.00", dimensions: {} },
};
const queuedEvent = {
  ...base(ids.queued, "QUEUED-1"),
  ...{ revision: 1, operation: "journal" as const, originalId: null, kind: "normal" as const },
  ...{ headerDimensions: {}, lines: [] },
};

function result(
  event: BusinessResultDto["event"],
  status: BusinessResultDto["status"],
  journalIds: string[],
): BusinessResultDto {
  const cash = event.operation === "cash_service";
  const matches = (["cash", "offset"] as const).map((meaning) => ({
    ...{ meaning, rule: meaning.toUpperCase(), revision: 1 },
    account: meaning === "cash" ? "1000" : "4000",
    candidates: [{ objectScope: "all" as const, partyScope: "all" as const, count: 1 }],
  }));
  const statistics = event.operation === "statistics" && {
    ...{ code: "HOURS", quantity: 1250000, scale: 6 as const, unit: "hours" },
    ...{ dimensions: {}, dimensionOrigins: {} },
  };
  return {
    event,
    preview: {
      fingerprint,
      plan: plan(event, cash),
      statistics: statistics || null,
      clearing: [],
      matches: cash ? matches : [],
    },
    receipt: {
      ...{ company: company.code, sourceRef: event.sourceRef, idempotencyKey: event.id },
      ...{ draftId: event.id, draftRevision: 0, fingerprint, operation: event.operation },
      ...{ module: null, journalIds, postedAt: createdAt },
    },
    createdAt,
    status,
    journalIds,
    queue: null,
  };
}

/** The queued journal's row in the transfer queue list. */
const queueRow = (status: "pending" | "withdrawn", reason: string | null = null) => ({
  ...{ id: ids.queued, sourceRef: "QUEUED-1", date: "2026-01-20", memo: "M", status },
  ...{ createdAt, revision: status === "pending" ? 1 : 2, journalIds: [], fingerprint: null },
  ...{ error: null, reason },
});
/** The queued journal's detail in `status`, with its queue row. */
const queued = (status: "pending" | "withdrawn", reason: string | null = null) => ({
  ...result(queuedEvent, status, []),
  queue: { ...queueRow(status, reason), plan: null },
});

export const details = {
  [ids.statistics]: () => result(statisticsEvent, "recorded", []),
  [ids.cash]: () => result(cashEvent, "posted", [ids.cash]),
  [ids.queued]: () => queued("pending"),
};

const summary = ({ event, status }: BusinessResultDto) => ({
  ...base(event.id, event.sourceRef),
  ...{ operation: event.operation, status, createdAt },
});

export type EventsApi = {
  /** The interpret reply; a demo answer by default. A promise holds it back. */
  interpret?: () => Response | Promise<Response>;
  /** A journal read; never answers by default, so the page stays busy. */
  journal?: () => Response | undefined;
  /** The queued journal's status on each read, unless withdrawn here; pending by default. */
  queuedStatus?: () => "pending" | "withdrawn";
  /** Lists the company OTHER after DEFAULT. */
  otherCompany?: boolean;
  /** Called at each commit of the page, through a React Profiler. */
  onCommit?: () => void;
};

export const opener = (language: Language) => `✦ ${eventInterpretWords[language].open}`;

/** Clicks the list row's "view" for the event with `sourceRef`. */
export async function view(sourceRef: string, language: Language = "zh") {
  const row = (await screen.findByText(sourceRef)).closest("tr") as HTMLElement;
  fireEvent.click(within(row).getByRole("button", { name: label(language, "journal.view") }));
  await screen.findByRole("heading", { name: new RegExp(`^${sourceRef} · `) });
}

/** The queued journal's detail as read now. */
function queuedRead(withdrawn: boolean, api: EventsApi) {
  if (withdrawn) return queued("withdrawn", "R");
  const status = api.queuedStatus?.() ?? "pending";
  return status === "withdrawn" ? queued("withdrawn", "R") : queued("pending");
}

/** Opens `/events` (or its queue) with the given preferences; returns the interpret bodies sent. */
export function openEvents(language: Language = "zh", queue = false, api: EventsApi = {}) {
  const theme = language === "en" ? "green" : "red";
  const teaching = language === "en";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", `/#/events${queue ? "?view=queue" : ""}`);
  // The list is a virtual table: give it a viewport.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 1000, 480),
  );
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const sent: unknown[] = [];
  let withdrawn = false;
  const handler = (url: string, init?: RequestInit) => {
    const path = url.split("?")[0] ?? "";
    if (path === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (path === "/api/v1/ai/interpret") {
      sent.push(JSON.parse(String(init?.body)));
      return api.interpret?.() ?? json({ status: "answer", text: answer });
    }
    if (path === "/api/v1/events")
      return json({
        items: Object.values(details).map((read) => summary(read())),
        nextCursor: null,
      });
    if (path === "/api/v1/transfer-queue")
      return json({ items: withdrawn ? [] : [queueRow("pending")], nextCursor: null });
    if (path.endsWith("/withdraw")) {
      withdrawn = true;
      return json(queued("withdrawn", JSON.parse(String(init?.body)).reason));
    }
    if (path === `/api/v1/events/${ids.queued}`) return json(queuedRead(withdrawn, api));
    const detail = Object.entries(details).find(([id]) => path === `/api/v1/events/${id}`);
    if (detail) return json(detail[1]());
    if (path.startsWith("/api/v1/journals/"))
      return api.journal?.() ?? new Promise<Response>(() => {});
    return undefined;
  };
  const companies = api.otherCompany ? [company, { ...company, code: "OTHER" }] : [company];
  const fetchMock = stubFetch(handler, companiesOf(...companies));
  render(
    <Profiler id="events" onRender={() => api.onCommit?.()}>
      <App />
    </Profiler>,
  );
  return { sent, fetchMock };
}
