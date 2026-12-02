// FAMA-06 (D862): the departmental P&L page over a stubbed API; every request is recorded.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { JournalDraftDto } from "@erp/core/contracts/journals";
import { takeAiHandoff, watchAiHandoff } from "../src/ai-handoff.ts";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { segmentsEn, segmentsZh } from "../src/management/segments-labels.ts";
import { bodies, prefer } from "./cvp-stub.ts";
import { dept, fieldError, ma3Draft, ma3Report, project, serveSegments } from "./segments-stub.ts";

const zh = segmentsZh;
const reads = (fetcher: ReturnType<typeof serveSegments>) =>
  fetcher.mock.calls
    .map(([url]) => new URL(String(url), "http://localhost"))
    .filter((url) => url.pathname === "/api/v1/ma/segments")
    .map((url) => `${url.searchParams.get("month")} ${url.searchParams.get("dimension")}`);
const driver = (value: string, amount: string) =>
  fireEvent.change(screen.getByLabelText(zh["seg.driver"].replace("{value}", value)), {
    target: { value: amount },
  });
const propose = () => screen.getByRole("button", { name: zh["seg.propose"] });

beforeEach(() => window.history.replaceState(null, "", "/#/management/segments"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("departmental P&L page (FAMA-06)", () => {
  it("shows MA-3 by department from the reports menu and reads again per month", async () => {
    const fetcher = serveSegments();
    prefer("zh", true);
    render(<App />);
    const group = await screen.findByRole("group", { name: "只读报表" });
    expect(within(group).getByRole("link", { name: "分摊与部门损益" }).getAttribute("href")).toBe(
      "#/management/segments",
    );
    expect(await screen.findByRole("complementary", { name: zh["seg.teachingTitle"] }));
    const table = await screen.findByRole("table", { name: /Department · 2026-02/u });
    const row = (name: RegExp) => within(table).getByRole("row", { name });
    expect(row(/ADMIN/u).textContent).toBe("ADMIN · Administration0.0018,000.00−18,000.00");
    expect(row(/DESIGN/u).textContent).toBe("DESIGN · Design20,000.007,000.0013,000.00");
    expect(row(/SALES/u).textContent).toBe("SALES · Sales30,000.006,000.0024,000.00");
    expect(row(/未分配/u).textContent).toBe("未分配0.001,000.00−1,000.00");
    expect(row(/合计/u).textContent).toBe("合计50,000.0032,000.0018,000.00");
    fireEvent.click(await screen.findByRole("button", { name: `✦ ${zh["seg.explain"]}` }));
    expect(await screen.findByText(interpretLabels.zh.scopes.segment.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` }),
    );
    expect(await screen.findByText("演示解读：MA-3")).toBeTruthy();
    expect(bodies(fetcher, "/api/v1/ai/interpret")).toEqual([
      {
        company: "DEFAULT",
        month: "2026-02",
        scope: { kind: "segment", dimension: "DEPT" },
        teaching: true,
        language: "zh",
      },
    ]);
    fireEvent.change(screen.getByLabelText(zh["seg.month"]), { target: { value: "2026-01" } });
    await screen.findByRole("table", { name: /Department · 2026-01/u });
    fireEvent.change(screen.getByLabelText(zh["seg.dimension"]), { target: { value: "PROJ" } });
    await waitFor(() => expect(reads(fetcher)).toContain("2026-01 PROJ"));
    expect(reads(fetcher).slice(0, 2)).toEqual(["2026-02 DEPT", "2026-01 DEPT"]);
    fireEvent.change(screen.getByLabelText(zh["seg.dimension"]), { target: { value: "DEPT" } });
    await waitFor(() =>
      expect(reads(fetcher).filter((read) => read === "2026-01 DEPT")).toHaveLength(2),
    );
  });

  it("keeps a deactivated value's column, says so in words and offers it no driver", async () => {
    const columns = ma3Report.columns.map((column) => ({
      ...column,
      active: column.code !== "DESIGN",
    }));
    serveSegments({ report: { ...ma3Report, columns } });
    prefer("en", false);
    render(<App />);
    const table = await screen.findByRole("table", { name: /Department/u });
    expect(within(table).getByRole("row", { name: /DESIGN/u }).textContent).toBe(
      "DESIGN · Design (inactive)20,000.007,000.0013,000.00",
    );
    expect(screen.queryByLabelText(segmentsEn["seg.driver"].replace("{value}", "DESIGN"))).toBe(
      null,
    );
    expect(
      screen.getByLabelText(segmentsEn["seg.driver"].replace("{value}", "SALES")),
    ).toBeTruthy();
  });

  it("proposes the MA-3 allocation and hands the unsaved candidate to the journals page", async () => {
    const fetcher = serveSegments();
    render(<App />);
    await screen.findByRole("table", { name: /Department/u });
    driver("SALES", "4");
    expect((propose() as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(zh["seg.needTargets"])).toBeTruthy();
    driver("DESIGN", "5");
    fireEvent.click(propose());
    const candidate = await screen.findByRole("table", { name: /ADMIN · 2026-02/u });
    expect(
      within(candidate)
        .getAllByRole("row")
        .map((row) => row.textContent),
    ).toEqual([
      "科目部门借方贷方",
      "5300SALES8,000.00",
      "5300DESIGN10,000.00",
      "5300ADMIN18,000.00",
    ]);
    expect(bodies(fetcher, "/api/v1/ma/allocation")).toEqual([
      {
        company: "DEFAULT",
        month: "2026-02",
        account: "5300",
        dimension: "DEPT",
        source: "ADMIN",
        targets: [
          { value: "DESIGN", driver: "5" },
          { value: "SALES", driver: "4" },
        ],
        language: "zh",
      },
    ]);
    let handed: JournalDraftDto | undefined;
    const stop = watchAiHandoff(() => {
      handed = takeAiHandoff("journals", () => true)?.draft;
    });
    fireEvent.click(screen.getByRole("button", { name: zh["seg.fill"] }));
    stop();
    expect(handed).toEqual(ma3Draft);
    await waitFor(() => expect(window.location.hash).toBe("#/journals?company=DEFAULT"));
    expect(fetcher.mock.calls.filter(([, init]) => init?.method === "POST")).toHaveLength(1);
  });

  it("drops the candidate when an input changes, so it never answers another request", async () => {
    serveSegments();
    render(<App />);
    await screen.findByRole("table", { name: /Department/u });
    driver("SALES", "4");
    driver("DESIGN", "5");
    fireEvent.click(propose());
    await screen.findByRole("button", { name: zh["seg.fill"] });
    driver("DESIGN", "6");
    expect(screen.queryByRole("button", { name: zh["seg.fill"] })).toBe(null);
    expect(screen.queryByRole("table", { name: /ADMIN · 2026-02/u })).toBe(null);
  });

  it("names the value an allocation rule rejects", async () => {
    serveSegments({
      allocation: fieldError("targets.0.value", "reference"),
      allocationStatus: 400,
    });
    render(<App />);
    await screen.findByRole("table", { name: /Department/u });
    driver("SALES", "4");
    driver("DESIGN", "5");
    fireEvent.click(propose());
    expect((await screen.findByRole("alert")).textContent).toContain(
      zh["seg.issue.reference"].replace("{field}", "DESIGN"),
    );
  });

  it("explains a dimension too large to show, with retry", async () => {
    const fetcher = serveSegments({
      report: fieldError("dimension", "too_many_values"),
      reportStatus: 400,
    });
    render(<App />);
    expect((await screen.findByRole("alert")).textContent).toContain(
      zh["seg.issue.too_many_values"],
    );
    fireEvent.click(screen.getByRole("button", { name: "重试" }));
    await waitFor(() => expect(reads(fetcher)).toHaveLength(2));
  });

  it("says when the company has no dimension, and loads more dimensions on request", async () => {
    serveSegments({ dimensions: [[]] });
    render(<App />);
    expect(await screen.findByText(zh["seg.noDimension"])).toBeTruthy();
    cleanup();
    serveSegments({ dimensions: [[dept], [project]] });
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: zh["seg.moreDimensions"] }));
    await screen.findByRole("option", { name: "PROJ · Project" });
  });
});
