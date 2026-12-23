// FAMA-30 (D1042 AC3): the equity-method page (FA-12), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { equityMethodFields, equityMethodFieldIssue } from "@erp/core/contracts/equity-method";
import { fa12Contrasts, fa12EquityMethod as fa12, fa12OutOfRange } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { equityMethodEn as en } from "../src/long-term-investment/equity-method-labels-en.ts";
import { equityMethodZh as zh } from "../src/long-term-investment/equity-method-labels.ts";
import { fa12Inputs } from "../src/long-term-investment/use-equity-method.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  expectedPage,
  explain,
  field,
  fill,
  rollTable,
  rows,
  summaries,
  table,
  type Text,
} from "./equity-method-support.ts";

beforeEach(() => at("?sample=FA-12"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

/** Every table and summary, cell by cell. */
async function expectPage(
  t: Text,
  language: "zh" | "en",
  contrast: (typeof fa12Contrasts)["loss"],
  afterOci: string,
) {
  const page = expectedPage(t, language, contrast, afterOci);
  expect(rows(await rollTable(t))).toEqual(page.roll);
  expect(rows(table(t, "componentsTable"))).toEqual(page.components);
  expect(rows(table(t, "journalTable"))).toEqual(page.journal);
  expect(summaries()).toEqual(page.summaries);
}

describe("equity-method page: results (FAMA-30)", () => {
  it("keeps the page's FA-12 sample equal to the textbook's", () => {
    expect(fa12Inputs).toEqual(fa12.inputs);
  });

  it("opens ?sample=FA-12 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "金融工具与长期投资" });
    expect(
      within(group).getByRole("link", { name: "长期股权投资（权益法）" }).getAttribute("href"),
    ).toBe("#/equity-method");
    await expectPage(zh, "zh", fa12, "3,750,000.00");
    expect(summaries()[1]?.[1]).toBe("▲ 负商誉 600,000.00：计入营业外收入，成本调为份额");
    for (const key of ["description", "noJournal", "previewOnly", "principlesDividends"] as const)
      expect(screen.getByText(zh[`equityMethod.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/equity-method"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    await expectPage(en, "en", fa12, "3,750,000.00");
    expect(screen.queryByRole("heading", { name: en["equityMethod.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(await screen.findByText(interpretLabels.en.scopes.equityMethod.summary)).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "equityMethod", inputs: fa12.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("equity-method page: the contrasts (FAMA-30)", () => {
  it.each([
    ["implicit", "4,150,000.00", "◆ 商誉 400,000.00：含在投资成本中，不调整"],
    ["loss", "3,750,000.00", "▲ 负商誉 600,000.00：计入营业外收入，成本调为份额"],
    ["excessLoss", "3,750,000.00", "▲ 负商誉 600,000.00：计入营业外收入，成本调为份额"],
    ["halfCent", "0.07", "▲ 负商誉 0.03：计入营业外收入，成本调为份额"],
    ["equal", "3,750,000.00", "＝ 成本恰好等于份额：没有商誉，也没有负商誉"],
  ] as const)("shows the %s contrast cell by cell", async (name, afterOci, effect) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await rollTable(zh);
    fill(zh, fa12Contrasts[name].inputs);
    await expectPage(zh, "zh", fa12Contrasts[name], afterOci);
    expect(summaries()[1]?.[1]).toBe(effect);
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("flags the excess loss in words: 备查登记 990,000.00, carried at zero", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await rollTable(zh);
    fill(zh, fa12Contrasts.excessLoss.inputs);
    const netIncome = rows(table(zh, "rollTable"))[3];
    expect(netIncome).toEqual(["确认的净损益份额", "−3,510,000.00⚑ 备查登记 990,000.00", "0.00"]);
    expect(screen.getByRole("status").textContent).toBe(
      "净亏损份额 −4,500,000.00 以账面价值减记至零为限，超出的 990,000.00 不入账。",
    );
  });

  it("refuses case 5 as out of scope, with no results, no entries and ✦ blocked", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await rollTable(zh);
    fill(zh, fa12OutOfRange.inputs);
    expect(screen.getByRole("status").textContent).toBe(`⚑ ${zh["equityMethod.outOfRange"]}`);
    expect(screen.getByText(/不在本页范围/)).toBeTruthy();
    for (const key of ["rollTable", "componentsTable", "journalTable"] as const)
      expect(table(zh, key)).toBeNull();
    expect(screen.queryByText(zh["equityMethod.profitImpact"])).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("equity-method-blocked")?.textContent).toBe(
      `${zh["equityMethod.explainOutOfRange"]} ${zh["equityMethod.explainBlocked"]}`,
    );
  });
});

describe("equity-method page: labels (FAMA-30)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.equityMethod.detail).toBeTruthy();
  });
});

describe("S75 ⑤ signed fields' keyboard (D1289)", () => {
  it("t1: fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh[`equityMethod.field.${equityMethodFields[0]}`]);
    for (const key of equityMethodFields) {
      const signed = equityMethodFieldIssue(key, "-1") === undefined;
      expect(field(zh, key).getAttribute("inputmode"), key).toBe(signed ? "text" : "decimal");
    }
  });
});
