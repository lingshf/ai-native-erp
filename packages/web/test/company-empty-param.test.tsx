// FAMA-02c (D858 ⑧, review 6154756870): an empty `?company=` names no listed company, exactly like
// `?company=NOPE`. Every company page leaves its picker unchosen and sends no request for any
// company; only a missing parameter takes the default (the control case).
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { App } from "../src/App.tsx";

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
const companies = [company("TB01", true), company("DEFAULT"), company("BETA")];
const namesCompany = /DEFAULT|BETA|TB01/;

const pages = [
  ["/accounts", "master-company"],
  ["/dimensions", "dimension-company"],
  ["/journals", "journal-company"],
  ["/events", "business-company"],
  ["/fx-rates", "fx-company"],
  ["/fx-revaluations", "fxr-company"],
  ["/inventory", "inv-company"],
  ["/tax-settlements", "tax-company"],
  ["/trade", "trade-company"],
  ["/trade-adjustments", "tadj-company"],
  ["/trade-quotes", "tquo-company"],
  ["/trade-orders", "tord-company"],
  ["/trade-invoices", "tinv-company"],
  ["/trade-settlements", "tset-company"],
  ["/trade-reports", "trpt-company"],
  ["/period-close", "close-company"],
  ["/ledger", "ledger-company"],
] as const;

function open(hash: string) {
  window.history.replaceState(null, "", `/${hash}`);
  const fetch = vi.fn<typeof globalThis.fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/companies")
      return new Response(JSON.stringify({ items: companies, nextCursor: null }));
    return new Response("{}", { status: 404 });
  });
  vi.stubGlobal("fetch", fetch);
  render(<App />);
  return () => fetch.mock.calls.map(([path]) => String(path));
}
const picker = (id: string) =>
  waitFor(() => {
    const select = document.getElementById(id) as HTMLSelectElement | null;
    expect(select?.querySelector("option[value='DEFAULT']")).toBeTruthy();
    return select as HTMLSelectElement;
  });
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("empty ?company= on every company page (D858 ⑧)", () => {
  it.each(pages)("%s: a missing company opens DEFAULT (control)", async (path, id) => {
    const requests = open(`#${path}`);
    await waitFor(async () => expect((await picker(id)).value).toBe("DEFAULT"));
    await waitFor(() => expect(requests().some((url) => namesCompany.test(url))).toBe(true));
  });

  it.each(pages)(
    "%s: an empty company is unlisted: no company chosen, nothing sent",
    async (path, id) => {
      const requests = open(`#${path}?company=`);
      const app = await waitFor(() => {
        const select = document.getElementById("workspace-company") as HTMLSelectElement | null;
        expect(select?.selectedOptions[0]?.textContent).toBe("找不到公司 ");
        return select as HTMLSelectElement;
      });
      // Trade reports mount their picker with a company only; without one they show an alert.
      if (path === "/trade-reports") await screen.findByRole("alert");
      else expect((await picker(id)).value).toBe("");
      await settle();
      if (path !== "/trade-reports")
        expect((document.getElementById(id) as HTMLSelectElement).value).toBe("");
      expect(app.value).toBe("");
      expect(requests().filter((url) => namesCompany.test(url))).toEqual([]);
      expect(window.location.hash).toBe(`#${path}?company=`);
    },
  );
});
