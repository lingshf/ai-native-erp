import { render, screen, within } from "@testing-library/react";
import { vi } from "vitest";
import type { AccountCommand, AccountDto } from "@erp/core/contracts/master-data";
import { App } from "../../src/App.tsx";
import { interpretLabels } from "../../src/ai-interpret/interpret-labels.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// AI-27 (D1104 ⑤⑥): the accounts page's fake API for account-interpret.test.tsx. Every interpret
// request waits until the test releases it, so each async event of §6 can be ordered by hand.
const company = (code: string, closeMode: "monthly-teaching" | "annual") => ({
  ...{ code, name: `Company ${code}`, currency: "CNY", scale: 2, year: 2026 },
  ...{ closeMode, revision: 1 },
});
export const teachingCompany = company("DEFAULT", "monthly-teaching");
export const annualCompany = company("AI", "annual");

export const account = (code: string, extra: Partial<AccountDto> = {}): AccountDto => ({
  ...{ code, name: `Account ${code}`, category: "ASSET", reportGroup: "fixedAssets" },
  ...{ normalSide: "DEBIT", purpose: "general", controlModule: null, contraOf: null },
  ...{ manualAllowed: true, active: true, builtin: false, revision: 1 },
  ...extra,
});

export type Held = {
  readonly body: { company: string; scope: { code: string; revision: number } };
  readonly signal: AbortSignal;
  readonly release: (response: Response) => void;
};
export const answer = (text: string) => json({ status: "answer", text });
export const conflict = () =>
  json(
    {
      ...{ code: "CONFLICT", messageKey: "api.error.conflict", params: {}, fieldErrors: [] },
      ...{ requestId: "00000000-0000-4000-8000-000000000027", retryable: false },
    },
    409,
  );

/** Gives the virtual list a viewport in jsdom (virtual-core reads the scroll element's offsets). */
export function viewport() {
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
    new DOMRect(0, 0, 1000, 480),
  );
  vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(1000);
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(480);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
}

/** Opens `#/accounts` for DEFAULT with `rows` (AI gets only 1001); saves bump the revision. */
export function openAccounts(rows: AccountDto[], language: Language = "zh") {
  const teaching = language === "en";
  const theme = language === "en" ? "green" : "red";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", "/#/accounts?company=DEFAULT");
  viewport();
  const charts: Record<string, AccountDto[]> = { DEFAULT: rows, AI: [account("1001")] };
  const held: Held[] = [];
  stubFetch(companiesOf(teachingCompany, annualCompany), (url, init) => {
    const path = url.split("?")[0] ?? "";
    if (path === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
    if (path === "/api/v1/ai/interpret")
      return new Promise<Response>((release) => {
        const body = JSON.parse(String(init?.body));
        held.push({ body, signal: init?.signal as AbortSignal, release });
      });
    if (path !== "/api/v1/accounts") return undefined;
    if (!init?.method) {
      const owner = new URL(url, "http://localhost").searchParams.get("company") ?? "";
      return json({ items: charts[owner] ?? [], nextCursor: null });
    }
    const { company: owner, ...command }: AccountCommand = JSON.parse(String(init.body));
    const saved = { ...command, builtin: false, revision: command.revision + 1 };
    charts[owner] = (charts[owner] ?? []).map((row) => (row.code === saved.code ? saved : row));
    return json(saved);
  });
  render(<App />);
  return held;
}

/** The page's words for `language`, and finders for rows, ✦ and the panel. */
export function accountsUi(language: Language = "zh") {
  const text = interpretLabels[language];
  const name = (code: string) =>
    language === "zh" ? `解读科目 ${code}` : `Explain account ${code}`;
  const panel = () => screen.getByRole("complementary", { name: text.title });
  return {
    text,
    star: (code: string) => screen.getByRole("button", { name: name(code) }),
    findStar: (code: string) => screen.findByRole("button", { name: name(code) }),
    panel,
    findPanel: () => screen.findByRole("complementary", { name: text.title }),
    panels: () => screen.queryAllByRole("complementary", { name: text.title }),
    findSend: async () =>
      within(await screen.findByRole("complementary", { name: text.title })).findByRole("button", {
        name: `✦ ${text.demoSend}`,
      }),
  };
}
