// FAMA-24 (D993): the product mix page (MA-12), calculated in the browser; only the AI interpretation
// calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ma12Contrasts, ma12ProductMix as ma12 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { productMixEn as en, productMixZh as zh } from "../src/management/product-mix-labels.ts";
import { ma12Inputs } from "../src/management/use-product-mix.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  cell,
  expectedShown,
  explain,
  figures,
  fill,
  noResult,
  plan,
  ranking,
  region,
  removeName,
  rows,
  type Text,
  whole,
} from "./product-mix-support.ts";

beforeEach(() => at("?sample=MA-12"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** The hints under the profit figures, in order. */
const hints = (t: Text) =>
  [...region(t, "productMix.profit").querySelectorAll("p")].map((line) => line.textContent);
const contrastText = (t: Text) => region(t, "productMix.contrast").textContent;

async function expectShown(t: Text, language: "zh" | "en", expected = ma12.expected) {
  const shown = expectedShown(t, language, expected);
  expect(rows(await ranking(t))).toEqual(shown.ranking);
  expect(rows(plan(t))).toEqual(shown.plan);
  expect(figures(t)).toEqual(shown.figures);
}

describe("product mix page: results (FAMA-24)", () => {
  it("keeps the page's MA-12 sample equal to the textbook's", () => {
    expect(ma12Inputs).toEqual(ma12.inputs);
  });

  it("opens ?sample=MA-12 with the four blocks equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    expect(
      within(group).getByRole("link", { name: "限制资源下的产品组合" }).getAttribute("href"),
    ).toBe("#/management/product-mix");
    await expectShown(zh, "zh");
    expect(hints(zh)).toEqual([zh["productMix.extraHourZero"]]);
    expect(contrastText(zh)).toContain(
      "按单位边际贡献排序：利润 5,000.00；按单位资源边际贡献排序：利润 10,000.00",
    );
    expect(contrastText(zh)).toContain(
      "按单位边际贡献排序的产量：A 台灯 100、B 风扇 150、C 插线板 0",
    );
    expect(contrastText(zh)).toContain("差额 +5,000.00");
    expect(contrastText(zh)).not.toContain(zh["productMix.notOptimal"]);
    for (const key of ["description", "noJournal", "principlesWhole"] as const)
      expect(screen.getByText(zh[`productMix.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/product-mix"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await expectShown(en, "en");
    expect(screen.queryByRole("heading", { name: en["productMix.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.productMix.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "productMix", inputs: ma12.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("product mix page: the contrasts (FAMA-24)", () => {
  const allMet = zh["productMix.allMet"];
  it.each([
    // Case 1 and 3b side by side: "not positive" is added only when such a product exists.
    ["allDemandMet", [allMet]],
    ["allMetWithNegative", [allMet, zh["productMix.notPositive"]]],
    ["oneHourShort", []],
    ["negativeMargin", [zh["productMix.extraHourZero"]]],
    ["approximationNotIncrement", [zh["productMix.extraHourZero"]]],
  ] as const)("shows the %s case with its hints in words", async (name, expected) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await ranking(zh);
    const contrast = ma12Contrasts[name];
    fill(zh, contrast.inputs);
    await expectShown(zh, "zh", contrast.expected);
    expect(hints(zh)).toEqual(expected);
    expect(screen.queryByText(/全部需求已满足/u)).toBeNull();
    expect(screen.queryByText(/负贡献|为负/u)).toBeNull();
    expect(contrastText(zh)).not.toContain(zh["productMix.notOptimal"]);
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("says none is ranked when no unit contribution is positive, never that demand is met", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await ranking(zh);
    const products = ma12.inputs.products.map((product) => ({
      ...product,
      unitVariableCost: product.unitPrice,
    }));
    fill(zh, { ...ma12.inputs, products });
    await vi.waitFor(() => expect(hints(zh)).toEqual([zh["productMix.noneRanked"]]));
    expect(zh["productMix.noneRanked"]).toContain("没有单位边际贡献为正的产品");
    expect(screen.queryByText(/需求已全部满足/u)).toBeNull();
  });

  it("signs a negative difference and says ranking is not always optimal with whole units", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await ranking(zh);
    const { inputs, expected } = ma12Contrasts.rankingNotOptimal;
    fill(zh, inputs);
    await expectShown(zh, "zh", expected);
    expect(contrastText(zh)).toContain("差额 −2.00");
    expect(screen.getByRole("note").textContent).toBe(`⚠ ${zh["productMix.notOptimal"]}`);
  });
});

describe("product mix page: inputs and errors (FAMA-24)", () => {
  it.each([
    ["unitPrice", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
    ["maxDemand", "1.5", "请输入不小于 0 的整数。"],
    ["resourcePerUnit", "0", "请输入大于 0 的数字。"],
    ["label", "   ", "名称填 1–40 个字，不能全是空格。"],
  ] as const)(
    "puts %s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await ranking(zh);
      const input = cell(zh, 2, key);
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
          name: `✦ ${zh["productMix.explain"]}`,
          description: `${zh["productMix.incomplete"]} ${zh["productMix.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("names the limit of a whole-set field, grouped", async () => {
    serve();
    prefer("en", false, "red");
    render(<App />);
    await ranking(en);
    fireEvent.change(whole(en, "capacity"), { target: { value: "1000000.01" } });
    expect(screen.getByRole("alert").textContent).toBe("Too large (at most 1,000,000).");
  });

  it("starts with one empty product and no errors, says so when every row is removed", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["productMix.sample"] });
    expect(noResult(zh)).toBeNull();
    expect(document.querySelectorAll("[aria-invalid]")).toHaveLength(0);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: removeName(zh, 1) }));
    expect(screen.getByRole("alert").textContent).toBe(
      zh["productMix.issue.products_out_of_range"],
    );
    fireEvent.click(sample);
    await expectShown(zh, "zh");
  });
});

describe("product mix page: labels (FAMA-24)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.productMix.detail).toBeTruthy();
  });
});
