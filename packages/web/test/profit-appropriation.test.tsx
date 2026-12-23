// FAMA-25 (D994): the profit-appropriation page (FA-10), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  profitAppropriationFields,
  profitAppropriationFieldIssue,
} from "@erp/core/contracts/profit-appropriation";
import {
  fa10Contrasts,
  fa10ProfitAppropriation as fa10,
  type ProfitAppropriationExpectation,
} from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { profitAppropriationEn as en } from "../src/equity/profit-appropriation-labels-en.ts";
import { profitAppropriationZh as zh } from "../src/equity/profit-appropriation-labels.ts";
import { fa10Inputs } from "../src/equity/use-profit-appropriation.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  entries,
  expectedTables,
  explain,
  field,
  fill,
  noResult,
  rows,
  steps,
} from "./profit-appropriation-support.ts";

beforeEach(() => at("?sample=FA-10"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const contrastFigures = (name: keyof typeof fa10Contrasts) =>
  fa10Contrasts[name].expected as ProfitAppropriationExpectation;

describe("profit-appropriation page: results (FAMA-25)", () => {
  it("keeps the page's FA-10 sample equal to the textbook's", () => {
    expect(fa10Inputs).toEqual(fa10.inputs);
  });

  it("opens ?sample=FA-10 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "负债与权益" });
    expect(
      within(group).getByRole("link", { name: "利润分配与留存收益" }).getAttribute("href"),
    ).toBe("#/profit-appropriation");
    const tables = expectedTables(zh, "zh", fa10.expected, {
      lossRecovered: zh["appropriation.flag.lossRecovered"],
    });
    expect(rows(await steps(zh))).toEqual(tables.steps);
    expect(rows(entries(zh))).toEqual(tables.entries);
    for (const key of ["description", "noJournal", "ratesNote", "principlesLoss"] as const)
      expect(screen.getByText(zh[`appropriation.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/profit-appropriation"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    const tables = expectedTables(en, "en", fa10.expected, {
      lossRecovered: en["appropriation.flag.lossRecovered"],
    });
    expect(rows(await steps(en))).toEqual(tables.steps);
    expect(rows(entries(en))).toEqual(tables.entries);
    expect(screen.queryByRole("heading", { name: en["appropriation.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.profitAppropriation.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "profitAppropriation", inputs: fa10.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("profit-appropriation page: the contrasts (FAMA-25)", () => {
  it.each([
    [
      "capped",
      {
        lossRecovered: zh["appropriation.flag.lossRecovered"],
        statutoryReserve: zh["appropriation.flag.capped"].replace("{room}", "5,000.00"),
      },
    ],
    [
      "lossForward",
      {
        lossRecovered: zh["appropriation.flag.lossRecovered"],
        availableToInvestors: zh["appropriation.flag.unrecovered"],
      },
    ],
    ["profitForward", {}],
    ["lossYear", {}],
    ["overRates", { discretionaryReserve: zh["appropriation.flag.limited"] }],
  ] as const)("shows the %s contrast with its notes in words", async (name, flags) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await steps(zh);
    fill(zh, fa10Contrasts[name].inputs);
    const tables = expectedTables(zh, "zh", contrastFigures(name), flags);
    expect(rows(await steps(zh))).toEqual(tables.steps);
    expect(rows(entries(zh))).toEqual(tables.entries);
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });
});

// AUDIT-10 (D1159, FA10-3): the statutory step notes a reserve that exactly fills the cap, and
// nothing new for the sample (room left) or the capped contrast. `capExact` is the sample with an
// opening statutory balance of 187000.00 (see infra/test/support/audit-10-counterexamples.ts).
describe("profit-appropriation page: the cap exactly reached (AUDIT-10)", () => {
  const statutoryCell = async (t: typeof zh | typeof en) => rows(await steps(t))[2]?.[1] ?? "";

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("notes the cap exactly reached in %s", async (language, t) => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    expect(await statutoryCell(t)).not.toContain(t["appropriation.flag.reachesCap"]);
    fill(t, { statutoryReserveBalance: "187000.00" });
    expect(await statutoryCell(t)).toContain(`⚑ ${t["appropriation.flag.reachesCap"]}`);
  });

  it("does not note it when the cap limits the reserve", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await steps(zh);
    fill(zh, fa10Contrasts.capped.inputs);
    expect(await statutoryCell(zh)).toContain(zh["appropriation.flag.capped"].split("：")[0]);
    expect(await statutoryCell(zh)).not.toContain(zh["appropriation.flag.reachesCap"]);
  });
});

describe("profit-appropriation page: inputs and errors (FAMA-25)", () => {
  it.each([
    ["netProfit", "1.234", "请输入最多 2 位小数的数字。"],
    ["dividends", "-1", "请输入不小于 0、最多 2 位小数的数字。"],
    ["statutoryRate", "100.01", "不超过 100%。"],
    ["registeredCapital", "0", "注册资本须大于 0。"],
    ["dividends", "110500.01", "应付股利超过可供投资者分配的利润。"],
  ] as const)(
    "puts %s=%s's error beside it, hides the results and blocks ✦",
    async (key, value, text) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await steps(zh);
      const input = field(zh, key);
      fireEvent.change(input, { target: { value } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(text);
      expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(alert.id);
      expect(input.getAttribute("aria-invalid")).toBe("true");
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(noResult(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      expect(
        screen.getByRole("button", {
          name: `✦ ${zh["appropriation.explain"]}`,
          description: `${zh["appropriation.incomplete"]} ${zh["appropriation.explainBlocked"]}`,
        }),
      ).toBe(explain(zh));
    },
  );

  it("starts with only the reference rates, no errors, and fills FA-10 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["appropriation.sample"] });
    expect(field(zh, "statutoryRate").value).toBe("10");
    expect(field(zh, "statutoryCapRatio").value).toBe("50");
    expect(field(zh, "netProfit").value).toBe("");
    expect(noResult(zh)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    fireEvent.click(sample);
    expect(rows(await steps(zh))).toEqual(
      expectedTables(zh, "zh", fa10.expected, {
        lossRecovered: zh["appropriation.flag.lossRecovered"],
      }).steps,
    );
  });
});

describe("profit-appropriation page: labels (FAMA-25)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.profitAppropriation.detail).toBeTruthy();
  });
});

describe("S75 ⑤ signed fields' keyboard (D1289)", () => {
  it("t1: fields the core lets go negative get the full keyboard, the rest decimal", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh[`appropriation.field.${profitAppropriationFields[0]}`]);
    for (const key of profitAppropriationFields) {
      const signed = profitAppropriationFieldIssue(key, "-1") === undefined;
      expect(field(zh, key).getAttribute("inputmode"), key).toBe(signed ? "text" : "decimal");
    }
  });
});
