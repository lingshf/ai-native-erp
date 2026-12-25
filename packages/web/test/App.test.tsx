import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { type LabelKey, label, preferenceStorageKey } from "../src/ui/index.ts";
import { App } from "../src/App.tsx";
import { decodeNav, navKey, navLinks, navOwner, visit } from "../src/app/nav-state.ts";
import { useHealth } from "../src/health.ts";
import { loadShellContract, type ShellContract } from "../src/shell-contract.ts";

const healthy = {
  service: "ai-native-erp",
  contractVersion: "1",
  profile: "local",
  data: "unconfigured",
} as const;

function response(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function mockFetch() {
  const fetchMock = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function pending<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function languageSelect(): HTMLSelectElement {
  return document.querySelector<HTMLSelectElement>("#workspace-language")!;
}

function themeSelect(): HTMLSelectElement {
  return document.querySelector<HTMLSelectElement>("#workspace-theme")!;
}

function teachingCheckbox(): HTMLInputElement {
  return document.querySelector<HTMLInputElement>("#workspace-teaching")!;
}

describe("M01 read-only health shell", () => {
  it("loads the real relative endpoint, validates health, and keeps the unconfigured warning visible", async () => {
    const fetchMock = mockFetch().mockResolvedValue(response(healthy));
    render(<App />);
    expect(screen.getByText(label("zh", "shell.healthLoading"))).toBeTruthy();
    expect(screen.getByText(label("zh", "shell.dataWarning"))).toBeTruthy();
    expect(await screen.findByText(label("zh", "shell.connected"))).toBeTruthy();
    expect(screen.getByText(healthy.service)).toBeTruthy();
    expect(screen.getByText(label("zh", "shell.unconfigured"))).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/v1/health", { signal: expect.any(AbortSignal) });
    // AI-02 (D851): besides the sidebar's group toggles (NAV-01b), the shell's buttons are the
    // favourite toggle (NAV-01d) and the resident "✦ Ask AI" entry.
    const outsideNav = screen.getAllByRole("button").filter((button) => !button.closest("nav"));
    expect(outsideNav.map((button) => button.textContent)).toEqual([
      `☆ ${label("zh", "shell.favorite")}`,
      `✦ ${label("zh", "ai.ask")}`,
    ]);
    expect(
      screen.getAllByRole("heading", { level: 1, name: label("zh", "shell.title") }),
    ).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    // UI-23b (D1292): the decorative site mark is one hidden svg, no longer three bars
    const mark = document.querySelector(".brand-mark")!;
    expect(mark.tagName.toLowerCase()).toBe("svg");
    expect(mark.getAttribute("aria-hidden")).toBe("true");
    expect(mark.getAttribute("focusable")).toBe("false");
    expect(document.querySelectorAll(".brand-mark")).toHaveLength(1);
    expect(document.title).toBe(label("zh", "shell.documentTitle"));
    expect(document.documentElement.lang).toBe("zh");
  });

  it.each([
    ["extra field", { ...healthy, path: "private-path" }],
    ["wrong service", { ...healthy, service: "other-service" }],
    ["wrong contract", { ...healthy, contractVersion: "2" }],
    ["wrong profile", { ...healthy, profile: "server" }],
    ["unknown data state", { ...healthy, data: "unknown" }],
    ["missing field", { service: healthy.service, profile: "local", data: "unconfigured" }],
    ["null", null],
  ])("rejects malformed health: %s", async (_name, body) => {
    mockFetch().mockResolvedValue(response(body));
    render(<App />);
    expect(await screen.findByText(label("zh", "shell.invalidResponse"))).toBeTruthy();
    expect(screen.queryByText(label("zh", "shell.connected"))).toBeNull();
    expect(screen.queryByText("private-path")).toBeNull();
    expect(screen.getByRole("button", { name: label("zh", "shell.retry") })).toBeTruthy();
  });

  it("shows a real network error until explicit retry succeeds, with no background polling", async () => {
    const fetchMock = mockFetch()
      .mockRejectedValueOnce(new Error("private-path in transport"))
      .mockResolvedValueOnce(response(healthy));
    render(<App />);
    expect(await screen.findByText(label("zh", "shell.networkError"))).toBeTruthy();
    expect(screen.queryByText(label("zh", "shell.connected"))).toBeNull();
    expect(document.body.textContent).not.toContain("private-path");
    fireEvent.change(languageSelect(), { target: { value: "en" } });
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(screen.getByText(label("en", "shell.networkError"))).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: label("en", "shell.retry") }));
    expect(await screen.findByText(label("en", "shell.connected"))).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects a raw server error without exposing body or parsing errors", async () => {
    mockFetch().mockResolvedValue(
      response({ message: "private-path", stack: "private-stack" }, 500),
    );
    render(<App />);
    expect(await screen.findByText(label("zh", "shell.invalidResponse"))).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/private-path|private-stack/);
    expect(screen.queryByText(label("zh", "shell.connected"))).toBeNull();
  });

  it("handles invalid JSON visibly rather than rendering success", async () => {
    mockFetch().mockResolvedValue(new Response("<html>private-path</html>", { status: 503 }));
    render(<App />);
    expect(await screen.findByText(label("zh", "shell.invalidResponse"))).toBeTruthy();
    expect(document.body.textContent).not.toContain("private-path");
  });

  it("aborts on unmount and ignores a late response even when transport ignores abort", async () => {
    const late = pending<Response>();
    const fetchMock = mockFetch()
      .mockReturnValueOnce(late.promise)
      .mockResolvedValueOnce(response({ ...healthy, data: "unknown" }));
    const old = render(<App />);
    const signal = fetchMock.mock.calls[0]?.[1]?.signal;
    old.unmount();
    expect(signal?.aborted).toBe(true);
    render(<App />);
    expect(await screen.findByText(label("zh", "shell.invalidResponse"))).toBeTruthy();
    await act(async () => {
      late.resolve(response(healthy));
      await late.promise;
    });
    expect(screen.queryByText(label("zh", "shell.connected"))).toBeNull();
    expect(screen.getByText(label("zh", "shell.invalidResponse"))).toBeTruthy();
  });

  it("also ignores a body that finishes decoding after cleanup", async () => {
    const body = pending<unknown>();
    const json = vi.fn().mockReturnValue(body.promise);
    mockFetch().mockResolvedValue({ ok: true, status: 200, json } as unknown as Response);
    const mounted = render(<App />);
    await waitFor(() => expect(json).toHaveBeenCalledTimes(1));
    mounted.unmount();
    await act(async () => {
      body.resolve(healthy);
      await body.promise;
    });
    expect(screen.queryByRole("status")).toBeNull();
  });
});

describe("D1276 the shell contract loads on demand", () => {
  it("starts loading on the first render while the contract is still downloading, then validates the earlier response", async () => {
    const contract = pending<ShellContract>();
    const fetchMock = mockFetch().mockResolvedValue(response(healthy));
    const pendingContract = () => contract.promise;
    const { result } = renderHook(() => useHealth(0, pendingContract));
    expect(result.current).toEqual({ kind: "loading" });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(result.current).toEqual({ kind: "loading" });
    await act(async () => contract.resolve(await loadShellContract()));
    await waitFor(() => expect(result.current).toEqual({ kind: "ready", health: healthy }));
  });

  it("reports a network error when the contract fails to download, and the next attempt recovers", async () => {
    mockFetch().mockImplementation(async () => response(healthy));
    const blocked: typeof loadShellContract = () => Promise.reject(new Error("chunk blocked"));
    const { result, rerender } = renderHook(
      ({ attempt, loadContract }) => useHealth(attempt, loadContract),
      { initialProps: { attempt: 0, loadContract: blocked } },
    );
    await waitFor(() => expect(result.current).toEqual({ kind: "networkError" }));
    rerender({ attempt: 1, loadContract: loadShellContract });
    await waitFor(() => expect(result.current).toEqual({ kind: "ready", health: healthy }));
  });
});

describe("M01 preferences and state protection", () => {
  it("defaults to zh/red/teaching-off, preserves focused controls and pending request across every preference change", async () => {
    const request = pending<Response>();
    const fetchMock = mockFetch().mockReturnValue(request.promise);
    render(<App />);
    const language = languageSelect();
    const theme = themeSelect();
    const teaching = teachingCheckbox();
    const status = screen.getByRole("status");
    expect(language.value).toBe("zh");
    expect(theme.value).toBe("red");
    expect(teaching.checked).toBe(false);
    expect(screen.queryByText(label("zh", "shell.teachingNote"))).toBeNull();
    language.focus();
    fireEvent.change(language, { target: { value: "en" } });
    expect(document.activeElement).toBe(language);
    fireEvent.change(theme, { target: { value: "green" } });
    fireEvent.click(teaching);
    expect(languageSelect()).toBe(language);
    expect(themeSelect()).toBe(theme);
    expect(teachingCheckbox()).toBe(teaching);
    expect(screen.getByRole("status")).toBe(status);
    expect(screen.getByText(label("en", "shell.healthLoading"))).toBeTruthy();
    expect(screen.getByText(label("en", "shell.teachingNote"))).toBeTruthy();
    expect(screen.getByText(label("en", "shell.dataWarning"))).toBeTruthy();
    expect(document.querySelector(".workspace")?.getAttribute("data-theme")).toBe("green");
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe(label("en", "shell.documentTitle"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[1]?.signal?.aborted).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(preferenceStorageKey)!)).toEqual({
      language: "en",
      theme: "green",
      teaching: true,
    });
    await act(async () => {
      request.resolve(response(healthy));
      await request.promise;
    });
    expect(await screen.findByText(label("en", "shell.connected"))).toBeTruthy();
    fireEvent.click(teaching);
    fireEvent.change(theme, { target: { value: "red" } });
    fireEvent.change(language, { target: { value: "zh" } });
    expect(screen.queryByText(label("zh", "shell.teachingNote"))).toBeNull();
    expect(screen.getByText(label("zh", "shell.dataWarning"))).toBeTruthy();
    expect(screen.getByText(label("zh", "shell.connected"))).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(window.localStorage.getItem(preferenceStorageKey)!)).toEqual({
      language: "zh",
      theme: "red",
      teaching: false,
    });
  });

  it("restores all saved preferences after remount", async () => {
    mockFetch().mockResolvedValue(response(healthy));
    window.localStorage.setItem(
      preferenceStorageKey,
      JSON.stringify({
        language: "en",
        theme: "green",
        teaching: true,
      }),
    );
    render(<App />);
    expect(languageSelect().value).toBe("en");
    expect(themeSelect().value).toBe("green");
    expect(teachingCheckbox().checked).toBe(true);
    expect(screen.getByText(label("en", "shell.teachingNote"))).toBeTruthy();
    expect(await screen.findByText(label("en", "shell.connected"))).toBeTruthy();
  });

  it.each([
    "{broken",
    "null",
    "[]",
    '{"language":"fr","theme":"green","teaching":true}',
    '{"language":"en","theme":"blue","teaching":true}',
    '{"language":"en","theme":"green","teaching":"false"}',
    '{"language":"en","theme":"green"}',
    '{"language":"en","theme":"green","teaching":true,"extra":1}',
  ])("notifies and uses complete defaults for corrupt saved values: %s", async (serialized) => {
    mockFetch().mockResolvedValue(response(healthy));
    window.localStorage.setItem(preferenceStorageKey, serialized);
    render(<App />);
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageCorrupt"));
    expect(languageSelect().value).toBe("zh");
    expect(themeSelect().value).toBe("red");
    expect(teachingCheckbox().checked).toBe(false);
    expect(window.localStorage.getItem(preferenceStorageKey)).toBe(serialized);
    expect(await screen.findByText(label("zh", "shell.connected"))).toBeTruthy();
  });

  it("aggregates read and write failures visibly without changing the last accepted preferences", async () => {
    mockFetch().mockResolvedValue(response(healthy));
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("private-path");
    });
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("private-path");
    });
    render(<App />);
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageRead"));
    fireEvent.change(languageSelect(), { target: { value: "en" } });
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    fireEvent.click(teachingCheckbox());
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain(label("zh", "shell.storageRead"));
    expect(alert.textContent).toContain(label("zh", "shell.storageWrite"));
    expect(alert.querySelectorAll("li")).toHaveLength(2);
    expect(languageSelect().value).toBe("zh");
    expect(themeSelect().value).toBe("red");
    expect(teachingCheckbox().checked).toBe(false);
    expect(document.body.textContent).not.toContain("private-path");
    expect(await screen.findByText(label("zh", "shell.connected"))).toBeTruthy();
    write.mockRestore();
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(themeSelect().value).toBe("green");
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageRead"));
    expect(screen.queryByText(label("zh", "shell.storageWrite"))).toBeNull();
  });

  it("notifies when the localStorage getter is blocked", async () => {
    mockFetch().mockResolvedValue(response(healthy));
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new Error("denied");
    });
    render(<App />);
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageRead"));
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageWrite"));
    expect(themeSelect().value).toBe("red");
    expect(await screen.findByText(label("zh", "shell.connected"))).toBeTruthy();
  });

  it("shows preference warnings in a shared warning MessageBar with unchanged text, teaching on or off", async () => {
    mockFetch().mockResolvedValue(response(healthy));
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("private-path");
    });
    render(<App />);
    expect(teachingCheckbox().checked).toBe(false);
    const alert = screen.getByRole("alert", { name: label("zh", "shell.preferenceErrors") });
    expect(alert.className).toBe("message-bar warning");
    expect(alert.parentElement?.className).toBe("shell-body");
    expect(alert.querySelector(":scope > .icon[aria-hidden='true']")?.textContent).toBe("!");
    const heading = screen.getByRole("heading", {
      level: 2,
      name: label("zh", "shell.preferenceErrors"),
    });
    expect(heading.textContent).toBe(label("zh", "shell.preferenceErrors"));
    expect(alert.querySelector(".text")?.contains(heading)).toBe(true);
    expect([...alert.querySelectorAll("li")].map((item) => item.textContent)).toEqual([
      label("zh", "shell.storageRead"),
    ]);
    expect(
      document.querySelector("section.warning, .shell-body > .warning:not(.message-bar)"),
    ).toBeNull();
    fireEvent.click(teachingCheckbox());
    expect(teachingCheckbox().checked).toBe(true);
    expect(screen.getByRole("alert", { name: label("zh", "shell.preferenceErrors") })).toBe(alert);
    fireEvent.click(teachingCheckbox());
    expect(teachingCheckbox().checked).toBe(false);
    expect(alert.isConnected).toBe(true);
    expect(await screen.findByText(label("zh", "shell.connected"))).toBeTruthy();
  });

  it("retains a previously accepted value on later save failure and can recover by explicit change", async () => {
    mockFetch().mockResolvedValue(response(healthy));
    render(<App />);
    fireEvent.change(languageSelect(), { target: { value: "en" } });
    const before = window.localStorage.getItem(preferenceStorageKey);
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    fireEvent.change(languageSelect(), { target: { value: "zh" } });
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(languageSelect().value).toBe("en");
    expect(themeSelect().value).toBe("red");
    expect(window.localStorage.getItem(preferenceStorageKey)).toBe(before);
    expect(screen.getByRole("alert").textContent).toContain(label("en", "shell.storageWrite"));
    write.mockRestore();
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(themeSelect().value).toBe("green");
    expect(JSON.parse(window.localStorage.getItem(preferenceStorageKey)!)).toEqual({
      language: "en",
      theme: "green",
      teaching: false,
    });
    expect(screen.queryByText(label("en", "shell.storageWrite"))).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await screen.findByText(label("en", "shell.connected"))).toBeTruthy();
  });

  it("clears a recovered write warning without removing the corrupt-preference notice", async () => {
    mockFetch().mockResolvedValue(response(healthy));
    window.localStorage.setItem(preferenceStorageKey, "{broken");
    render(<App />);
    const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageCorrupt"));
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageWrite"));
    write.mockRestore();
    fireEvent.change(themeSelect(), { target: { value: "green" } });
    expect(themeSelect().value).toBe("green");
    expect(screen.getByRole("alert").textContent).toContain(label("zh", "shell.storageCorrupt"));
    expect(screen.queryByText(label("zh", "shell.storageWrite"))).toBeNull();
    expect(await screen.findByText(label("zh", "shell.connected"))).toBeTruthy();
  });
});

describe("UI-14 sidebar navigation groups", () => {
  // NAV-01a (D1199) task book §1–§2: [group, [[subheading or null, links]]], in display order.
  type Section = readonly [LabelKey | null, readonly LabelKey[]];
  const groups: readonly (readonly [LabelKey, readonly Section[]])[] = [
    [
      "shell.nav.daily",
      [
        [
          null,
          ["journal.title", "business.title", "shell.bankStatements", "shell.bankReconciliation"],
        ],
      ],
    ],
    [
      "shell.nav.purchasing",
      [
        [
          null,
          [
            "shell.tradeQuotes",
            "shell.tradeOrders",
            "tinv.title",
            "tset.title",
            "tadj.title",
            "shell.inventory",
          ],
        ],
      ],
    ],
    [
      "shell.nav.periodEnd",
      [
        [
          null,
          [
            "shell.fxRevaluations",
            "shell.taxSettlements",
            "shell.costingPostings",
            "shell.deferralSchedules",
            "close.title",
          ],
        ],
      ],
    ],
    [
      "shell.nav.reports",
      [
        [
          null,
          ["reports.trial", "ledger.title", "ledger.detail", "trpt.title", "shell.cashForecast"],
        ],
      ],
    ],
    [
      "shell.nav.topics",
      [
        [
          "shell.nav.assets",
          [
            "shell.fixedAssetDepreciation",
            "shell.intangibleAssets",
            "shell.investmentProperty",
            "shell.assetGroupImpairment",
            "shell.inventoryCosting",
            "shell.inventoryWriteDown",
            "shell.borrowingCosts",
            "shell.governmentGrants",
            "shell.nonmonetaryExchange",
            "shell.heldForSale",
            "shell.lessorLease",
          ],
        ],
        [
          "shell.nav.instruments",
          [
            "shell.debtInvestment",
            "shell.fvociDebt",
            "shell.fairValueInvestment",
            "shell.fairValueMeasurement",
            "shell.expectedCreditLoss",
            "shell.bondPayable",
            "shell.equityMethod",
            "shell.equityMethodTransition",
            "shell.businessCombination",
            "shell.consolidationElimination",
            "shell.fxStatementTranslation",
          ],
        ],
        [
          "shell.nav.liabilities",
          [
            "shell.leaseLiability",
            "shell.saleLeaseback",
            "shell.provisions",
            "shell.profitAppropriation",
            "shell.earningsPerShare",
            "shell.shareBasedPayment",
            "shell.definedBenefitPlan",
            "shell.debtRestructuring",
            "shell.subsequentEvents",
            "shell.errorCorrection",
            "shell.accountingPolicyChange",
          ],
        ],
        [
          "shell.nav.revenueTax",
          [
            "shell.revenueRecognition",
            "shell.variableConsideration",
            "shell.customerLoyaltyPoints",
            "shell.salesWithRightOfReturn",
            "shell.contractCosts",
            "shell.significantFinancing",
            "shell.deferredTax",
            "shell.badDebt",
          ],
        ],
      ],
    ],
    [
      "shell.nav.management",
      [
        [
          "shell.nav.costing",
          [
            "shell.activityCosting",
            "shell.processCosting",
            "shell.jobCosting",
            "shell.supportAllocation",
            "shell.jointProducts",
            "shell.variableCosting",
            "shell.variance",
            "shell.highLow",
          ],
        ],
        [
          "shell.nav.budgeting",
          [
            "shell.budget",
            "shell.flexibleBudget",
            "shell.cashBudget",
            "shell.capitalBudgeting",
            "shell.projectSensitivity",
            "shell.unequalLifeProjects",
            "shell.costOfCapital",
            "shell.economicOrderQuantity",
            "shell.safetyStock",
            "shell.gradualSupply",
            "shell.creditPolicy",
            "shell.optimalCashBalance",
            "shell.shortTermFinancing",
            "shell.workingCapitalFinancing",
            "shell.financialLeverage",
            "shell.capitalStructure",
            "shell.convertibleBond",
            "shell.dividendPolicy",
            "shell.fundingNeedForecast",
            "shell.sustainableGrowth",
            "shell.managerialStatementAnalysis",
            "shell.portfolioRisk",
            "shell.bondValuation",
            "shell.stockValuation",
            "shell.enterpriseValuation",
            "shell.leaseOrBuy",
            "shell.optionValuation",
          ],
        ],
        [
          "shell.nav.decisions",
          [
            "shell.cvp",
            "shell.salesMix",
            "shell.specialOrder",
            "shell.makeOrBuy",
            "shell.keepOrDrop",
            "shell.productMix",
            "shell.productPricing",
          ],
        ],
        [
          "shell.nav.performance",
          [
            "shell.segments",
            "shell.investmentCenter",
            "shell.transferPricing",
            "shell.economicValueAdded",
          ],
        ],
      ],
    ],
    [
      "shell.nav.setup",
      [
        [
          null,
          [
            "shell.companies",
            "master.title",
            "dim.title",
            "trade.title",
            "shell.fxRates",
            "migration.title",
          ],
        ],
      ],
    ],
  ];
  const sections = groups.flatMap(([, inGroup]) => inGroup);
  const subheadings = sections.flatMap(([subheading]) => (subheading ? [subheading] : []));
  const sequence: LabelKey[] = ["shell.overview", ...sections.flatMap(([, links]) => links)];
  const texts = (nodes: HTMLElement[]) => nodes.map((node) => node.textContent);

  it.each(["zh", "en"] as const)(
    "names each group and subheading and keeps the link order (%s)",
    async (language) => {
      mockFetch().mockResolvedValue(response(healthy));
      render(<App />);
      if (language === "en") fireEvent.change(languageSelect(), { target: { value: "en" } });
      const nav = screen.getByRole("navigation", { name: label(language, "shell.navigation") });
      // NAV-01b: topics, management and setup start collapsed; open them to see every link.
      for (const toggle of within(nav).getAllByRole("button", { expanded: false })) {
        fireEvent.click(toggle);
      }
      expect(within(nav).getAllByRole("group")).toHaveLength(groups.length + subheadings.length);
      // UI-23a: every link starts with a 20 px icon, every group and subheading title with a 16 px one.
      const startsWithIcon = (node: Element | null, size: number) => {
        const icon = node?.firstElementChild;
        expect(icon?.matches('svg[aria-hidden="true"][focusable="false"]')).toBe(true);
        expect(icon?.getAttribute("width")).toBe(String(size));
        expect(node?.querySelectorAll("svg")).toHaveLength(1);
      };
      for (const link of within(nav).getAllByRole("link")) startsWithIcon(link, 20);
      for (const group of within(nav).getAllByRole("group")) {
        startsWithIcon(document.getElementById(group.getAttribute("aria-labelledby") ?? ""), 16);
      }
      for (const [groupKey, inGroup] of groups) {
        const group = within(nav).getByRole("group", { name: label(language, groupKey) });
        expect(texts(within(group).getAllByRole("link"))).toEqual(
          inGroup.flatMap(([, links]) => links.map((key) => label(language, key))),
        );
        for (const [subheading, links] of inGroup) {
          if (subheading === null) continue;
          const section = within(group).getByRole("group", { name: label(language, subheading) });
          expect(texts(within(section).getAllByRole("link"))).toEqual(
            links.map((key) => label(language, key)),
          );
        }
      }
      expect(texts(within(nav).getAllByRole("link"))).toEqual(
        sequence.map((key) => label(language, key)),
      );
      expect(await screen.findByText(label(language, "shell.connected"))).toBeTruthy();
    },
  );
});

describe("NAV-01b collapsible sidebar groups (D1199 §3)", () => {
  const everyday = [
    "shell.nav.daily",
    "shell.nav.purchasing",
    "shell.nav.periodEnd",
    "shell.nav.reports",
  ];
  const collapsed = ["shell.nav.topics", "shell.nav.management", "shell.nav.setup"];
  const defaultExpanded = ["favorites", "daily", "purchasing", "periodEnd", "reports"];
  const sidebar = () => screen.getByRole("navigation", { name: label("zh", "shell.navigation") });
  // A collapsed toggle's name continues with its link count, e.g. "设置与迁移, 6 项".
  const toggle = (key: LabelKey) =>
    within(sidebar()).getByRole("button", { name: new RegExp(`^${label("zh", key)}`) });
  const expanded = (key: LabelKey) => toggle(key).getAttribute("aria-expanded") === "true";
  const sidebarLink = (key: LabelKey) =>
    within(sidebar()).queryByRole("link", { name: label("zh", key) });

  function renderAt(hash: string) {
    window.location.hash = hash;
    // Pages stay loading: only the sidebar is under test.
    mockFetch().mockReturnValue(new Promise<Response>(() => {}));
    return render(<App />);
  }

  it("starts with the everyday groups expanded and the rest collapsed, without their links", () => {
    renderAt("#/");
    for (const key of [...everyday, ...collapsed] as LabelKey[]) {
      const button = toggle(key);
      expect(button.getAttribute("type")).toBe("button");
      expect(button.getAttribute("aria-expanded")).toBe(String(everyday.includes(key)));
      const links = document.getElementById(button.getAttribute("aria-controls")!)!;
      expect(within(links).queryAllByRole("link").length > 0).toBe(everyday.includes(key));
    }
    expect(within(sidebar()).getByRole("button", { name: "财务会计专题, 41 项" })).toBeTruthy();
    expect(within(sidebar()).getByRole("group", { name: "设置与迁移, 6 项" })).toBeTruthy();
    expect(sidebarLink("journal.title")).toBeTruthy();
    expect(sidebarLink("master.title")).toBeNull();
    expect(sidebarLink("shell.cvp")).toBeNull();
  });

  it("remembers a toggle across a reload", () => {
    const { unmount } = renderAt("#/");
    fireEvent.click(toggle("shell.nav.setup"));
    fireEvent.click(toggle("shell.nav.daily"));
    expect(sidebarLink("master.title")).toBeTruthy();
    expect(sidebarLink("journal.title")).toBeNull();
    expect(JSON.parse(window.localStorage.getItem(navKey)!)).toEqual({
      v: 1,
      expanded: ["favorites", "purchasing", "periodEnd", "reports", "setup"],
      favorites: [],
      recent: [],
    });
    unmount();
    renderAt("#/");
    expect(expanded("shell.nav.setup")).toBe(true);
    expect(expanded("shell.nav.daily")).toBe(false);
  });

  const defaultsShown = () => {
    for (const key of everyday as LabelKey[]) expect(expanded(key)).toBe(true);
    for (const key of collapsed as LabelKey[]) expect(expanded(key)).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
  };

  it.each([
    ["broken JSON", "{broken"],
    ["version 2", JSON.stringify({ v: 2, expanded: ["setup"], favorites: [], recent: [] })],
    [
      "expanded is not an array",
      JSON.stringify({ v: 1, expanded: "setup", favorites: [], recent: [] }),
    ],
  ])("falls back to the defaults as a whole on %s", (_, stored) => {
    window.localStorage.setItem(navKey, stored);
    renderAt("#/");
    defaultsShown();
  });

  it("falls back to the defaults silently when reading the store throws", () => {
    const getItem = Storage.prototype.getItem;
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(function (this: Storage, key) {
      if (key === navKey) throw new Error("denied");
      return getItem.call(this, key);
    });
    renderAt("#/");
    defaultsShown();
  });

  it("still toggles, without a warning, when writing the store throws", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("full");
    });
    const { unmount } = renderAt("#/");
    fireEvent.click(toggle("shell.nav.setup"));
    expect(expanded("shell.nav.setup")).toBe(true);
    expect(sidebarLink("master.title")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    unmount();
    renderAt("#/");
    expect(expanded("shell.nav.setup")).toBe(false);
  });

  it("drops unknown and repeated items one by one from a well-formed value", () => {
    const stored = {
      v: 1,
      expanded: ["setup", "nope", "setup"],
      favorites: ["/accounts", "/nope"],
      recent: ["/journals", "/nope"],
    };
    expect(decodeNav(JSON.stringify(stored))).toEqual({
      expanded: ["setup"],
      favorites: ["/accounts"],
      recent: ["/journals"],
    });
  });

  it.each([
    ["#/management/cvp", "shell.nav.management", "shell.cvp"],
    ["#/accounts", "shell.nav.setup", "master.title"],
  ] as const)(
    "opens the collapsed group of a page opened directly (%s), in memory only",
    (hash, group, link) => {
      renderAt(hash);
      expect(expanded(group)).toBe(true);
      expect(sidebarLink(link)?.getAttribute("aria-current")).toBe("page");
      // Only the visit is recorded (NAV-01d); the expanded groups stay the defaults.
      expect(JSON.parse(window.localStorage.getItem(navKey)!).expanded).toEqual(defaultExpanded);
      // The user can still collapse it; that choice is stored.
      fireEvent.click(toggle(group));
      expect(sidebarLink(link)).toBeNull();
      expect(JSON.parse(window.localStorage.getItem(navKey)!).expanded).toEqual(defaultExpanded);
    },
  );

  it("reopens the open page's group after the user collapses it, leaves and comes back", async () => {
    renderAt("#/accounts");
    fireEvent.click(toggle("shell.nav.setup"));
    expect(sidebarLink("master.title")).toBeNull();
    fireEvent.click(sidebarLink("journal.title")!);
    expect(window.location.hash).toMatch(/^#\/journals/);
    expect(expanded("shell.nav.setup")).toBe(false);
    await act(async () => window.history.back());
    await waitFor(() =>
      expect(sidebarLink("master.title")?.getAttribute("aria-current")).toBe("page"),
    );
  });

  it("keeps the open page's group when another group is collapsed", () => {
    renderAt("#/accounts");
    fireEvent.click(toggle("shell.nav.daily"));
    expect(expanded("shell.nav.daily")).toBe(false);
    expect(expanded("shell.nav.setup")).toBe(true);
    expect(sidebarLink("master.title")?.getAttribute("aria-current")).toBe("page");
  });

  it.each([
    ["/", "/"],
    ["/bank-statements/import", "/bank-statements"],
    ["/costing-postings/new", "/costing-postings"],
    ["/reports", "/reports/trial"],
    ["/reports/ledger/1100", "/reports/trial"],
    ["/ledger-reports", "/ledger-reports"],
    ["/management/cvp", "/management/cvp"],
    ["/nope", undefined],
  ])("finds the menu link %s belongs to", (pathname, to) => {
    expect(navOwner(pathname)?.to).toBe(to);
  });
});

describe("NAV-01d favourites and recent pages (D1199 §6)", () => {
  const sidebar = () => screen.getByRole("navigation", { name: label("zh", "shell.navigation") });
  const favorite = () =>
    screen.queryByRole<HTMLButtonElement>("button", { name: label("zh", "shell.favorite") });
  const pressed = () => favorite()?.getAttribute("aria-pressed");
  // A list's name continues with its link count while collapsed, e.g. "最近使用, 1 项".
  const list = (key: LabelKey) =>
    within(sidebar()).queryByRole("group", { name: new RegExp(`^${label("zh", key)}`) });
  const linkNames = (group: HTMLElement) =>
    within(group)
      .queryAllByRole("link")
      .map((link) => link.textContent);
  const stored = () => JSON.parse(window.localStorage.getItem(navKey)!);
  const open = (group: LabelKey, link: LabelKey) =>
    fireEvent.click(
      within(within(sidebar()).getByRole("group", { name: label("zh", group) })).getByRole("link", {
        name: label("zh", link),
      }),
    );

  function renderAt(hash: string, state: Partial<ReturnType<typeof decodeNav>> = {}) {
    window.localStorage.setItem(navKey, JSON.stringify({ v: 1, ...decodeNav(null), ...state }));
    window.location.hash = hash;
    mockFetch().mockReturnValue(new Promise<Response>(() => {}));
    return render(<App />);
  }

  it("toggles the open page with a fixed name and aria-pressed, and hides without a menu link", () => {
    const { unmount } = renderAt("#/accounts");
    expect(pressed()).toBe("false");
    fireEvent.click(favorite()!);
    expect(pressed()).toBe("true");
    expect(stored().favorites).toEqual(["/accounts"]);
    fireEvent.click(favorite()!);
    expect(pressed()).toBe("false");
    expect(stored().favorites).toEqual([]);
    unmount();
    renderAt("#/nope");
    expect(favorite()).toBeNull();
  });

  it("at 20 favourites only removes; removing one lets another page be added", () => {
    const twenty = navLinks()
      .map(({ to }) => to)
      .filter((to) => to !== "/accounts")
      .slice(0, 20);
    expect(twenty).toContain("/journals");
    renderAt("#/accounts", { expanded: ["daily", "setup"], favorites: twenty });
    expect(favorite()!.disabled).toBe(true);
    expect(favorite()!.title).toBe(label("zh", "shell.favoritesFull"));
    fireEvent.click(favorite()!);
    expect(stored().favorites).toEqual(twenty);

    open("shell.nav.daily", "journal.title");
    expect(favorite()!.disabled).toBe(false);
    expect(pressed()).toBe("true");
    fireEvent.click(favorite()!);
    expect(stored().favorites).toHaveLength(19);

    open("shell.nav.setup", "master.title");
    expect(favorite()!.disabled).toBe(false);
    fireEvent.click(favorite()!);
    expect(stored().favorites).toHaveLength(20);
    expect(stored().favorites.at(-1)).toBe("/accounts");
  });

  it("shows favourites only once there are some, in the order added, and remembers collapsing", () => {
    const first = renderAt("#/");
    expect(list("shell.nav.favorites")).toBeNull();
    first.unmount();
    const { unmount } = renderAt("#/", { favorites: ["/accounts", "/journals"] });
    const favourites = list("shell.nav.favorites")!;
    expect(linkNames(favourites)).toEqual([
      label("zh", "master.title"),
      label("zh", "journal.title"),
    ]);
    fireEvent.click(within(favourites).getByRole("button"));
    expect(linkNames(list("shell.nav.favorites")!)).toEqual([]);
    expect(stored().expanded).not.toContain("favorites");
    unmount();
    render(<App />);
    expect(
      within(list("shell.nav.favorites")!).getByRole("button").getAttribute("aria-expanded"),
    ).toBe("false");
  });

  it("opens the first favourite for a nav state stored before favourites existed", () => {
    renderAt("#/accounts", {
      expanded: ["daily", "purchasing", "periodEnd", "reports"],
      favorites: [],
      recent: [],
    });
    fireEvent.click(favorite()!);
    const favourites = list("shell.nav.favorites")!;
    expect(within(favourites).getByRole("button").getAttribute("aria-expanded")).toBe("true");
    expect(linkNames(favourites)).toEqual([label("zh", "master.title")]);
  });

  it("records recent pages by their menu link: no repeats, at most five, never the overview", () => {
    let recent: string[] = [];
    for (const path of [
      "/",
      "/journals",
      "/bank-statements/import",
      "/accounts",
      "/journals",
      "/events",
      "/companies",
      "/fx-rates",
    ])
      recent = visit(recent, path);
    expect(recent).toEqual(["/fx-rates", "/companies", "/events", "/journals", "/accounts"]);
    expect(visit([], "/bank-statements/import")).toEqual(["/bank-statements"]);
    expect(visit([], "/nope")).toEqual([]);
  });

  it("marks the open page current in favourites, recent and its own group", () => {
    renderAt("#/accounts", {
      expanded: ["favorites", "recent"],
      favorites: ["/accounts"],
    });
    expect(stored().recent).toEqual(["/accounts"]);
    const links = within(sidebar()).getAllByRole("link", { name: label("zh", "master.title") });
    expect(links).toHaveLength(3);
    for (const link of links) {
      expect(link.getAttribute("aria-current")).toBe("page");
      expect(link.getAttribute("href")).toBe("#/accounts");
    }
  });
});
