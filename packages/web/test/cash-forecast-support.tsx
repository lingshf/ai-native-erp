// FG27-A (D1185): helpers for the cash forecast page tests. The app, the stubbed ✦ endpoint and the
// panel's controls are FAMA-42's (support-allocation-support.tsx); this adds a stubbed
// `GET /api/v1/cash-forecast` answering from the task book's use cases 1 (AR delay 0) and 2 (AR
// delay 7), whose reads can be held back and released in any order, plus the page's fields.
import type { CashForecastResultDto } from "@erp/core/contracts/cash-forecast";
import { render, screen } from "@testing-library/react";
import { expect, vi } from "vitest";
import { App } from "../src/App.tsx";
import type { cashForecastEn } from "../src/cash-forecast/cash-forecast-labels-en.ts";
import { cashForecastZh as zh } from "../src/cash-forecast/cash-forecast-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { companies, type Reply, serve } from "./support-allocation-support.tsx";
import { response } from "./trade-orders-fixtures.ts";

export {
  cancel,
  collapse,
  type Fetcher,
  held,
  holdReply,
  panel,
  panelAlert,
  type Reply,
  refusal,
  send,
  sentBodies,
  settle,
  signals,
  switchCompany,
  type,
} from "./support-allocation-support.tsx";

export type Text = typeof zh | typeof cashForecastEn;
type AppComponent = typeof App;

export const snapshotA = "a".repeat(64);
export const snapshotB = "b".repeat(64);

/** Use case 1's weeks (AR delay 0) and use case 2's (AR delay 7): [inflow, outflow, balance]. */
const useCases = {
  "0": [
    [3_500_000, 6_000_000, 2_500_000],
    [2_000_000, 0, 4_500_000],
    [0, 4_000_000, 500_000],
    [0, 0, 500_000],
  ],
  "7": [
    [500_000, 6_000_000, -500_000],
    [3_000_000, 0, 2_500_000],
    [2_000_000, 4_000_000, 500_000],
    [0, 0, 500_000],
  ],
} as const;
const day = (offset: number) => new Date(Date.UTC(2026, 2, 1 + offset)).toISOString().slice(0, 10);

/** The forecast the stub answers for a query; weeks past the use case's four carry no flows. */
export function forecastFor(query: URLSearchParams, snapshot = snapshotA): CashForecastResultDto {
  const arDelay = Number(query.get("arDelay"));
  const rows = useCases[arDelay === 7 ? "7" : "0"];
  const count = Number(query.get("weeks"));
  const weeks = Array.from({ length: count }, (_, i) => {
    const [inflow, outflow, balance] = rows[Math.min(i, 3)] ?? [0, 0, 0];
    const flows = i < 4 ? { inflow, outflow } : { inflow: 0, outflow: 0 };
    const net = flows.inflow - flows.outflow;
    return { week: i + 1, from: day(i * 7), to: day(i * 7 + 6), ...flows, net, balance };
  });
  const gap =
    arDelay === 7
      ? { kind: "some" as const, firstWeek: 1, balance: -500_000, weeks: 1 }
      : { kind: "none" as const };
  const lowest = arDelay === 7 ? { week: 1, balance: -500_000 } : { week: 3, balance: 500_000 };
  const month = query.get("month") ?? "";
  return {
    company: query.get("company") ?? "",
    month,
    cutoff: "2026-02-28",
    generatedAt: "2026-03-01T08:00:00.000Z",
    snapshot,
    assumptions: {
      month,
      weeks: count,
      arDelay,
      apDelay: Number(query.get("apDelay")),
      overdue: query.get("overdue") === "exclude" ? "exclude" : "firstWeek",
    },
    opening: 5_000_000,
    weeks,
    unscheduled: { inflow: 100_000, outflow: 0 },
    excluded: { inflow: 0, outflow: 0 },
    beyond: { inflow: 0, outflow: 0 },
    claims: { gap, lowest, omitted: "some" },
  };
}

type Read = { query: URLSearchParams; release: (reply?: Response) => void };

/**
 * The books behind the stubbed GET: answered at once from `snapshot` unless `holding`, when each
 * read waits in `held` for its release (by default the use case for its query).
 */
export function books(holding = false) {
  const state = {
    snapshot: snapshotA,
    holding,
    reply: undefined as ((query: URLSearchParams) => Response) | undefined,
    held: [] as Read[],
    reads: [] as URLSearchParams[],
  };
  const answer = (query: URLSearchParams) =>
    state.reply?.(query) ?? response(forecastFor(query, state.snapshot));
  const get = (query: URLSearchParams) => {
    state.reads.push(query);
    if (!state.holding) return Promise.resolve(answer(query));
    return new Promise<Response>((resolve) => {
      state.held.push({ query, release: (reply) => resolve(reply ?? answer(query)) });
    });
  };
  return { state, get };
}
export type Books = ReturnType<typeof books>["state"];

/**
 * Renders the app on the page; the API is FAMA-42's plus the stubbed forecast, held if holding, with
 * the companies at `scale` when given.
 */
export async function open(
  replies: Reply[] = [],
  t: Text = zh,
  Root: AppComponent = App,
  holding = false,
  scale?: number,
) {
  window.history.replaceState(null, "", "/#/cash-forecast");
  const base = serve(replies);
  const { state, get } = books(holding);
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>((path, init) => {
      const url = new URL(String(path), "http://localhost");
      if (scale !== undefined && url.pathname === "/api/v1/companies")
        return Promise.resolve(
          response({ items: companies.map((item) => ({ ...item, scale })), nextCursor: null }),
        );
      return url.pathname === "/api/v1/cash-forecast" ? get(url.searchParams) : base(path, init);
    }),
  );
  prefer(t === zh ? "zh" : "en", false, "red");
  render(<Root />);
  await screen.findByRole("heading", { name: t["cf.title"], level: 2 });
  return { fetcher: base, books: state };
}

/** A field by its form name: month, weeks, arDelay, apDelay or overdue. */
export const field = (name: string) => document.getElementById(`cf-${name}`) as HTMLInputElement;
export const issueOf = (name: string) =>
  document.getElementById(field(name).getAttribute("aria-describedby") ?? "")?.textContent;
export const explain = (t: Text = zh) =>
  screen.getByRole("button", { name: t["cf.explain"] }) as HTMLButtonElement;
export const refresh = (t: Text = zh) =>
  screen.getByRole("button", { name: t["cf.refresh"] }) as HTMLButtonElement;
export const answer = (text: string) => screen.queryByText(text);
/** The answer-stale notice beside ✦, and the read line's calculating/updated notice. */
export const stale = () => document.querySelector(".cf-results > .cf-stale")?.textContent ?? "";
export const readNotice = () => document.querySelector(".cf-read .cf-stale")?.textContent ?? "";
export const usable = () => explain().getAttribute("aria-disabled") === null;
/** The weekly table's closing balances as shown, or [] with no current table. */
export const balances = () =>
  [...(weeksTable()?.querySelectorAll("tbody td:last-child") ?? [])].map(
    (cell) => cell.textContent,
  );
export const weeksTable = () => document.querySelector(".cf-table");
/** Waits until the page shows a current table. */
export const shown = () => vi.waitFor(() => expect(weeksTable()).toBeTruthy());
