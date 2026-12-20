// NAV-01c (D1199 §5): the sidebar's menu search, its "/" shortcut and the ✦ fallback.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { aiCommandLabels } from "../src/ai-command/ai-command-labels.ts";
import { aiStatusLabels } from "../src/ai-panel/ai-status-labels.ts";
import { App } from "../src/App.tsx";
import { navAliases } from "../src/app/nav-aliases.ts";
import { navSearchLabel } from "../src/app/nav-search-box.tsx";
import { matchNav } from "../src/app/nav-match.ts";
import { navLinks, readNav } from "../src/app/nav-state.ts";
import { Sidebar } from "../src/app/Sidebar.tsx";
import { label, type Language } from "../src/ui/index.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const routes = (query: string) => matchNav(query).map(({ item }) => item.to);

describe("matching (c2, c3)", () => {
  it("finds both 汇率 pages in menu order, each with its group", () => {
    expect(matchNav("汇率").map(({ item, group }) => [item.to, group])).toEqual([
      ["/fx-revaluations", "shell.nav.periodEnd"],
      ["/fx-rates", "shell.nav.setup"],
    ]);
  });

  it("ranks a label starting with the query before one containing it", () => {
    expect(routes("ledger")).toEqual(["/ledger-reports", "/ledger"]);
  });

  it.each(["LEDGER", "Ｌｅｄｇｅｒ", "  led ger ", "汇 率"])(
    "ignores case, width and spaces: %s",
    (query) => {
      expect(routes(query)).toEqual(routes(query.includes("汇") ? "汇率" : "ledger"));
    },
  );

  it("matches labels in both languages and the group name", () => {
    expect(routes("journals")).toContain("/journals");
    expect(routes("凭证")).toContain("/journals");
    expect(routes("期末处理")).toContain("/period-close");
  });

  it.each([
    ["记账", "/journals"],
    ["分录", "/journals"],
    ["应收", "/trade-invoices"],
    ["应付", "/trade-invoices"],
    ["AR", "/trade-invoices"],
    ["AP", "/trade-invoices"],
    ["核销", "/trade-settlements"],
    ["汇兑损益", "/fx-revaluations"],
    ["关账", "/period-close"],
    ["月结", "/period-close"],
    ["TB", "/reports/trial"],
    ["流水", "/bank-statements"],
    ["账龄", "/trade-reports"],
    ["折旧", "/fixed-asset-depreciation"],
    ["WACC", "/management/cost-of-capital"],
    ["EVA", "/management/economic-value-added"],
    ["NOPAT", "/management/economic-value-added"],
    ["剩余收益", "/management/investment-center"],
  ])("alias %s opens %s", (alias, route) => {
    expect(routes(alias)).toContain(route);
  });

  it("sends EVA to the economic value added page only (FAMA-57)", () => {
    expect(routes("EVA")).not.toContain("/management/investment-center");
  });

  it("keeps the alias table to menu routes, ≤ 4 each and ≤ 160 in all", () => {
    const menu = new Set(navLinks().map(({ to }) => to));
    expect(Object.keys(navAliases).filter((route) => !menu.has(route))).toEqual([]);
    expect(Object.values(navAliases).filter((aliases) => aliases.length > 4)).toEqual([]);
    expect(Object.values(navAliases).flat().length).toBeLessThanOrEqual(160);
  });
});

function Address() {
  const { pathname, search } = useLocation();
  return <p data-testid="address">{pathname + search}</p>;
}

function sidebar(language: Language = "zh", at = "/?company=B", reportSearch = "") {
  render(
    <MemoryRouter initialEntries={[at]}>
      <Sidebar
        language={language}
        pathname={at.replace(/\?.*/, "")}
        keep="?company=B"
        reportSearch={reportSearch}
        nav={readNav()}
        onNav={() => {}}
      />
      <main id="workspace-main" tabIndex={-1} />
      <Address />
    </MemoryRouter>,
  );
  return screen.getByRole<HTMLInputElement>("searchbox", { name: navSearchLabel[language] });
}
const nav = () => document.querySelector<HTMLElement>(".sidebar nav")!;
const search = async (box: HTMLInputElement, query: string) => {
  fireEvent.change(box, { target: { value: query } });
  return within(box.closest("aside")!).findByRole("status");
};

describe('"/" (c1)', () => {
  it("focuses the search box instead of typing", () => {
    const box = sidebar();
    expect(fireEvent.keyDown(document.body, { key: "/" })).toBe(false);
    expect(document.activeElement).toBe(box);
  });

  // Each case marks the element that holds focus with `data-focus`.
  it.each([
    ["an input", "<input data-focus>"],
    ["a text area", "<textarea data-focus></textarea>"],
    ["a select", "<select data-focus><option>1</option></select>"],
    ["an editable region", '<div contenteditable="true"><b tabindex="-1" data-focus></b></div>'],
  ])("types as usual in %s", (_, html) => {
    sidebar();
    const host = document.body.appendChild(document.createElement("div"));
    host.innerHTML = html;
    const target = host.querySelector<HTMLElement>("[data-focus]")!;
    target.focus();
    expect(fireEvent.keyDown(target, { key: "/" })).toBe(true);
    expect(document.activeElement).toBe(target);
    host.remove();
  });

  it("types as usual while a modal is open", () => {
    const box = sidebar();
    const modal = document.body.appendChild(document.createElement("div"));
    modal.setAttribute("aria-modal", "true");
    expect(fireEvent.keyDown(document.body, { key: "/" })).toBe(true);
    expect(document.activeElement).not.toBe(box);
    modal.remove();
  });

  it.each(["ctrlKey", "metaKey", "altKey", "shiftKey"])("ignores / with %s", (modifier) => {
    const box = sidebar();
    expect(fireEvent.keyDown(document.body, { key: "/", [modifier]: true })).toBe(true);
    expect(document.activeElement).not.toBe(box);
  });
});

describe("results and keys (c4, c6)", () => {
  it("lists the results with their groups and announces the count", async () => {
    const box = sidebar("en");
    expect((await search(box, "汇率")).textContent).toBe("Results (2)");
    const results = within(nav()).getAllByRole("link");
    expect(results.map((link) => link.parentElement?.textContent)).toEqual([
      `${label("en", "shell.fxRevaluations")}${label("en", "shell.nav.periodEnd")}`,
      `${label("en", "shell.fxRates")}${label("en", "shell.nav.setup")}`,
    ]);
    // UI-23a: results reuse the menu link, so each starts with its 20 px icon.
    expect(results.map((link) => link.firstElementChild?.getAttribute("width"))).toEqual([
      "20",
      "20",
    ]);
  });

  it("Enter opens the first result, clears the query and focuses the main area", async () => {
    const box = sidebar();
    await search(box, "汇率");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(screen.getByTestId("address").textContent).toBe("/fx-revaluations?company=B");
    expect(box.value).toBe("");
    expect(document.activeElement).toBe(document.getElementById("workspace-main"));
    expect(within(nav()).queryByRole("status")).toBeNull();
  });

  it("↓ moves to the first result; Esc clears and stays in the box", async () => {
    const box = sidebar();
    await search(box, "ledger");
    fireEvent.keyDown(box, { key: "ArrowDown" });
    expect(document.activeElement).toBe(within(nav()).getAllByRole("link")[0]);
    box.focus();
    fireEvent.keyDown(box, { key: "Escape" });
    expect(box.value).toBe("");
    expect(document.activeElement).toBe(box);
    expect(within(nav()).queryByRole("status")).toBeNull();
  });

  it("keeps the company and the open report's query string", async () => {
    const report = "?company=B&asOf=2026-01-31";
    const box = sidebar("zh", `/reports/trial${report}`, report);
    await search(box, "汇率");
    expect(within(nav()).getAllByRole("link")[0]?.getAttribute("href")).toBe(
      "/fx-revaluations?company=B",
    );
    await search(box, "TB");
    expect(within(nav()).getByRole("link").getAttribute("href")).toBe(`/reports/trial${report}`);
  });

  it("offers ✦ Ask AI with the query when nothing matches", async () => {
    const box = sidebar();
    expect((await search(box, " 发工资 ")).textContent).toBe("搜索结果（0）");
    expect(screen.getByText("没有匹配的页面。")).toBeTruthy();
    const asked = vi.fn((event: CustomEvent<string>) => [event.detail, document.activeElement]);
    addEventListener("ask-ai", asked);
    fireEvent.click(screen.getByRole("button", { name: "✦ 问 AI：发工资" }));
    removeEventListener("ask-ai", asked);
    expect(asked.mock.results.map(({ value }) => value)).toEqual([["发工资", box]]);
  });
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
function app(aiStatus: { provider: string; modes: string[] }) {
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (url) => {
      const path = new URL(String(url), "http://localhost").pathname;
      if (path === "/api/v1/ai/status") return json(aiStatus);
      if (path === "/api/v1/companies") return json({ items: [], nextCursor: null });
      return json({}, 404);
    }),
  );
  render(<App />);
  return screen.getByRole<HTMLInputElement>("searchbox", { name: navSearchLabel.zh });
}

describe("✦ fallback in the workspace (c5)", () => {
  // jsdom lacks modal dialogs; the command bar only needs `open` to follow showModal / close.
  const { showModal, close } = HTMLDialogElement.prototype;
  beforeAll(() => {
    const setOpen = (open: boolean) =>
      function (this: HTMLDialogElement) {
        this.open = open;
      };
    Object.assign(HTMLDialogElement.prototype, { showModal: setOpen(true), close: setOpen(false) });
  });
  afterAll(() => Object.assign(HTMLDialogElement.prototype, { showModal, close }));
  it.each([
    ["on", { provider: "demo", modes: ["intent"] }],
    ["off", { provider: "off", modes: [] }],
  ])("opens the one command bar with the query typed, AI %s", async (state, aiStatus) => {
    const box = app(aiStatus);
    await search(box, "发工资");
    box.focus();
    fireEvent.click(screen.getByRole("button", { name: "✦ 问 AI：发工资" }));
    const bar = await screen.findByRole("dialog", { name: aiCommandLabels.zh.title });
    expect(within(bar).getByLabelText<HTMLInputElement>(aiCommandLabels.zh.prompt).value).toBe(
      "发工资",
    );
    const guide = () => within(bar).queryByRole("link", { name: aiStatusLabels.zh.off });
    await waitFor(() => expect(!!guide()).toBe(state === "off"));
    act(() => void fireEvent.keyDown(document.body, { key: "k", ctrlKey: true }));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    fireEvent.click(within(bar).getByRole("button", { name: aiCommandLabels.zh.close }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(box);
  });
});
