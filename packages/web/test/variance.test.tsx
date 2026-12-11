// FAMA-07 (D863): the standard cost variance page over a stubbed API; every request is recorded.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma2Rounding, ma2StandardCost as sample } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { ma2Inputs } from "../src/management/variance-inputs.tsx";
import { varianceEn, varianceZh } from "../src/management/variance-labels.ts";
import { bodies, prefer } from "./cvp-stub.ts";
import { rejected, serveVariance, varianceCodes } from "./variance-stub.ts";

beforeEach(() => window.history.replaceState(null, "", "/#/management/variance"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const zh = varianceZh;
/** Sets the entry date and loads MA-2; resolves to the result table. */
async function loadMa2(t: typeof zh | typeof varianceEn = zh) {
  fireEvent.change(await screen.findByLabelText(t["variance.date"]), {
    target: { value: "2026-01-31" },
  });
  fireEvent.click(screen.getByRole("button", { name: t["variance.sample"] }));
  return await screen.findByRole("table", { name: t["variance.result"] });
}
/** Focuses a role's account field, types `text` and resolves to its open option list. */
async function search(role: keyof typeof varianceCodes, text = "") {
  const field = await screen.findByRole("combobox", { name: zh[`variance.${role}`] });
  fireEvent.focus(field);
  if (text) fireEvent.change(field, { target: { value: text } });
  return screen.getByRole("listbox", { name: zh[`variance.${role}`] });
}
async function chooseAll() {
  for (const [role, code] of Object.entries(varianceCodes)) {
    const list = await search(role as keyof typeof varianceCodes, code);
    fireEvent.mouseDown(
      await within(list).findByRole("option", { name: `${code} · Account ${code}` }),
    );
  }
  fireEvent.click(screen.getByRole("button", { name: zh["variance.fill"] }));
}
/** Lets any request a render would start go out before requests are counted. */
const settled = () => new Promise((resolve) => setTimeout(resolve, 300));
const accountReads = (fetcher: ReturnType<typeof serveVariance>) =>
  fetcher.mock.calls
    .map(([url]) => new URL(String(url), "http://localhost"))
    .filter((url) => url.pathname === "/api/v1/accounts")
    .map((url) => url.searchParams.get("cursor"));

describe("standard cost variance page (FAMA-07)", () => {
  it("keeps the page's MA-2 sample equal to the textbook's", () => {
    expect(ma2Inputs).toEqual(sample.inputs);
  });

  it("is linked after budget vs actual and shows MA-2 with words, not only colour", async () => {
    const fetcher = serveVariance();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    const links = within(group).getAllByRole("link");
    const names = links.map((link) => link.textContent);
    const variance = names.indexOf("标准成本差异");
    expect(variance).toBeGreaterThan(names.indexOf("预算与实际"));
    expect(names.indexOf("预算与实际")).toBeGreaterThanOrEqual(0);
    expect(links[variance]?.getAttribute("href")).toBe("#/management/variance");
    expect(await screen.findByRole("complementary", { name: zh["variance.teachingTitle"] }));
    const rows = within(await loadMa2()).getAllByRole("row");
    expect(rows.slice(1).map((row) => row.textContent)).toEqual([
      "材料价格差异−1,050.00有利",
      "材料数量差异1,500.00不利",
      "人工工资率差异520.00不利",
      "人工效率差异800.00不利",
    ]);
    expect(bodies(fetcher, "/api/v1/ma/variance")).toEqual([
      { company: "DEFAULT", date: "2026-01-31", inputs: sample.inputs },
    ]);
  });

  it.each([
    ["zh", zh, ["材料价格差异−0.01持平（按未舍入差异判定）", "材料数量差异0.01不利"]],
    [
      "en",
      varianceEn,
      [
        "Materials price variance−0.01Even (judged before rounding)",
        "Materials quantity variance0.01Unfavourable",
      ],
    ],
  ] as const)(
    "%s: says a verdict was judged before rounding only where the sign differs (D1157)",
    async (language, t, expected) => {
      serveVariance(undefined, 0, ma2Rounding);
      prefer(language, true);
      render(<App />);
      const rows = within(await loadMa2(t)).getAllByRole("row");
      expect(rows.slice(1, 3).map((row) => row.textContent)).toEqual(expected);
    },
  );

  it("reads accounts only on focus, offers active manual ones, fills Journals unsaved", async () => {
    const fetcher = serveVariance();
    render(<App />);
    await loadMa2();
    expect(accountReads(fetcher)).toEqual([]);
    const list = await search("materials");
    await within(list).findByRole("option", { name: /^1403/u });
    expect(within(list).queryByRole("option", { name: /^5405/u })).toBeNull();
    expect(within(list).queryByRole("option", { name: /^1122/u })).toBeNull();
    await chooseAll();
    await vi.waitFor(() => expect(window.location.hash).toBe("#/journals?company=DEFAULT"));
    expect(bodies(fetcher, "/api/v1/ma/variance").at(-1)).toEqual({
      company: "DEFAULT",
      date: "2026-01-31",
      inputs: sample.inputs,
      accounts: varianceCodes,
    });
    const posts = fetcher.mock.calls.filter(([, init]) => init?.method === "POST");
    expect(posts.map(([url]) => String(url))).toEqual([
      "/api/v1/ma/variance",
      "/api/v1/ma/variance",
    ]);
  });

  it("reads one page on focus; typing a code already read adds no request (PG-05)", async () => {
    const fetcher = serveVariance(undefined, 250);
    render(<App />);
    await loadMa2();
    const list = await search("materials");
    await vi.waitFor(() => expect(within(list).getAllByRole("option")).toHaveLength(20));
    await within(await search("materials", "6000")).findByRole("option", { name: /^6000/u });
    await settled();
    expect(accountReads(fetcher)).toEqual([null]);
  });

  it("with no match stops after the read page and offers only Load more (PG-05)", async () => {
    const fetcher = serveVariance(undefined, 250);
    render(<App />);
    await loadMa2();
    await search("materials");
    await screen.findAllByRole("option");
    await search("materials", "9999");
    expect(screen.getByRole("status").textContent).toBe(zh["variance.noMatch"]);
    await settled();
    expect(accountReads(fetcher)).toEqual([null]);
    fireEvent.click(screen.getByRole("button", { name: zh["variance.loadMore"] }));
    await screen.findByRole("button", { name: zh["variance.loadMore"] });
    await settled();
    expect(accountReads(fetcher)).toEqual([null, "6099"]);
    expect(screen.getByRole("status").textContent).toBe(zh["variance.noMatch"]);
  });

  it("finds a second-page account through Load more (PG-05)", async () => {
    const fetcher = serveVariance(undefined, 150);
    render(<App />);
    await loadMa2();
    await search("materials");
    await screen.findAllByRole("option");
    await search("materials", "1403");
    fireEvent.click(screen.getByRole("button", { name: zh["variance.loadMore"] }));
    const list = screen.getByRole("listbox", { name: zh["variance.materials"] });
    fireEvent.mouseDown(await within(list).findByRole("option", { name: /^1403/u }));
    expect(accountReads(fetcher)).toEqual([null, "6099"]);
    expect(
      screen.getByRole<HTMLInputElement>("combobox", { name: zh["variance.materials"] }).value,
    ).toBe("1403");
    expect(screen.queryByRole("button", { name: zh["variance.loadMore"] })).toBeNull();
  });
  it("keeps keyboard focus on Load more while it reads and hands it back at the end (PG-04)", async () => {
    const fetcher = serveVariance(undefined, 250);
    let release = () => {};
    vi.stubGlobal("fetch", async (...call: Parameters<typeof fetch>) => {
      if (String(call[0]).includes("cursor=")) await new Promise<void>((go) => (release = go));
      return fetcher(...call);
    });
    render(<App />);
    await loadMa2();
    await search("materials");
    await screen.findAllByRole("option");
    await search("materials", "9999");
    const field = screen.getByRole("combobox", { name: zh["variance.materials"] });
    const more = screen.getByRole("button", { name: zh["variance.loadMore"] });
    const press = async () => {
      more.focus();
      fireEvent.click(more);
      await vi.waitFor(() => expect(more.getAttribute("aria-busy")).toBe("true"));
      expect(more.getAttribute("aria-disabled")).toBe("true");
      expect(document.activeElement).toBe(more);
      release();
    };
    await press();
    await vi.waitFor(() => expect(more.hasAttribute("aria-busy")).toBe(false));
    expect(document.activeElement).toBe(more);
    await press();
    await vi.waitFor(() => expect(more.isConnected).toBe(false));
    expect(document.activeElement).toBe(field);
    expect(accountReads(fetcher)).toEqual([null, "6099", "6199"]);
  });
  it("shows a line's preview error at its account and any other path at the top", async () => {
    serveVariance(() =>
      rejected([
        { path: "lines.2.account", messageKey: "api.error.journals.account" },
        { path: "date", messageKey: "api.error.journals.period" },
      ]),
    );
    render(<App />);
    await loadMa2();
    await chooseAll();
    const field = screen.getByRole("combobox", { name: zh["variance.materialsQuantity"] });
    await vi.waitFor(() => expect(field.getAttribute("aria-invalid")).toBe("true"));
    const describedBy = field.getAttribute("aria-describedby") ?? "";
    expect(document.getElementById(describedBy)?.textContent).toBe(
      zh["variance.journal.account"].replace("{field}", zh["variance.materialsQuantity"]),
    );
    const top = `${zh["variance.notPosted"]} ${zh["variance.journal.period"]}`;
    const alerts = screen.getAllByRole("alert").map((alert) => alert.textContent ?? "");
    expect(alerts.some((text) => text.endsWith(top))).toBe(true);
    expect(window.location.hash).toBe("#/management/variance");
  });

  it("lets AI interpret only the calculated inputs, in English", async () => {
    const fetcher = serveVariance();
    prefer("en", false);
    render(<App />);
    await loadMa2(varianceEn);
    expect(
      screen.queryByRole("complementary", { name: varianceEn["variance.teachingTitle"] }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^✦ AI/u }));
    expect(await screen.findByText(interpretLabels.en.scopes.variance.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    expect(await screen.findByText("演示解读：MA-2")).toBeTruthy();
    expect(bodies(fetcher, "/api/v1/ai/interpret")).toEqual([
      {
        company: "DEFAULT",
        month: "2026-01",
        scope: { kind: "variance", inputs: sample.inputs },
        teaching: false,
        language: "en",
      },
    ]);
  });
});
