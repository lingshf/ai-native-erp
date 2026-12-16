// FAMA-19 (D945): the special order page (MA-9), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma9Contrasts, ma9SpecialOrder as ma9 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import {
  specialOrderEn as en,
  specialOrderZh as zh,
} from "../src/management/special-order-labels.ts";
import { ma9Inputs } from "../src/management/use-special-order.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  decision,
  expectedTables,
  explain,
  field,
  fill,
  incremental,
  noResult,
  profit,
  rows,
} from "./special-order-support.ts";

beforeEach(() => at("?sample=MA-9"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("special order page: results (FAMA-19)", () => {
  it("keeps the page's MA-9 sample equal to the textbook's", () => {
    expect(ma9Inputs).toEqual(ma9.inputs);
  });

  it("opens ?sample=MA-9 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(within(group).getByRole("link", { name: "特殊订单决策" }).getAttribute("href")).toBe(
      "#/management/special-order",
    );
    const tables = expectedTables(zh, "zh", ma9.expected);
    expect(rows(await incremental(zh))).toEqual(tables.incremental);
    expect(rows(profit(zh))).toEqual(tables.profit);
    expect(decision()).toBe("✗ 拒绝");
    expect(screen.getByText("最低可接受单价 221.43")).toBeTruthy();
    expect(
      screen.getByText("订单超出剩余产能 600 件（剩余产能 1,500 件），挤占正常销售。"),
    ).toBeTruthy();
    for (const key of ["description", "noJournal", "rounding", "principlesIrrelevant"] as const)
      expect(screen.getByText(zh[`specialOrder.${key}`])).toBeTruthy();
    expect(screen.queryByText(zh["specialOrder.negativeOpportunity"])).toBeNull();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/special-order"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    const tables = expectedTables(en, "en", ma9.expected);
    expect(rows(await incremental(en))).toEqual(tables.incremental);
    expect(rows(profit(en))).toEqual(tables.profit);
    expect(decision()).toBe("✗ Reject");
    expect(screen.queryByRole("heading", { name: en["specialOrder.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.specialOrder.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "specialOrder", inputs: ma9.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("special order page: the contrasts (FAMA-19)", () => {
  it.each([
    ["noDisplacement", "✓ 接受", "剩余产能 1,500 件，订单在剩余产能之内，不挤占正常销售。"],
    ["indifferent", "= 无差别", "接受与否利润相同。"],
    ["negativeMargin", "✓ 接受", "机会成本为负，表示挤占的正常销售本来就亏损。"],
  ] as const)("shows the %s contrast in words, not colour alone", async (name, word, note) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await incremental(zh);
    const contrast = ma9Contrasts[name];
    fill(zh, contrast.inputs);
    const tables = expectedTables(zh, "zh", contrast.expected);
    expect(rows(await incremental(zh))).toEqual(tables.incremental);
    expect(rows(profit(zh))).toEqual(tables.profit);
    expect(decision()).toBe(word);
    expect(screen.getByText(note)).toBeTruthy();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });
});

describe("special order page: inputs and errors (FAMA-19)", () => {
  it.each([
    ["orderUnits", "10001", "订单数量不能超过正常生产能力。"],
    ["regularUnits", "10001", "正常销量不能超过正常生产能力。"],
    ["orderUnits", "0", "订单数量至少 1 件。"],
    ["fixedCost", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await incremental(zh);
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
          name: `✦ ${zh["specialOrder.explain"]}`,
          description: `${zh["specialOrder.incomplete"]} ${zh["specialOrder.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("starts empty with no errors, and fills MA-9 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["specialOrder.sample"] });
    expect(noResult(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await incremental(zh))).toEqual(expectedTables(zh, "zh", ma9.expected).incremental);
  });
});

describe("special order page: labels (FAMA-19)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.specialOrder.detail).toBeTruthy();
  });
});
