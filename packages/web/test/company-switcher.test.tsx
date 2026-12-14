// FAMA-02c (D842): the app bar's company switcher. It defaults to the first real company, groups
// sandbox companies under "演示与练习", rewrites only `?company=` (the page stays, every other
// parameter goes), links keep the company, and the open page's leave guard can cancel a switch.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { App } from "../src/App.tsx";
import { useIntent } from "../src/ai-command/use-intent.ts";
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

const served: Record<string, unknown> = {
  "/api/v1/companies": { items: companies, nextCursor: null },
  "/api/v1/ai/status": { provider: "demo", modes: ["intent"] },
};
const stubCompanies = () => {
  const fetch = vi.fn<typeof globalThis.fetch>(async (path) => {
    const body = served[new URL(String(path), "http://localhost").pathname];
    return body ? new Response(JSON.stringify(body)) : new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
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

  it("keeps the company on the CVP link (review 6154163743)", async () => {
    open("#/companies?company=B");
    await waitFor(async () => expect((await switcher()).value).toBe("B"));
    // NAV-01b: management starts collapsed.
    const management = new RegExp(`^${label("zh", "shell.nav.management")}`, "u");
    fireEvent.click(screen.getByRole("button", { name: management }));
    const cvp = screen.getByRole("link", { name: label("zh", "shell.cvp") });
    expect(cvp.getAttribute("href")).toBe("#/management/cvp?company=B");
  });

  it("leaves an unlisted ?company= unchosen and names it, never showing another company (D858)", async () => {
    open("#/companies?company=NOPE");
    const select = await switcher();
    expect(select.value).toBe("");
    expect(select.selectedOptions[0]?.textContent).toBe("找不到公司 NOPE");
    await choose("B");
    expect(window.location.hash).toBe("#/companies?company=B");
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

  it("follows ?company= when listed and names no company for an unlisted one (D858)", async () => {
    const listed = probe("/?company=TB01");
    await waitFor(() => expect(listed.textContent).toBe("TB01"));
    cleanup();
    const unknown = probe("/?company=NOPE");
    await waitFor(() => expect(unknown.textContent).toBe("none"));
  });
});

let intent: ReturnType<typeof useIntent> | undefined;
function IntentProbe() {
  intent = useIntent();
  return <output>{intent.company || "—"}</output>;
}

describe("command bar company (FAMA-02c, D858)", () => {
  it("resolves like the app bar: an unlisted ?company= is shown as none and never sent", async () => {
    const fetch = stubCompanies();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={["/?company=NOPE"]}>
          <IntentProbe />
          <Probe />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const [bar, active] = screen.getAllByRole("status");
    await waitFor(() => expect(active?.textContent).toBe("none"));
    await waitFor(() => expect(intent?.ready).toBe(true));
    act(() => intent?.setPrompt("服务收入 5,000 元"));
    expect(bar?.textContent).toBe("—");
    expect(intent?.sendable).toBe(false);
    await act(() => intent?.send());
    const paths = fetch.mock.calls.map(
      ([path]) => new URL(String(path), "http://localhost").pathname,
    );
    expect(paths).not.toContain("/api/v1/ai/intent");
  });
});
