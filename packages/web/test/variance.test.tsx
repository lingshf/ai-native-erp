// FAMA-07 (D863): the standard cost variance page over a stubbed API; every request is recorded.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma2StandardCost as sample } from "@erp/core/textbook";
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
async function chooseAll() {
  for (const [role, code] of Object.entries(varianceCodes)) {
    const select = await screen.findByLabelText(zh[`variance.${role}` as keyof typeof zh]);
    await within(select).findByRole("option", { name: `${code} · Account ${code}` });
    fireEvent.change(select, { target: { value: code } });
  }
  fireEvent.click(screen.getByRole("button", { name: zh["variance.fill"] }));
}

describe("standard cost variance page (FAMA-07)", () => {
  it("keeps the page's MA-2 sample equal to the textbook's", () => {
    expect(ma2Inputs).toEqual(sample.inputs);
  });

  it("is linked after budget vs actual and shows MA-2 with words, not only colour", async () => {
    const fetcher = serveVariance();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "只读报表" });
    const links = within(group).getAllByRole("link");
    expect(links.at(-1)?.textContent).toBe("标准成本差异");
    expect(links.at(-1)?.getAttribute("href")).toBe("#/management/variance");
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

  it("lists only active manual accounts and fills the candidate into Journals unsaved", async () => {
    const fetcher = serveVariance();
    render(<App />);
    await loadMa2();
    const select = await screen.findByLabelText(zh["variance.materials"]);
    await within(select).findByRole("option", { name: /^1403/u });
    expect(within(select).queryByRole("option", { name: /^5405/u })).toBeNull();
    expect(within(select).queryByRole("option", { name: /^1122/u })).toBeNull();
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
    const select = screen.getByLabelText(zh["variance.materialsQuantity"]);
    await vi.waitFor(() => expect(select.getAttribute("aria-invalid")).toBe("true"));
    const describedBy = select.getAttribute("aria-describedby") ?? "";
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
