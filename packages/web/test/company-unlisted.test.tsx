// COMPANY-SWITCHER-01 (D966): a `?company=` on a company page not loaded yet is "not on the loaded
// pages" in the app bar and on every page, never "not found"; "not found" only once every page is
// read. A failed later page is retried from its own cursor. Keyboard only: Tab, then Enter.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import { App } from "../src/App.tsx";
import { missingCompany, unlistedCompany } from "../src/companies/company-lookup.tsx";
import { budgetZh } from "../src/management/budget-labels.ts";
import { cvpZh } from "../src/management/cvp-labels.ts";
import { varianceZh } from "../src/management/variance-labels.ts";
import { companyEn, companyZh } from "../src/ui/company-labels.ts";
import { masterEn, masterZh } from "../src/ui/master-labels.ts";
import { prefer, press, tabTo } from "./bank-reconciliation-support.ts";
import { calculator, conflict, json } from "./companies-stub.ts";

const COMPANIES = "/api/v1/companies";
const company = (code: string): CompanyDto => ({
  code,
  name: `Company ${code}`,
  currency: "CNY",
  scale: 2,
  year: 2026,
  closeMode: "monthly-teaching",
  sandbox: false,
  revision: 1,
});
/** The first page: 100 companies ending with TB01; TB02 is on the second. */
const firstPage = [
  ...Array.from({ length: 99 }, (_, n) => company(`C${String(n).padStart(3, "0")}`)),
  company("TB01"),
];

type Plan = { pages?: 1 | 2; fail?: "first" | "next"; hold?: Promise<void> };

/** The server: one or two company pages; `fail` answers that page's first read 500. */
function serve({ pages = 2, fail, hold }: Plan = {}) {
  let failing = fail;
  const fetcher = vi.fn<typeof fetch>(async (path) => {
    const url = new URL(String(path), "http://localhost");
    if (url.pathname === "/api/v1/demo/textbook") return json({ samples: [calculator], hosts: [] });
    if (url.pathname === "/api/v1/ai/status") return json({ provider: "demo", modes: [] });
    if (url.pathname !== COMPANIES) return json(conflict, 404);
    const cursor = url.searchParams.get("cursor");
    if (failing === (cursor ? "next" : "first")) {
      failing = undefined;
      return json({}, 500);
    }
    if (!cursor) return json({ items: firstPage, nextCursor: pages === 2 ? "TB01" : null });
    await hold;
    return json({ items: [company("TB02")], nextCursor: null });
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}

const cursors = () =>
  vi
    .mocked(fetch)
    .mock.calls.map(([path]) => new URL(String(path), "http://x"))
    .filter((url) => url.pathname === COMPANIES)
    .map((url) => url.searchParams.get("cursor"));
const appBar = () => document.getElementById("workspace-company") as HTMLSelectElement | null;
const placeholder = () => appBar()?.selectedOptions[0]?.textContent;
const neverNotFound = () => expect(document.body.textContent).not.toMatch(/找不到|not found/iu);

function open(path: string, language: "zh" | "en" = "zh", theme: "red" | "green" = "red") {
  prefer(language, false, theme);
  window.history.replaceState(null, "", `/#${path}`);
  render(<App />);
}

/** The page shows TB02 and the app bar has chosen it; no sentence about the code is left. */
async function showsTb02(title: string) {
  expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
  await vi.waitFor(() => expect(appBar()?.value).toBe("TB02"));
  // UI-16 (D996): the app bar select names the full company, also when narrowed to an ellipsis.
  expect(appBar()?.title).toBe("TB02 · Company TB02");
  expect(screen.queryByText(unlistedCompany("zh", "TB02"))).toBeNull();
}

const pages = [
  { name: "a CompanyPage page (CVP)", path: "/management/cvp", title: cvpZh["cvp.title"] },
  { name: "Budget", path: "/management/budget", title: budgetZh["budget.title"] },
  { name: "Variance", path: "/management/variance", title: varianceZh["variance.title"] },
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("a ?company= on a page not loaded yet (COMPANY-SWITCHER-01)", () => {
  it.each([
    ["zh", "red", companyZh],
    ["en", "green", companyEn],
  ] as const)(
    "app bar and catalogue say the same unlisted sentence (%s, %s)",
    async (language, theme, t) => {
      serve();
      open("/companies?company=TB02", language, theme);
      const sentence = unlistedCompany(language, "TB02");
      expect(sentence).toBe(t["tb.unlistedCompany"].replace("{code}", "TB02"));
      await vi.waitFor(() => expect(placeholder()).toBe(sentence));
      expect(appBar()?.value).toBe("");
      expect(appBar()?.title).toBe("");
      const said = await vi.waitFor(() => {
        const found = screen.getAllByText(sentence);
        expect(found.map((element) => element.tagName)).toEqual(["OPTION", "SPAN"]);
        return found;
      });
      expect(said[1]?.closest("[role=status]")?.className).toBe("message-bar info");
      neverNotFound();
    },
  );

  describe.each(pages)("on $name", ({ path, title }) => {
    it("is a status with Load more, then shows the company once its page loads", async () => {
      serve();
      open(`${path}?company=TB02`);
      const status = await screen.findByText(unlistedCompany("zh", "TB02"), { selector: "div" });
      expect(status.closest("[role=status]")?.className).toBe("message-bar info");
      expect(screen.queryByRole("alert")).toBeNull();
      await vi.waitFor(() => expect(placeholder()).toBe(unlistedCompany("zh", "TB02")));
      neverNotFound();
      tabTo(masterZh["master.loadMore"]);
      press("Enter");
      await showsTb02(title);
      expect(cursors()).toEqual([null, "TB01"]);
    });

    it("retries a failed second page from its own cursor", async () => {
      serve({ fail: "next" });
      open(`${path}?company=TB02`);
      await screen.findByText(unlistedCompany("zh", "TB02"), { selector: "div" });
      tabTo(masterZh["master.loadMore"]);
      press("Enter");
      const alert = await screen.findByRole("alert");
      expect([alert.className, alert.textContent]).toEqual([
        "message-bar danger",
        `×${masterZh["master.error"]} ${masterZh["master.retry"]}`,
      ]);
      expect(placeholder()).toBe(unlistedCompany("zh", "TB02"));
      neverNotFound();
      tabTo(masterZh["master.retry"]);
      press("Enter");
      await showsTb02(title);
      expect(cursors()).toEqual([null, "TB01", "TB01"]);
    });

    it("retries a failed first page by reading it again", async () => {
      serve({ fail: "first" });
      open(`${path}?company=TB02`);
      expect((await screen.findByRole("alert")).textContent).toContain(masterZh["master.error"]);
      tabTo(masterZh["master.retry"]);
      press("Enter");
      await screen.findByText(unlistedCompany("zh", "TB02"), { selector: "div" });
      expect(cursors()).toEqual([null, null]);
      tabTo(masterZh["master.loadMore"]);
      press("Enter");
      await showsTb02(title);
    });

    it("says not found once every page is read and none has the code", async () => {
      serve({ pages: 1 });
      open(`${path}?company=ZZ`);
      const alert = await screen.findByRole("alert");
      expect([alert.className, alert.textContent]).toEqual([
        "message-bar danger",
        `×${missingCompany("zh", "ZZ")}`,
      ]);
      await vi.waitFor(() => expect(placeholder()).toBe(missingCompany("zh", "ZZ")));
    });
  });

  it.each([
    ["zh", "red", masterZh],
    ["en", "green", masterEn],
  ] as const)(
    "never says not found while the second page is on its way (%s)",
    async (language, theme, master) => {
      let release = () => {};
      serve({ hold: new Promise((resolve) => (release = resolve)) });
      open("/management/cvp?company=TB02", language, theme);
      await screen.findByText(unlistedCompany(language, "TB02"), { selector: "div" });
      tabTo(master["master.loadMore"]);
      press("Enter");
      await vi.waitFor(() => expect(cursors()).toEqual([null, "TB01"]));
      expect(placeholder()).toBe(unlistedCompany(language, "TB02"));
      neverNotFound();
      release();
      await vi.waitFor(() => expect(appBar()?.value).toBe("TB02"));
      neverNotFound();
    },
  );

  it.each([
    ["zh", companyZh],
    ["en", companyEn],
  ] as const)("the catalogue says not found in the app bar's words (%s)", async (language, t) => {
    serve({ pages: 1 });
    open("/companies?company=ZZ", language);
    const sentence = missingCompany(language, "ZZ");
    expect(t["tb.missingCompany"].replace("{code}", "ZZ")).toBe(sentence);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain(sentence);
    expect(within(alert).getByRole("button", { name: t["tb.chooseCompany"] })).toBeTruthy();
    await vi.waitFor(() => expect(placeholder()).toBe(sentence));
  });
});
