// FAMA-31 (D1046 AC3): the consolidation worksheet page (FA-13), calculated in the browser; only the
// AI interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  consolidationEliminationFields,
  consolidationEliminationFieldIssue,
} from "@erp/core/contracts/consolidation-elimination";
import {
  type ConsolidationContrast,
  fa13ConsolidationElimination as fa13,
  fa13Contrasts,
  fa13Refusals,
} from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { consolidationEn as en } from "../src/consolidation/consolidation-labels-en.ts";
import { consolidationZh as zh } from "../src/consolidation/consolidation-labels.ts";
import { fa13Inputs } from "../src/consolidation/use-consolidation-elimination.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import {
  at,
  expectedPage,
  explain,
  field,
  fill,
  journalTable,
  rows,
  summaries,
  table,
  type Text,
} from "./consolidation-elimination-support.ts";
import { bodies, serve } from "./cvp-stub.ts";

beforeEach(() => at("?sample=FA-13"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** Every table and summary, cell by cell. */
async function expectPage(t: Text, language: "zh" | "en", contrast: ConsolidationContrast) {
  const page = expectedPage(t, language, contrast);
  expect(rows(await journalTable(t))).toEqual(page.journal);
  expect(rows(table(t, "methodsTable"))).toEqual(page.methods);
  expect(summaries()).toEqual(page.summaries);
}

describe("consolidation page: results (FAMA-31)", () => {
  it("keeps the page's FA-13 sample equal to the textbook's", () => {
    expect(fa13Inputs).toEqual(fa13.inputs);
  });

  it("opens ?sample=FA-13 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "合并抵销（工作底稿）" }).getAttribute("href"),
    ).toBe("#/consolidation-elimination");
    await expectPage(zh, "zh", fa13);
    expect(summaries().slice(-3)).toEqual([
      ["合并净利润", "4,380,000.00"],
      ["归属于母公司所有者的净利润", "4,080,000.00"],
      ["少数股东损益", "300,000.00"],
    ]);
    for (const key of ["description", "noJournal", "previewOnly", "principlesUnrealized"] as const)
      expect(screen.getByText(zh[`consolidation.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/consolidation-elimination"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await expectPage(en, "en", fa13);
    expect(screen.queryByRole("heading", { name: en["consolidation.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.consolidationElimination.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "consolidationElimination", inputs: fa13.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("consolidation page: the contrasts (FAMA-31)", () => {
  it.each(Object.keys(fa13Contrasts) as (keyof typeof fa13Contrasts)[])(
    "shows the %s contrast cell by cell",
    async (name) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await journalTable(zh);
      fill(zh, fa13Contrasts[name].inputs);
      await expectPage(zh, "zh", fa13Contrasts[name]);
      expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    },
  );

  it.each([
    ["bargain", ["bargain_purchase"]],
    ["twoRules", ["intra_sale_at_loss", "negative_subsidiary_equity"]],
  ] as const)(
    "refuses %s with every reason, no results, no entries and ✦ blocked",
    async (name, codes) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await journalTable(zh);
      const initialLabels = ["initial", "share", "goodwill", "nciAtAcquisition"] as const;
      expect(document.getElementById("consolidation-initial")).not.toBeNull();
      fill(zh, fa13Refusals[name].inputs);
      const status = screen.getByRole("status");
      expect(status.textContent).toBe(
        `⚑ ${zh["consolidation.rulesTitle"]}${codes.map((code) => zh[`consolidation.rule.${code}`]).join("")}`,
      );
      expect(within(status).getAllByRole("listitem")).toHaveLength(codes.length);
      for (const key of ["methodsTable", "journalTable"] as const)
        expect(table(zh, key)).toBeNull();
      expect(screen.queryByText(zh["consolidation.consolidatedNetIncome"])).toBeNull();
      // Review of #794: the initial measurement is a result too, hidden with the rest.
      expect(document.getElementById("consolidation-initial")).toBeNull();
      for (const key of initialLabels)
        expect(screen.queryByText(zh[`consolidation.${key}`])).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      expect(document.getElementById("consolidation-blocked")?.textContent).toBe(
        `${zh["consolidation.explainOutOfRange"]} ${zh["consolidation.explainBlocked"]}`,
      );
    },
  );
});

describe("consolidation page: labels (FAMA-31)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.consolidationElimination.detail).toBeTruthy();
  });
});

describe("S75 ⑤ signed fields' keyboard (D1289)", () => {
  it("t1: fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh[`consolidation.field.${consolidationEliminationFields[0]}`]);
    for (const key of consolidationEliminationFields) {
      const signed = consolidationEliminationFieldIssue(key, "-1") === undefined;
      expect(field(zh, key).getAttribute("inputmode"), key).toBe(signed ? "text" : "decimal");
    }
  });
});
