import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";
import type { TradeDto } from "@erp/core/contracts/trade-master";
import { App } from "../../src/App.tsx";
import { interpretLabels } from "../../src/ai-interpret/interpret-labels.ts";
import { type Language, label, type LabelKey, preferenceStorageKey } from "../../src/ui/index.ts";
import { annualCompany, type Held, teachingCompany, viewport } from "./account-interpret-api.tsx";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// AI-31 (D1167 ④): the trade master page's fake API for trade-interpret*.test.tsx. Every
// interpret request waits until the test releases it, so each async event can be ordered by
// hand. A list is its pages, keyed by company and kind; saves bump the revision.
const span = { from: "2026-01-01", to: "2026-12-31" } as const;
export const party = (code: string): TradeDto => ({
  kind: "tradeParty",
  code,
  active: true,
  revision: 1,
  data: {
    ...span,
    name: `Party ${code}`,
    role: "vendor",
    apProfile: "AP",
    arProfile: null,
    terms: "NET30",
    allowedTaxCodes: [],
    defaultDimensions: {},
  },
});
export const terms = (code: string): TradeDto => ({
  kind: "tradeTerms",
  code,
  active: true,
  revision: 1,
  data: {
    ...span,
    name: `Terms ${code}`,
    dueDays: 30,
    discountDays: 10,
    discountPercent: "2",
    allowPartialDiscount: false,
  },
});
export const profile = (code: string): TradeDto => ({
  kind: "tradeProfile",
  code,
  active: true,
  revision: 1,
  data: {
    ...span,
    name: `Profile ${code}`,
    side: "AP",
    controlAccount: "2000",
    advanceAccount: "1000",
    cashAccount: "1000",
    discountAccount: "4000",
  },
});

/** `${company}:${kind}` → its pages, each loaded on its own cursor. */
export type Lists = Record<string, TradeDto[][]>;
export const listKey = (company: string, kind: string) => `${company}:${kind}`;

function listOf(lists: Lists, url: URL) {
  const kind = url.pathname.split("/").at(-1) ?? "";
  const pages = lists[listKey(url.searchParams.get("company") ?? "", kind)] ?? [[]];
  const at = Number(url.searchParams.get("cursor") ?? 0);
  return json({
    items: pages[at] ?? [],
    nextCursor: at + 1 < pages.length ? String(at + 1) : null,
  });
}

function save(lists: Lists, body: TradeDto & { company: string; expectedRevision: number }) {
  const { company, expectedRevision, ...config } = body;
  const saved = { ...config, revision: expectedRevision + 1 } as TradeDto;
  const key = listKey(company, saved.kind);
  lists[key] = (lists[key] ?? []).map((page) =>
    page.map((row) => (row.code === saved.code ? saved : row)),
  );
  return json(saved);
}

/** Opens `#/trade` for DEFAULT on its parties; `rows` are DEFAULT's parties as one page. */
export function openTrade(rows: TradeDto[], language: Language = "zh", more: Lists = {}) {
  const teaching = language === "en";
  const theme = language === "en" ? "green" : "red";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", "/#/trade?company=DEFAULT");
  viewport();
  const lists: Lists = {
    [listKey("DEFAULT", "tradeParty")]: [rows],
    [listKey("AI", "tradeParty")]: [[party("AIPARTY")]],
    ...more,
  };
  const held: Held[] = [];
  const fetchMock = stubFetch(companiesOf(teachingCompany, annualCompany), (url, init) => {
    const path = url.split("?")[0] ?? "";
    if (path === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
    if (path === "/api/v1/ai/interpret")
      return new Promise<Response>((release) => {
        const body = JSON.parse(String(init?.body));
        held.push({ body, signal: init?.signal as AbortSignal, release });
      });
    if (!path.startsWith("/api/v1/trade/")) return undefined;
    if (init?.method) return save(lists, JSON.parse(String(init.body)));
    return listOf(lists, new URL(url, "http://localhost"));
  });
  render(<App />);
  return { held, fetchMock, lists };
}

/** The page's words for `language`, and finders for ✦, the panel and the page's own controls. */
export function tradeUi(language: Language = "zh") {
  const text = interpretLabels[language];
  const t = (key: LabelKey) => label(language, key);
  const name = (code: string) => (language === "zh" ? `解读 ${code}` : `Explain ${code}`);
  const findPanel = () => screen.findByRole("complementary", { name: text.title });
  return {
    text,
    t,
    star: (code: string) => screen.getByRole("button", { name: name(code) }),
    findStar: (code: string) => screen.findByRole("button", { name: name(code) }),
    panel: () => screen.getByRole("complementary", { name: text.title }),
    findPanel,
    panels: () => screen.queryAllByRole("complementary", { name: text.title }),
    findSend: async () =>
      within(await findPanel()).findByRole("button", { name: `✦ ${text.demoSend}` }),
    edit: (code: string) => screen.getByRole("button", { name: `${t("trade.edit")} ${code}` }),
    kind: () => document.getElementById("trade-kind") as HTMLSelectElement,
  };
}

type Ui = ReturnType<typeof tradeUi>;

/** Opens `code`'s panel and sends; resolves once the request is held. */
export async function sendFor(ui: Ui, held: Held[], code: string) {
  fireEvent.click(await ui.findStar(code));
  const count = held.length;
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(count + 1));
  return held[count];
}

export async function release(request: Held | undefined, response: Response) {
  await act(async () => request?.release(response));
}

/** Saves row `code` from the editor with a new name, bumping its revision. */
export async function rename(ui: Ui, code: string, name: string) {
  fireEvent.click(ui.edit(code));
  fireEvent.change(document.getElementById("trade-name") as HTMLInputElement, {
    target: { value: name },
  });
  fireEvent.click(screen.getByRole("button", { name: ui.t("dim.save") }));
  await screen.findByText(name);
}
