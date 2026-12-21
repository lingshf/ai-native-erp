import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { calculator, conflict, json, serve, unavailable } from "./companies-stub.ts";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { companyEn, companyZh } from "../src/ui/company-labels.ts";
import { masterZh } from "../src/ui/master-labels.ts";
import { preferenceStorageKey } from "../src/ui/preferences.ts";

const bannerText = "演示 / 练习数据，不是真实账务";
const posts = (fetcher: ReturnType<typeof serve>, path: string) =>
  fetcher.mock.calls.filter(([url, init]) => String(url) === path && init?.method === "POST");
const fill = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });

beforeEach(() => window.history.replaceState(null, "", "/#/companies"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("companies page (FAMA-02b)", () => {
  it("creates a sandbox company, opens it and shows the sandbox banner", async () => {
    const fetcher = serve();
    render(<App />);
    await screen.findByRole("table", { name: companyZh["co.list"] });
    expect(screen.queryByText(bannerText, { exact: false })).toBeNull();
    fill(companyZh["co.code"], "sb1");
    fill(companyZh["co.name"], "Practice");
    fireEvent.click(screen.getByLabelText(companyZh["co.sandboxField"]));
    fireEvent.click(screen.getByRole("button", { name: companyZh["co.create"] }));
    expect(await screen.findByText(bannerText, { exact: false })).toBeTruthy();
    expect(window.location.hash).toBe("#/companies?company=SB1");
    const [[, init]] = posts(fetcher, "/api/v1/companies") as [[unknown, RequestInit]];
    expect(JSON.parse(String(init.body))).toEqual({
      code: "SB1",
      name: "Practice",
      currency: "CNY",
      scale: 2,
      year: new Date().getFullYear(),
      closeMode: "monthly-teaching",
      sandbox: true,
    });
  });

  it("keeps the input and shows the server's conflict for a code or currency-scale clash", async () => {
    serve(() => json(conflict, 409));
    render(<App />);
    await screen.findByRole("table", { name: companyZh["co.list"] });
    fill(companyZh["co.code"], "DEFAULT");
    fill(companyZh["co.name"], "Again");
    fireEvent.click(screen.getByRole("button", { name: companyZh["co.create"] }));
    expect((await screen.findByRole("alert")).textContent).toContain(companyZh["co.conflict"]);
    expect((screen.getByLabelText(companyZh["co.name"]) as HTMLInputElement).value).toBe("Again");
    expect(window.location.hash).toBe("#/companies");
  });

  it("shows no banner while a real company is open", async () => {
    serve();
    window.history.replaceState(null, "", "/#/companies?company=DEFAULT");
    render(<App />);
    await screen.findByRole("table", { name: companyZh["co.list"] });
    expect(screen.getByText(companyZh["co.selected"])).toBeTruthy();
    expect(screen.queryByText(bannerText, { exact: false })).toBeNull();
  });

  it("names the sandbox company a failed generation left behind, unlike a failure before creating one", async () => {
    serve(undefined, () => unavailable({ incompleteCompany: "TB01" }));
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyZh["tb.generate"] }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      companyZh["tb.incomplete"].replace("{code}", "TB01"),
    );
    const list = await screen.findByRole("table", { name: companyZh["tb.list"] });
    expect(await within(list).findByRole("link", { name: "TB01" })).toBeTruthy();
    expect(screen.getByRole("alert").textContent).not.toContain(
      companyZh["tb.completed"].slice(0, 3),
    );
    cleanup();

    serve(undefined, () =>
      unavailable({ incompleteCompany: "TB03", completedCompanies: "TB01,TB02" }),
    );
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyZh["tb.generate"] }));
    expect((await screen.findByRole("alert")).textContent).toContain(
      companyZh["tb.incomplete"].replace("{code}", "TB03") +
        companyZh["tb.completed"].replace("{list}", "TB01、TB02"),
    );
    cleanup();

    serve(undefined, undefined, unavailable({}));
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyZh["tb.generate"] }));
    const alert = (await screen.findByRole("alert")).textContent;
    expect(alert).toContain(masterZh["master.error"]);
    expect(alert).not.toContain("TB01");
  });

  it("generates TB01–TB04 and lets AI explain each sample with the scenario scope", async () => {
    const fetcher = serve();
    window.localStorage.setItem(
      preferenceStorageKey,
      JSON.stringify({ language: "en", theme: "green", teaching: true }),
    );
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyEn["tb.generate"] }));
    expect(
      await screen.findByText(
        /Created TB01 \(FA-1, FA-3, MA-4\), TB02 \(FA-2\), TB03 \(MA-3\), TB04 \(FA-37\)\./u,
      ),
    ).toBeTruthy();
    const list = await screen.findByRole("table", { name: companyEn["tb.list"] });
    const row = (await within(list).findByRole("link", { name: "TB01" })).closest("tr");
    expect(await screen.findByText(/Demo \/ practice data/u)).toBeTruthy();
    fireEvent.click(
      within(row as HTMLElement).getByRole("button", { name: `✦ ${companyEn["tb.explain"]}` }),
    );
    expect(await screen.findByText(interpretLabels.en.scopes.scenario.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    expect(await screen.findByText("演示讲解：FA-1")).toBeTruthy();
    const [[, init]] = posts(fetcher, "/api/v1/ai/interpret") as [[unknown, RequestInit]];
    expect(JSON.parse(String(init.body))).toEqual({
      company: "TB01",
      month: "2026-01",
      scope: { kind: "scenario", sample: "FA-1" },
      teaching: true,
      language: "en",
    });
    expect(posts(fetcher, "/api/v1/demo/textbook")).toHaveLength(1);
  });

  it("shows each sample's company and opens a calculator prefilled for the selected TBnn", async () => {
    serve();
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyZh["tb.generate"] }));
    const list = await screen.findByRole("table", { name: companyZh["tb.list"] });
    const ledger = (await within(list).findByRole("link", { name: "TB01" })).closest("tr");
    const open = (row: Element | null, id: string) =>
      within(row as HTMLElement).getByRole("link", {
        name: `${companyZh["co.open"]} ${id}`,
      });
    expect(open(ledger, "FA-1").getAttribute("href")).toBe("#/journals?company=TB01");
    const row = within(list).getByText(companyZh["tb.noData"]).closest("tr");
    // Generation opens TB01, the first company it created; a calculator uses the open one.
    await vi.waitFor(() =>
      expect(open(row, "MA-1").getAttribute("href")).toBe(
        "#/management/cvp?company=TB01&sample=MA-1",
      ),
    );
    expect(
      within(row as HTMLElement).getByRole("button", { name: `✦ ${companyZh["tb.explain"]}` }),
    ).toBeTruthy();
  });
  it("groups the samples under section titles and chapter headers (UI-20, D1257 ②)", async () => {
    serve();
    render(<App />);
    const list = await screen.findByRole("table", { name: companyZh["tb.list"] });
    const sections = await within(list).findAllByRole("heading", { level: 4 });
    expect(sections.map(({ textContent }) => textContent)).toEqual([
      "财务会计（FA） · 1 个样例",
      "管理会计（MA） · 1 个样例",
    ]);
    const chapters = within(list)
      .getAllByRole("rowheader")
      .filter((header) => header.getAttribute("scope") === "rowgroup")
      .map(({ textContent }) => textContent);
    expect(chapters).toEqual(["财务会计（FA） · 1 个样例", "3", "管理会计（MA） · 1 个样例", "3"]);
    expect(within(list).getByRole("rowheader", { name: /^MA-1 ·/u })).toBeTruthy();
  });
  it("titles the sections in English (UI-20, D1257 ③)", async () => {
    serve();
    window.localStorage.setItem(
      preferenceStorageKey,
      JSON.stringify({ language: "en", theme: "green", teaching: false }),
    );
    render(<App />);
    const list = await screen.findByRole("table", { name: companyEn["tb.list"] });
    const sections = await within(list).findAllByRole("heading", { level: 4 });
    expect(sections.map(({ textContent }) => textContent)).toEqual([
      "Financial accounting (FA) · 1 sample",
      "Management accounting (MA) · 1 sample",
    ]);
  });
  it("flags MA-4 of a pre-FAMA-09 host even when it is not on the loaded company page (D886)", async () => {
    const server = serve();
    const budget = { ...calculator, id: "MA-4", route: "/management/budget" };
    const legacy = { company: "TB09", samples: ["FA-1", "FA-3", "MA-4"], legacy: true };
    vi.stubGlobal("fetch", (path: string, init?: RequestInit) =>
      new URL(path, "http://localhost").pathname === "/api/v1/demo/textbook" && !init?.method
        ? json({ samples: [budget], hosts: [legacy] })
        : server(path, init),
    );
    render(<App />);
    expect(await screen.findByText(companyZh["tb.noBudget"])).toBeTruthy();
  });
  it.each([
    {
      open: "TB10",
      ma4: "TB09",
      hosts: [
        ["TB10", false, ["MA-3"]],
        ["TB09", true, ["MA-4"]],
      ],
    },
    {
      open: "TB09",
      ma4: "TB12",
      hosts: [
        ["TB12", false, ["MA-4"]],
        ["TB09", true, ["MA-4"]],
      ],
    },
  ] as const)(
    "judges MA-4's hint by its row's host $ma4 while $open is open (D886)",
    async ({ open, ma4, hosts }) => {
      window.history.replaceState(null, "", `/#/companies?company=${open}`);
      const server = serve();
      const [real] = (await (await server("/api/v1/companies")).json()).items;
      const budget = { ...calculator, id: "MA-4", kind: "ledger", route: "/management/budget" };
      const catalogue = hosts.map(([company, legacy, samples]) => ({ company, legacy, samples }));
      vi.stubGlobal("fetch", (path: string, init?: RequestInit) => {
        const route = new URL(path, "http://localhost").pathname;
        if (init?.method) return server(path, init);
        if (route === "/api/v1/demo/textbook") return json({ samples: [budget], hosts: catalogue });
        if (route === "/api/v1/companies")
          return json({
            items: [real, ...hosts.map(([code]) => ({ ...real, code, sandbox: true }))],
            nextCursor: null,
          });
        return server(path, init);
      });
      render(<App />);
      const list = await screen.findByRole("table", { name: companyZh["tb.list"] });
      const link = await within(list).findByRole("link", { name: `${companyZh["co.open"]} MA-4` });
      expect(link.getAttribute("href")).toBe(`#/management/budget?company=${ma4}`);
      const row = link.closest("tr");
      expect(within(row as HTMLElement).queryByText(companyZh["tb.noBudget"]) !== null).toBe(
        ma4 === "TB09",
      );
    },
  );
});
