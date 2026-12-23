// FAMA-21 (D959): the make-or-buy page (MA-10), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma10Contrasts, ma10MakeOrBuy as ma10 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { makeOrBuyEn as en, makeOrBuyZh as zh } from "../src/management/make-or-buy-labels.ts";
import { decimalText } from "../src/management/page-text.ts";
import { ma10Inputs } from "../src/management/use-make-or-buy.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  decision,
  expectedTables,
  explain,
  field,
  fill,
  fullTable,
  noResult,
  relevant,
  rows,
} from "./make-or-buy-support.ts";

beforeEach(() => at("?sample=MA-10"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("make-or-buy page: results (FAMA-21)", () => {
  it("keeps the page's MA-10 sample equal to the textbook's", () => {
    expect(ma10Inputs).toEqual(ma10.inputs);
  });

  it("opens ?sample=MA-10 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(within(group).getByRole("link", { name: "自制或外购决策" }).getAttribute("href")).toBe(
      "#/management/make-or-buy",
    );
    const tables = expectedTables(zh, "zh", ma10);
    expect(rows(await relevant(zh))).toEqual(tables.relevant);
    expect(rows(fullTable(zh))).toEqual(tables.full);
    expect(decision()).toBe("🛒 外购");
    expect(screen.getByText(`差额（外购 − 自制）${decimalText("-20500.00", "zh")}`)).toBeTruthy();
    expect(screen.getByText("最高可接受外购单价 79.86")).toBeTruthy();
    for (const key of [
      "description",
      "noJournal",
      "rounding",
      "fullNote",
      "principlesIrrelevant",
    ] as const)
      expect(screen.getByText(zh[`makeOrBuy.${key}`])).toBeTruthy();
    expect(screen.queryByText(zh["makeOrBuy.decisionNote.indifferent"])).toBeNull();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/make-or-buy"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    const tables = expectedTables(en, "en", ma10);
    expect(rows(await relevant(en))).toEqual(tables.relevant);
    expect(rows(fullTable(en))).toEqual(tables.full);
    expect(decision()).toBe("🛒 Buy");
    expect(screen.queryByRole("heading", { name: en["makeOrBuy.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.makeOrBuy.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "makeOrBuy", inputs: ma10.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("make-or-buy page: the contrasts (FAMA-21)", () => {
  it.each([
    ["noRental", "⚙ 自制", "最高可接受外购单价 77.14", false],
    ["indifferent", "= 无差别", "最高可接受外购单价 78.00", true],
  ] as const)(
    "shows the %s contrast in words, not colour alone",
    async (name, word, price, note) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await relevant(zh);
      const contrast = ma10Contrasts[name];
      fill(zh, contrast.inputs);
      const tables = expectedTables(zh, "zh", contrast);
      expect(rows(await relevant(zh))).toEqual(tables.relevant);
      expect(rows(fullTable(zh))).toEqual(tables.full);
      expect(decision()).toBe(word);
      expect(screen.getByText(price)).toBeTruthy();
      expect(Boolean(screen.queryByText(zh["makeOrBuy.decisionNote.indifferent"]))).toBe(note);
      expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
    },
  );
});

describe("make-or-buy page: inputs and errors (FAMA-21)", () => {
  it.each([
    ["requiredUnits", "0", "需要量至少 1 件。"],
    ["requiredUnits", "1.5", "请输入不小于 1 的整数。"],
    ["purchasePrice", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await relevant(zh);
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
          name: `✦ ${zh["makeOrBuy.explain"]}`,
          description: `${zh["makeOrBuy.incomplete"]} ${zh["makeOrBuy.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("starts empty with no errors, and fills MA-10 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["makeOrBuy.sample"] });
    expect(noResult(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await relevant(zh))).toEqual(expectedTables(zh, "zh", ma10).relevant);
  });
});

describe("make-or-buy page: labels (FAMA-21)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.makeOrBuy.detail).toBeTruthy();
  });
});
