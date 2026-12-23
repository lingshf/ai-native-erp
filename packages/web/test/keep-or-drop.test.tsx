// FAMA-23 (D980): the keep-or-drop page (MA-11), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { keepOrDropFieldIssue, keepOrDropFields } from "@erp/core/contracts/keep-or-drop";
import { ma11Contrasts, ma11KeepOrDrop as ma11 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { keepOrDropEn as en, keepOrDropZh as zh } from "../src/management/keep-or-drop-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { ma11Inputs } from "../src/management/use-keep-or-drop.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  companyTable,
  decision,
  expectedTables,
  explain,
  field,
  fill,
  noResult,
  product,
  rows,
} from "./keep-or-drop-support.ts";

beforeEach(() => at("?sample=MA-11"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const change = (value: string) => `停产影响（停产后公司利润的变化）${decimalText(value, "zh")}`;

describe("keep-or-drop page: results (FAMA-23)", () => {
  it("keeps the page's MA-11 sample equal to the textbook's", () => {
    expect(ma11Inputs).toEqual(ma11.inputs);
  });

  it("opens ?sample=MA-11 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(within(group).getByRole("link", { name: "亏损产品是否停产" }).getAttribute("href")).toBe(
      "#/management/keep-or-drop",
    );
    const tables = expectedTables(zh, "zh", ma11);
    expect(rows(await product(zh))).toEqual(tables.product);
    expect(rows(companyTable(zh))).toEqual(tables.company);
    expect(decision()).toBe("✔ 继续生产");
    expect(screen.getByText(change("-50562.50"))).toBeTruthy();
    for (const key of [
      "description",
      "noJournal",
      "row.allocatedFixedCostBasis",
      "row.operatingProfitBasis",
      "principlesAvoidable",
    ] as const)
      expect(screen.getByText(zh[`keepOrDrop.${key}`])).toBeTruthy();
    expect(screen.queryByText(zh["keepOrDrop.decisionNote.indifferent"])).toBeNull();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/keep-or-drop"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    const tables = expectedTables(en, "en", ma11);
    expect(rows(await product(en))).toEqual(tables.product);
    expect(rows(companyTable(en))).toEqual(tables.company);
    expect(decision()).toBe("✔ Keep");
    expect(screen.queryByRole("heading", { name: en["keepOrDrop.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.keepOrDrop.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "keepOrDrop", inputs: ma11.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("keep-or-drop page: the contrasts (FAMA-23)", () => {
  it.each([
    ["rentOut", "✖ 停产", "9437.50", false],
    ["indifferent", "= 无差别", "0.00", true],
    ["negativeSegment", "✖ 停产", "13437.50", false],
  ] as const)(
    "shows the %s contrast in words, not colour alone",
    async (name, word, difference, note) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await product(zh);
      const contrast = ma11Contrasts[name];
      fill(zh, contrast.inputs);
      const tables = expectedTables(zh, "zh", contrast);
      expect(rows(await product(zh))).toEqual(tables.product);
      expect(rows(companyTable(zh))).toEqual(tables.company);
      expect(decision()).toBe(word);
      expect(screen.getByText(change(difference))).toBeTruthy();
      expect(Boolean(screen.queryByText(zh["keepOrDrop.decisionNote.indifferent"]))).toBe(note);
      expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    },
  );
});

describe("keep-or-drop page: inputs and errors (FAMA-23)", () => {
  it.each([
    ["revenue", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
    ["otherProductsProfit", "1.234", "请输入最多 2 位小数的数字。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await product(zh);
      const input = field(zh, key);
      fireEvent.change(input, { target: { value } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(text);
      expect(input.getAttribute("aria-describedby")).toBe(alert.id);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(noResult(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      expect(
        screen.getByRole("button", {
          name: `✦ ${zh["keepOrDrop.explain"]}`,
          description: `${zh["keepOrDrop.incomplete"]} ${zh["keepOrDrop.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("starts empty with no errors, and fills MA-11 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["keepOrDrop.sample"] });
    expect(noResult(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await product(zh))).toEqual(expectedTables(zh, "zh", ma11).product);
  });

  it("t1: the fields the core lets go negative get the full keyboard, the rest decimal (D1303)", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await product(zh);
    for (const key of keepOrDropFields) {
      const signed = keepOrDropFieldIssue(key, "-1") === undefined;
      expect(field(zh, key).getAttribute("inputmode"), key).toBe(signed ? "text" : "decimal");
    }
  });
});

describe("keep-or-drop page: labels (FAMA-23)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.keepOrDrop.detail).toBeTruthy();
  });
});
