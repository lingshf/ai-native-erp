// FAMA-32 (D1047 AC3): the lease-liability page (FA-14), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { calculateLeaseLiability } from "@erp/core/contracts/lease-liability";
import {
  fa14Contrasts,
  fa14LeaseLiability as fa14,
  fa14Widest,
  type LeaseLiabilityContrast,
} from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { leaseLiabilityEn as en } from "../src/lease/lease-liability-labels-en.ts";
import { leaseLiabilityZh as zh } from "../src/lease/lease-liability-labels.ts";
import { fa14Inputs } from "../src/lease/use-lease-liability.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  expectedPage,
  explain,
  fill,
  journalTable,
  radio,
  rows,
  summaries,
  table,
  type Text,
} from "./lease-liability-support.ts";

beforeEach(() => at("?sample=FA-14"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** Every table and summary, cell by cell. */
async function expectPage(t: Text, language: "zh" | "en", contrast: LeaseLiabilityContrast) {
  const page = expectedPage(t, language, contrast);
  expect(rows(await journalTable(t))).toEqual(page.journal);
  const schedule = table(t, "scheduleTable");
  if (contrast.expected.scheduleRows) expect(rows(schedule)).toEqual(page.schedule);
  else expect(schedule).toBeNull();
  expect(summaries()).toEqual(page.summaries);
}

describe("lease-liability page: results (FAMA-32)", () => {
  it("keeps the page's FA-14 sample equal to the textbook's", () => {
    expect(fa14Inputs).toEqual(fa14.inputs);
  });

  it("opens ?sample=FA-14 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "负债与权益" });
    expect(
      within(group).getByRole("link", { name: "租赁负债（承租人）" }).getAttribute("href"),
    ).toBe("#/lease-liability");
    await expectPage(zh, "zh", fa14);
    expect(radio(zh, "end").checked).toBe(true);
    expect(document.querySelector(".lease-liability-unpaid strong")?.textContent).toBe("5");
    for (const key of ["description", "noJournal", "previewOnly", "principlesAnchor"] as const)
      expect(screen.getByText(zh[`leaseLiability.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/lease-liability"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await expectPage(en, "en", fa14);
    expect(
      screen.queryByRole("heading", { name: en["leaseLiability.principlesTitle"] }),
    ).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.leaseLiability.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "leaseLiability", inputs: fa14.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("lease-liability page: the contrasts (FAMA-32)", () => {
  it.each(Object.keys(fa14Contrasts) as (keyof typeof fa14Contrasts)[])(
    "shows the %s contrast cell by cell",
    async (name) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await journalTable(zh);
      fill(zh, fa14Contrasts[name].inputs);
      await expectPage(zh, "zh", fa14Contrasts[name]);
      expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    },
  );

  it("says nothing is unpaid for case 4, with no schedule and no interest entry", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    fill(zh, fa14Contrasts.onePeriodInAdvance.inputs);
    expect(screen.getByRole("status").textContent).toBe(zh["leaseLiability.noUnpaid"]);
    expect(screen.getByRole("status").textContent).toContain("没有尚未支付的付款");
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(screen.queryByText(zh["leaseLiability.step.firstInterest"])).toBeNull();
    expect(document.querySelector(".lease-liability-unpaid strong")?.textContent).toBe("0");
  });

  it("names the period column for payments in advance (case 1)", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    fill(zh, fa14Contrasts.inAdvance.inputs);
    const schedule = table(zh, "scheduleTable") as HTMLElement;
    expect(
      within(schedule).getByRole("columnheader", { name: zh["leaseLiability.column.periodStart"] }),
    ).toBeTruthy();
  });

  it("computes every field at its limit within 50 ms", () => {
    calculateLeaseLiability(fa14Widest.inputs);
    const started = performance.now();
    const result = calculateLeaseLiability(fa14Widest.inputs);
    expect(performance.now() - started).toBeLessThanOrEqual(50);
    expect(result.status === "ok" && result.schedule.at(-1)).toEqual(fa14Widest.expected.lastRow);
  });
});

describe("lease-liability page: the timing has no default (FAMA-32)", () => {
  it("opens blank with neither radio chosen, and asks for the timing once the rest is valid", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    expect(await screen.findByLabelText(zh["leaseLiability.timing.end"])).toBeTruthy();
    expect(radio(zh, "end").checked).toBe(false);
    expect(radio(zh, "start").checked).toBe(false);
    expect(screen.queryByRole("alert")).toBeNull();
    const { timing: _timing, ...typed } = fa14.inputs;
    for (const [key, value] of Object.entries(typed))
      fireEvent.change(screen.getByLabelText(zh[`leaseLiability.field.${key as "payment"}`]), {
        target: { value },
      });
    expect(screen.getByRole("alert").textContent).toBe(zh["leaseLiability.issue.invalid_timing"]);
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("lease-liability-blocked")?.textContent).toBe(
      `${zh["leaseLiability.incomplete"]} ${zh["leaseLiability.explainBlocked"]}`,
    );
    fireEvent.click(radio(zh, "end"));
    expect(screen.queryByRole("alert")).toBeNull();
    await expectPage(zh, "zh", fa14);
  });
});

describe("lease-liability page: labels (FAMA-32)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.leaseLiability.detail).toBeTruthy();
  });
});
