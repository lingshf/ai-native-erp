// FAMA-02c (D842): the app bar's company switcher. It defaults to the first real company, groups
// sandbox companies under "演示与练习", rewrites only `?company=` (the page stays, every other
// parameter goes), links keep the company, and the open page's leave guard can cancel a switch.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { App } from "../src/App.tsx";
import { useActiveCompany } from "../src/companies/use-active-company.ts";
import { guardHistory } from "../src/leave-guard-history.ts";
import { label } from "../src/ui/index.ts";

const company = (code: string, sandbox = false): CompanyDto => ({
  code,
  name: `Company ${code}`,
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox,
  revision: 1,
});
// The sandbox comes first on purpose: the default must still be the first real company.
const companies = [company("TB01", true), company("DEFAULT"), company("B")];

const stubCompanies = () =>
  vi.stubGlobal(
    "fetch",
    vi.fn<typeof fetch>(async (path) =>
      new URL(String(path), "http://localhost").pathname === "/api/v1/companies"
        ? new Response(JSON.stringify({ items: companies, nextCursor: null }))
        : new Response("{}", { status: 404 }),
    ),
  );
function open(hash: string) {
  window.history.replaceState(null, "", `/${hash}`);
  stubCompanies();
  render(<App />);
}
const switcher = () => screen.findByLabelText<HTMLSelectElement>("当前公司");
const choose = async (code: string) =>
  fireEvent.change(await switcher(), { target: { value: code } });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("app bar company switcher (FAMA-02c)", () => {
  it("defaults to the first real company and groups sandbox companies apart", async () => {
    open("#/companies");
    const select = await switcher();
    await waitFor(() => expect(select.value).toBe("DEFAULT"));
    const group = select.querySelector("optgroup");
    expect(group?.label).toBe("演示与练习");
    expect([...(group?.querySelectorAll("option") ?? [])].map((option) => option.value)).toEqual([
      "TB01",
    ]);
    expect(
      [...select.querySelectorAll<HTMLOptionElement>(":scope > option")].map(
        (option) => option.value,
      ),
    ).toEqual(["DEFAULT", "B"]);
  });

  it("rewrites only the company, keeps the page, and links follow it", async () => {
    open("#/companies?company=DEFAULT&zzz=1");
    await waitFor(async () => expect((await switcher()).value).toBe("DEFAULT"));
    await choose("B");
    expect(window.location.hash).toBe("#/companies?company=B");
    expect((await switcher()).value).toBe("B");
    const accounts = screen.getByRole("link", { name: label("zh", "master.title") });
    expect(accounts.getAttribute("href")).toBe("#/accounts?company=B");
  });

  it("stays on the company when the open page's leave guard is cancelled", async () => {
    open("#/companies?company=DEFAULT");
    await waitFor(async () => expect((await switcher()).value).toBe("DEFAULT"));
    const asked = vi.fn(() => false);
    const guard = guardHistory(asked);
    try {
      await choose("B");
      expect(asked).toHaveBeenCalledTimes(1);
      expect(window.location.hash).toBe("#/companies?company=DEFAULT");
      expect((await switcher()).value).toBe("DEFAULT");
    } finally {
      guard.dispose();
    }
  });
});

function Probe() {
  const { company, ready } = useActiveCompany();
  return <output>{ready ? (company ?? "none") : "loading"}</output>;
}
const probe = (entry: string) => {
  stubCompanies();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[entry]}>
        <Probe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return screen.getByRole("status");
};

describe("useActiveCompany (FAMA-02c)", () => {
  it("is not ready until the company list loads, then names the first real company", async () => {
    const shown = probe("/");
    expect(shown.textContent).toBe("loading");
    await waitFor(() => expect(shown.textContent).toBe("DEFAULT"));
  });

  it("follows ?company= when listed and falls back to the first real company otherwise", async () => {
    const listed = probe("/?company=TB01");
    await waitFor(() => expect(listed.textContent).toBe("TB01"));
    cleanup();
    const unknown = probe("/?company=NOPE");
    await waitFor(() => expect(unknown.textContent).toBe("DEFAULT"));
  });
});
