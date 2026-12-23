// FAMA-26 (D1007): the investment-centre page (MA-13), calculated in the browser; only the AI
// interpretation calls the API, with the inputs alone.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  investmentCenterFieldIssue,
  investmentCenterFields,
} from "@erp/core/contracts/investment-center";
import {
  type InvestmentCenterExpectation,
  ma13Contrasts,
  ma13InvestmentCenter as ma13,
} from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { investmentCenterEn as en } from "../src/management/investment-center-labels-en.ts";
import { investmentCenterZh as zh } from "../src/management/investment-center-labels.ts";
import { ma13Inputs } from "../src/management/use-investment-center.ts";
import {
  investmentCenterBreaksEven,
  investmentCenterRoundsToZero,
} from "../../core/test/support/audit-08-inputs.ts";
import { explainDescribedBy } from "./asset-interpret-blocked-support.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  decisions,
  expectedTable,
  explain,
  field,
  figures,
  fill,
  noResult,
  rows,
} from "./investment-center-support.ts";

beforeEach(() => at("?sample=MA-13"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const contrast = (name: keyof typeof ma13Contrasts) => ({
  inputs: ma13Contrasts[name].inputs,
  expected: ma13Contrasts[name].expected as InvestmentCenterExpectation,
});
type ConflictKey = "conflictGain" | "conflictEven" | "conflictReverse";
/** Exactly one conflict sentence, in the wording for its direction, or none at all. */
function expectConflict(
  key: ConflictKey | null,
  { current, project }: InvestmentCenterExpectation,
) {
  const shown = document.querySelectorAll(".investment-conflict");
  if (!key) return expect(shown).toHaveLength(0);
  const sentence = zh[`center.${key}`]
    .replace("{project}", `${project?.roi} %`)
    .replace("{required}", "15.00 %")
    .replace("{now}", `${current.roi} %`);
  const title = key === "conflictEven" ? "center.measuresDisagree" : "center.conflict";
  expect([...shown].map((line) => line.textContent)).toEqual([`⚠ ${zh[title]} ${sentence}`]);
}
/** The conflict line's text, title first. */
const conflictLine = () => document.querySelector(".investment-conflict")?.textContent ?? "";

describe("investment-centre page: results (FAMA-26)", () => {
  it("keeps the page's MA-13 sample equal to the textbook's", () => {
    expect(ma13Inputs).toEqual(ma13.inputs);
  });

  it("opens ?sample=MA-13 with every figure equal to the interpret JSON, reading nothing", async () => {
    const fetcher = serve();
    prefer("zh", true, "red");
    render(<App />);
    const group = await screen.findByRole("group", { name: "管理会计" });
    const link = within(group).getByRole("link", {
      name: "投资中心业绩评价：投资报酬率与剩余收益",
    });
    expect(link.getAttribute("href")).toBe("#/management/investment-center");
    expect(rows(await figures(zh))).toEqual(expectedTable(zh, "zh", ma13.inputs, ma13.expected));
    expect(
      rows(await figures(zh))
        .at(5)
        ?.slice(4),
    ).toEqual(["−0.46"]);
    expect(
      rows(await figures(zh))
        .at(-1)
        ?.slice(4),
    ).toEqual(["+9,000.00"]);
    expect(within(await figures(zh)).getAllByLabelText(zh["center.none"])).toHaveLength(9);
    expect(decisions().slice(0, 2)).toEqual([
      "按投资报酬率：✗ 拒绝（接受后 19.54 % < 现在 20.00 %）",
      "按剩余收益：✓ 接受（项目剩余收益 9,000.00 ≥ 0）",
    ]);
    expectConflict("conflictGain", ma13.expected);
    expect(screen.getByText(/高于公司要求 15.00 %，对公司有利/u)).toBeTruthy();
    for (const key of ["description", "noJournal", "assumptions", "principlesRoi"] as const)
      expect(screen.getByText(zh[`center.${key}`])).toBeTruthy();
    // FLAKE-16: the sample is the first state; the address is cleaned by a later effect.
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/investment-center"));
    const paths = fetcher.mock.calls.map(([url]) => new URL(String(url), "http://x").pathname);
    expect(
      paths.filter((path) => !["/api/v1/companies", "/api/v1/ai/status"].includes(path)),
    ).toEqual([]);
  });

  it("shows English in the green theme and lets AI interpret only the inputs", async () => {
    const fetcher = serve();
    prefer("en", false, "green");
    render(<App />);
    expect(rows(await figures(en))).toEqual(expectedTable(en, "en", ma13.inputs, ma13.expected));
    expect(decisions()[0]).toBe("By ROI: ✗ reject (after accepting 19.54% < now 20.00%)");
    expect(screen.queryByRole("heading", { name: en["center.principlesTitle"] })).toBeNull();
    fireEvent.click(explain(en));
    expect(
      await screen.findByText(interpretLabels.en.scopes.investmentCenter.summary),
    ).toBeTruthy();
    fireEvent.click(
      await screen.findByRole("button", { name: `✦ ${interpretLabels.en.demoSend}` }),
    );
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ month: string }];
    expect(sent).toEqual({
      company: "DEFAULT",
      month: sent.month,
      scope: { kind: "investmentCenter", inputs: ma13.inputs },
      teaching: false,
      language: "en",
    });
  });
});

describe("investment-centre page: the contrasts (FAMA-26)", () => {
  it.each([
    ["bothAccept", null],
    ["bothReject", null],
    ["roiEqual", null],
    ["residualIncomeZero", "conflictEven"],
    ["reverseConflict", "conflictReverse"],
  ] as const)("shows %s with the matching conflict sentence", async (name, key) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    const { inputs, expected } = contrast(name);
    fill(zh, inputs);
    expect(rows(await figures(zh))).toEqual(expectedTable(zh, "zh", inputs, expected));
    expectConflict(key, expected);
    if (key === "conflictEven") expect(document.body.textContent).not.toContain("对公司有利");
    if (key === "conflictReverse") expect(decisions()[0]).toContain("✓ 接受（接受后 10.46 % ≥");
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("shows only the centre now, without decisions, once the project is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    const { inputs, expected } = contrast("lossNoProject");
    fill(zh, inputs);
    expect(rows(await figures(zh))).toEqual(expectedTable(zh, "zh", inputs, expected));
    expect(decisions()).toEqual([]);
    expect(screen.getByText(zh["center.noProject"])).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBeNull();
  });

  it("shows each value of 7b rounded on its own: 50.00 and 50.01 beside 100.00", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    fill(zh, ma13Contrasts.shownCentApart.inputs);
    const table = rows(await figures(zh));
    expect(table.find((row) => row[0] === "营业利润")?.[1]).toBe("100.00");
    expect(table.find((row) => row[0] === "要求的报酬")?.[1]).toBe("50.00");
    expect(table.find((row) => row[0] === "剩余收益")?.[1]).toBe("50.01");
  });
});

describe("investment-centre page: the conflict title (AUDIT-08, D1158 ⑥)", () => {
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)(
    "titles a project that only breaks even as a disagreement, in %s",
    async (language, t) => {
      serve();
      prefer(language, false, "red");
      render(<App />);
      await figures(t);
      fill(t, investmentCenterBreaksEven);
      await figures(t);
      const even = t["center.conflictEven"].split("{")[0] ?? "";
      expect(conflictLine().startsWith(`⚠ ${t["center.measuresDisagree"]} ${even}`)).toBe(true);
      expect(conflictLine()).not.toContain(t["center.conflict"]);
    },
  );

  it("keeps the conflict title when the project gains, even by an RI shown as 0.00", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    fill(zh, investmentCenterRoundsToZero);
    const table = rows(await figures(zh));
    expect(table.find((row) => row[0] === "剩余收益")?.[2]).toBe("0.00");
    expect(conflictLine()).toMatch(new RegExp(`^⚠ ${zh["center.conflict"]} `, "u"));
    expect(conflictLine()).not.toContain(zh["center.measuresDisagree"]);
  });
});

describe("investment-centre page: inputs and errors (FAMA-26)", () => {
  it.each([
    ["projectIncome", "projectInvestment"],
    ["projectInvestment", "projectIncome"],
  ] as const)(
    "clearing %s puts the incomplete-project error beside it, not %s",
    async (cleared, filled) => {
      serve();
      prefer("zh", false, "red");
      render(<App />);
      await figures(zh);
      const input = field(zh, cleared);
      fireEvent.change(input, { target: { value: "" } });
      const alert = screen.getByRole("alert");
      expect(alert.textContent).toBe(zh["center.issue.project_incomplete"]);
      expect(field(zh, filled).parentElement?.contains(alert)).toBe(false);
      expect(input.parentElement?.contains(alert)).toBe(true);
      expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(alert.id);
      expect(noResult(zh)).toBeNull();
      expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
      expect(explainDescribedBy(zh["center.explain"], zh["center.explainBlocked"])).toBe(
        explain(zh),
      );
      // The centre is complete, so the note does not ask for it.
      expect(document.getElementById("investment-blocked")?.textContent).toBe(
        zh["center.explainBlocked"],
      );
    },
  );

  it("starts empty, without errors, and fills MA-13 from the button", async () => {
    at("");
    serve();
    prefer("zh", false, "red");
    render(<App />);
    const sample = await screen.findByRole("button", { name: zh["center.sample"] });
    expect(field(zh, "sales").value).toBe("");
    expect(noResult(zh)).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
    expect(document.getElementById("investment-blocked")?.textContent).toBe(
      `${zh["center.incomplete"]} ${zh["center.explainBlocked"]}`,
    );
    fireEvent.click(sample);
    expect(rows(await figures(zh))).toEqual(expectedTable(zh, "zh", ma13.inputs, ma13.expected));
  });

  it("t1: the fields the core lets go negative get the full keyboard, the rest decimal (D1303)", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await figures(zh);
    for (const key of investmentCenterFields) {
      const signed = investmentCenterFieldIssue(key, "-1") === undefined;
      expect(field(zh, key).getAttribute("inputmode"), key).toBe(signed ? "text" : "decimal");
    }
  });
});

describe("investment-centre page: labels (FAMA-26)", () => {
  it("has the same keys in both languages and an interpret label for the scope", () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
    for (const language of ["zh", "en"] as const)
      expect(interpretLabels[language].scopes.investmentCenter.detail).toBeTruthy();
  });
});
