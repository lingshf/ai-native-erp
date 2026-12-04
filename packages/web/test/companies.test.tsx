import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { companyEn, companyZh } from "../src/ui/company-labels.ts";
import { masterZh } from "../src/ui/master-labels.ts";
import { preferenceStorageKey } from "../src/ui/preferences.ts";

const real: CompanyDto = {
  code: "DEFAULT",
  name: "Teaching",
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
};
const sample = {
  id: "FA-1",
  title: "Service company accounting cycle",
  month: "2026-01",
  kind: "ledger",
  route: "/journals",
  steps: 12,
  references: [{ book: "OpenStax Principles of Accounting, Volume 1", chapters: ["3", "4", "5"] }],
};
const calculator = {
  ...sample,
  id: "MA-1",
  title: "Cost-volume-profit",
  kind: "calculator",
  route: "/management/cvp",
  steps: 0,
};
/** FAMA-09 (D880): one generation creates three companies; TB01 holds FA-1. */
const hosted = { TB01: ["FA-1", "FA-3", "MA-4"], TB02: ["FA-2"], TB03: ["MA-3"] };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const conflict = {
  code: "CONFLICT",
  messageKey: "api.error.conflict",
  params: {},
  fieldErrors: [],
  requestId: "00000000-0000-4000-8000-000000000001",
  retryable: false,
};
const bannerText = "演示 / 练习数据，不是真实账务";

const unavailable = (params: Record<string, string>) =>
  json({ ...conflict, code: "UNAVAILABLE", messageKey: "api.error.unavailable", params }, 503);

/**
 * The server as the page sees it: a company list that create and generate append to. `generated`
 * answers a generation that created TB01–TB03; a pre-creation failure answers before it does.
 */
function serve(
  create: (body: CompanyDto) => Response = (body) => json(body, 201),
  generated: (companies: CompanyDto[]) => Response = (companies) =>
    json(
      {
        companies: companies.map((company) => ({
          company,
          samples: hosted[company.code as keyof typeof hosted],
        })),
      },
      201,
    ),
  preCreation?: Response,
) {
  const companies: CompanyDto[] = [real];
  const fetcher = vi.fn<typeof fetch>(async (path, init) => {
    const url = new URL(String(path), "http://localhost");
    const body = init?.body ? JSON.parse(String(init.body)) : undefined;
    if (url.pathname === "/api/v1/companies" && init?.method === "POST") {
      const answer = create({ ...body, sandbox: body.sandbox, revision: 1 });
      if (answer.ok) companies.push({ ...body, revision: 1 });
      return answer;
    }
    if (url.pathname === "/api/v1/companies") return json({ items: companies, nextCursor: null });
    if (url.pathname === "/api/v1/demo/textbook" && init?.method === "POST") {
      if (preCreation) return preCreation;
      const created = Object.keys(hosted).map((code) => ({
        ...real,
        code,
        name: `Teaching samples ${code}`,
        sandbox: true,
      }));
      companies.push(...created);
      return generated(created);
    }
    if (url.pathname === "/api/v1/demo/textbook") {
      const codes = companies.map(({ code }) => code).filter((code) => code in hosted);
      const hosts = codes.reverse().map((code) => ({
        company: code,
        samples: hosted[code as keyof typeof hosted],
      }));
      return json({ samples: [sample, calculator], hosts });
    }
    if (url.pathname === "/api/v1/ai/status")
      return json({ provider: "demo", modes: ["draft", "explain", "intent", "interpret"] });
    if (url.pathname === "/api/v1/ai/interpret")
      return json({ status: "answer", text: "演示讲解：FA-1" });
    return json(conflict, 404);
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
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
    cleanup();

    serve(undefined, undefined, unavailable({}));
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyZh["tb.generate"] }));
    const alert = (await screen.findByRole("alert")).textContent;
    expect(alert).toContain(masterZh["master.error"]);
    expect(alert).not.toContain("TB01");
  });

  it("generates TB01–TB03 and lets AI explain each sample with the scenario scope", async () => {
    const fetcher = serve();
    window.localStorage.setItem(
      preferenceStorageKey,
      JSON.stringify({ language: "en", theme: "green", teaching: true }),
    );
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: companyEn["tb.generate"] }));
    expect(
      await screen.findByText(/Created TB01 \(FA-1, FA-3, MA-4\), TB02 \(FA-2\), TB03 \(MA-3\)\./u),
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
        name: companyZh["tb.openSample"].replace("{sample}", id),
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
});
