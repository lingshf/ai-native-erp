// FAMA-46 (D1135): the earnings per share page — FA-23's deep link with its figures and dilution
// trials, what the page discloses, the field rules and the list bounds. The ✦ state table is in
// the -state file, the async events in -races and the panel's first load in -loading.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type EarningsPerShareInput,
  earningsPerShareFieldIssues,
} from "@erp/core/contracts/earnings-per-share";
import { fa23Inputs } from "@erp/core/textbook";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { earningsPerShareEn as en } from "../src/earnings/earnings-per-share-labels-en.ts";
import { earningsPerShareZh as zh } from "../src/earnings/earnings-per-share-labels.ts";
import {
  breakShares,
  diluted,
  field,
  figure,
  head,
  lowerAverage,
  open,
  type Text,
  type,
} from "./earnings-per-share-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const dilutionTable = () => document.querySelectorAll<HTMLElement>(".eps-table")[1];
/** The cells of the dilution row for potential share `id`, e.g. `O1`: its order, then figures. */
const stepCells = (id: string) => {
  const row = [...dilutionTable().querySelectorAll("tbody tr")].find(
    (candidate) => candidate.querySelector("th")?.textContent === id,
  );
  return [...(row?.querySelectorAll("td") ?? [])].map((cell) => cell.textContent);
};
const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;
const button = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const shown = () => document.querySelector(".eps")?.textContent ?? "";

describe("FAMA-46 earnings per share page", () => {
  it("opens FA-23 from ?sample=FA-23 with basic 1.00 and diluted 0.88, then drops the parameter", async () => {
    await open("?sample=FA-23");
    expect(head("profit").value).toBe("12100000.00");
    expect(figure(zh["eps.figure.available"])).toBe("11,500,000.00");
    expect(figure(zh["eps.figure.weightedShares"])).toBe("11,500,000.00");
    expect(figure(zh["eps.figure.basic"])).toBe("1.00");
    expect(diluted()).toBe("0.88");
    expect(stepCells("O1")).toEqual([
      "1",
      "0.00",
      "200,000.00",
      "0.00",
      "0.98",
      zh["eps.conclusion.included"],
    ]);
    expect(stepCells("C1")).toEqual([
      "2",
      "600,000.00",
      "2,000,000.00",
      "0.30",
      "0.88",
      zh["eps.conclusion.included"],
    ]);
    expect(shown()).toContain(zh["eps.processNote"]);
    await vi.waitFor(() => expect(window.location.hash).toBe("#/earnings-per-share"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=FA-23", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.earningsPerShare;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["eps.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["eps.privacy"])).toBeTruthy();
  });

  it("an option at or below its exercise price is not tried; C1 alone dilutes to 0.90", async () => {
    await open("?sample=FA-23");
    lowerAverage();
    expect(stepCells("C1").slice(-2)).toEqual(["0.90", zh["eps.conclusion.included"]]);
    expect(stepCells("O1")).toEqual(["2", "0.00", "0.00", "—", "—", zh["eps.conclusion.unranked"]]);
    expect(diluted()).toBe("0.90");
  });

  it("with a loss every potential share is antidilutive, the option included", async () => {
    await open("?sample=FA-23");
    type(head("profit"), "-12100000");
    expect(figure(zh["eps.figure.basic"])).toBe("−1.10");
    expect(diluted()).toBe("−1.10");
    expect(stepCells("O1").at(-1)).toBe(zh["eps.conclusion.excluded"]);
    expect(stepCells("C1").at(-1)).toBe(zh["eps.conclusion.excluded"]);
    expect(shown()).toContain(zh["eps.lossNote"]);
  });

  it("a bond whose trial raises EPS is excluded; with no potential shares diluted equals basic", async () => {
    await open("?sample=FA-23");
    type(field("convertibles", 0, "interest"), "8000000");
    expect(stepCells("C1").slice(-2)).toEqual(["1.28", zh["eps.conclusion.excluded"]]);
    expect(diluted()).toBe("0.98");
    fireEvent.click(button("删除 O1"));
    fireEvent.click(button("删除 C1"));
    expect(dilutionTable().querySelectorAll("tbody tr")).toHaveLength(0);
    expect(diluted()).toBe("1.00");
    expect(shown()).toContain(zh["eps.noPotential"]);
  });

  it("a buyback that leaves no shares names its change; bad fields say why and hide the result", async () => {
    await open("?sample=FA-23");
    type(field("changes", 1, "shares"), "-20000000");
    expect(screen.getByRole("alert").textContent).toBe(
      zh["eps.issue.shares_not_positive"].replace("{code}", "变动 2"),
    );
    expect(diluted()).toBeUndefined();
    type(field("changes", 1, "shares"), "0");
    expect(issueOf(field("changes", 1, "shares"))).toBe(
      "须为非零整数，绝对值不超过 9,999,999,999。",
    );
    type(field("changes", 1, "shares"), "-1200000");
    breakShares();
    expect(issueOf(field("convertibles", 0, "shares"))).toBe("须为 1 到 9,999,999,999 的整数。");
    type(field("convertibles", 0, "taxRate"), "100.5");
    expect(issueOf(field("convertibles", 0, "taxRate"))).toBe(zh["eps.issue.taxRate"]);
    type(field("options", 0, "exercisePrice"), "8.001");
    expect(issueOf(field("options", 0, "exercisePrice"))).toBe(zh["eps.issue.invalid"]);
  });

  it("an empty field is required but shows no message", async () => {
    await open("?sample=FA-23");
    type(head("openingShares"), "");
    expect(head("openingShares").getAttribute("aria-invalid")).toBeNull();
    expect(diluted()).toBeUndefined();
    expect(screen.getByText(zh["eps.incomplete"])).toBeTruthy();
  });

  it("a change's month is a select from January to December", async () => {
    await open("?sample=FA-23");
    const month = field("changes", 0, "month") as unknown as HTMLSelectElement;
    expect([...month.options].map((option) => option.value)).toEqual(
      Array.from({ length: 12 }, (_, i) => `${i + 1}`),
    );
    expect(month.value).toBe("4");
    fireEvent.change(month, { target: { value: "1" } });
    expect(figure(zh["eps.figure.weightedShares"])).toBe("12,100,000.00");
  });

  it("keeps 0–4 changes from the keyboard: add disables at 4, row 4 is reachable, remove re-enables", async () => {
    await open("?sample=FA-23");
    const add = button(zh["eps.add.changes"]);
    fireEvent.click(add);
    fireEvent.click(add);
    expect(add.disabled).toBe(true);
    for (const control of [field("changes", 3, "shares"), button("删除 变动 4")]) {
      control.focus();
      expect(document.activeElement).toBe(control);
    }
    fireEvent.click(button("删除 变动 4"));
    fireEvent.click(button("删除 变动 3"));
    expect(field("changes", 2, "shares")).toBeNull();
    expect(add.disabled).toBe(false);
  });

  it.each([
    ["options", "O"],
    ["convertibles", "C"],
  ] as const)(
    "keeps 0–2 %s: add disables at 2; removing all empties the trials",
    async (list, code) => {
      await open("?sample=FA-23");
      const add = button(zh[`eps.add.${list}`]);
      fireEvent.click(add);
      expect(add.disabled).toBe(true);
      fireEvent.click(button(`删除 ${code}2`));
      expect(add.disabled).toBe(false);
      fireEvent.click(button(`删除 ${code}1`));
      expect(field(list, 0, list === "options" ? "count" : "shares")).toBeNull();
      expect(stepCells(`${code}1`)).toEqual([]);
      fireEvent.click(add);
      expect(field(list, 0, list === "options" ? "count" : "shares")).toBeTruthy();
    },
  );

  it("speaks English with the same figures", async () => {
    await open("?sample=FA-23", [], en);
    expect(screen.getByRole("heading", { name: en["eps.results"] })).toBeTruthy();
    expect(figure(en["eps.figure.diluted"])).toBe("0.88");
    expect(stepCells("C1").at(-1)).toBe(en["eps.conclusion.included"]);
  });

  // AUDIT-07 (D1157): without O1, C1 at 1.00 a share leaves EPS at exactly 1.00: no effect, not
  // antidilutive; the sample never says so.
  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("in %s a trial that leaves EPS unchanged has no effect", async (_, t) => {
    await open("?sample=FA-23", [], t as Text);
    expect(shown()).not.toContain(t["eps.conclusion.noEffect"]);
    fireEvent.click(button(t === zh ? "删除 O1" : "Remove O1"));
    type(field("convertibles", 0, "interest"), "2000000");
    type(field("convertibles", 0, "taxRate"), "0");
    expect(stepCells("C1").slice(-2)).toEqual(["1.00", t["eps.conclusion.noEffect"]]);
    expect(shown()).not.toContain(t["eps.conclusion.excluded"]);
  });
});

/** FA-23 with the field at `path` (e.g. `["changes", "1", "shares"]`) set to `value`. */
function withValue([list, index, name]: readonly string[], value: string): EarningsPerShareInput {
  if (index === undefined) return { ...fa23Inputs, [list as string]: value };
  const rows = fa23Inputs[list as "changes"] as readonly object[];
  const changed = rows.map((row, at) =>
    at === Number(index) ? { ...row, [name as string]: value } : row,
  );
  return { ...fa23Inputs, [list as string]: changed };
}
/** The core field rule finds nothing wrong with `value` in the field at `path`. */
const accepts = (path: readonly string[], value: string) =>
  !earningsPerShareFieldIssues(withValue(path, value)).some(
    (issue) => issue.path.join("-") === path.join("-"),
  );

describe("S75 ⑤ signed fields' keyboard (D1289)", () => {
  it("t1: fields the core lets go negative get the full keyboard, whole shares numeric, the rest decimal", async () => {
    await open("?sample=FA-23");
    const inputs = [...document.querySelectorAll<HTMLInputElement>("input[id^='eps-']")];
    expect(inputs.length).toBeGreaterThan(0);
    for (const input of inputs) {
      const path = input.id.split("-").slice(1);
      const expected = accepts(path, "-1") ? "text" : accepts(path, "1.5") ? "decimal" : "numeric";
      expect(input.getAttribute("inputmode"), input.id).toBe(expected);
    }
  });
});
