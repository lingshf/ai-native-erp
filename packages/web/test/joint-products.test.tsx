// FAMA-44 (D1130): the joint products page — MA-18's deep link with the three methods and the
// decision, what the page discloses, the field rules and the product bounds. The ✦ state table is
// in the -state file, the async events in -races and the panel's first load in -loading.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { jointProductsEn as en } from "../src/management/joint-products-labels-en.ts";
import { jointProductsZh as zh } from "../src/management/joint-products-labels.ts";
import {
  breakFurther,
  comparison,
  field,
  jointCost,
  open,
  shownText,
  type Text,
  type,
} from "./joint-products-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const tables = () => [...document.querySelectorAll<HTMLElement>(".joint-table")];
/** The cells of each row named `name` in `table`: amounts first, then unit costs. */
function cellsOf(table: HTMLElement | undefined, name: RegExp) {
  return within(table as HTMLElement)
    .getAllByRole("row", { name })
    .map((row) =>
      within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent),
    );
}
const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;

describe("FAMA-44 joint products page", () => {
  it("opens MA-18 from ?sample=MA-18 with the three methods and the decision, then drops the parameter", async () => {
    await open("?sample=MA-18");
    expect(jointCost().value).toBe("120000.00");
    expect((document.getElementById("joint-j0-name") as HTMLInputElement).value).toBe("甲产品");
    const [amounts, unitCosts] = cellsOf(tables()[0], /^J1 甲产品/u);
    expect(amounts).toEqual(["72,000.00", "80,000.00", "83,636.36"]);
    expect(unitCosts).toEqual(["12.00", "13.33", "13.94"]);
    expect(cellsOf(tables()[0], /^J2 乙产品/u)[0]).toEqual(["48,000.00", "40,000.00", "36,363.64"]);
    expect(cellsOf(tables()[0], new RegExp(`^${zh["joint.total"]}`, "u"))[0]).toEqual([
      "120,000.00",
      "120,000.00",
      "120,000.00",
    ]);
    expect(shownText()).toContain(zh["joint.identity"].replace("{total}", "120,000.00"));
    expect(cellsOf(tables()[1], /^J1 甲产品/u)[0]).toEqual([
      "138,000.00",
      "120,000.00",
      "+18,000.00",
      zh["joint.choice.process"],
    ]);
    expect(within(tables()[1] as HTMLElement).queryByRole("row", { name: /^J2/u })).toBeNull();
    await vi.waitFor(() => expect(window.location.hash).toBe("#/management/joint-products"));
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-18", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.jointProducts;
    const last = detail
      .split(language === "zh" ? "。" : ". ")
      .filter(Boolean)
      .at(-1);
    expect(t["joint.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["joint.privacy"])).toBeTruthy();
  });

  it("case 2: processing B too gives a negative increment and the sell decision", async () => {
    await open("?sample=MA-18");
    type(field(1, "furtherCost"), "20000");
    type(field(1, "finalPrice"), "19");
    expect(cellsOf(tables()[1], /^J2 乙产品/u)[0]).toEqual([
      "56,000.00",
      "60,000.00",
      "−4,000.00",
      zh["joint.choice.sell"],
    ]);
  });

  // AUDIT-09 (D1155) MA18-4: the note holds for a joint cost of 0.00 too, so it never says the
  // joint cost was incurred.
  it.each([
    ["zh", zh, "加工与否都不改变联合成本，所以它与加工决策无关。", /已发生/u],
    [
      "en",
      en,
      "Processing or not does not change the joint cost, so it is irrelevant",
      /incurred/u,
    ],
  ] as const)(
    "in %s, a joint cost of 0.00 with a decision gets the neutral note",
    async (_, t, note, incurred) => {
      await open("?sample=MA-18", [], t as Text);
      type(jointCost(), "0");
      expect(t["joint.irrelevant"]).toContain(note);
      expect(shownText()).toContain(t["joint.irrelevant"]);
      expect(shownText()).not.toMatch(incurred);
    },
  );

  it("with no processing data there is no decision table", async () => {
    await open("?sample=MA-18");
    type(field(0, "furtherCost"), "");
    type(field(0, "finalPrice"), "");
    expect(tables()).toHaveLength(1);
    expect(screen.getByText(zh["joint.noDecision"])).toBeTruthy();
  });

  it("one processing field alone is incomplete; the empty one says so and no result shows", async () => {
    await open("?sample=MA-18");
    breakFurther();
    expect(field(0, "finalPrice").getAttribute("aria-invalid")).toBe("true");
    expect(issueOf(field(0, "finalPrice"))).toBe(zh["joint.issue.further_incomplete"]);
    expect(comparison()).toBeNull();
  });

  it("a plan worth nothing names the product; a fraction of a unit is out of range", async () => {
    await open("?sample=MA-18");
    type(field(0, "furtherCost"), "168000");
    expect(screen.getByRole("alert").textContent).toBe(
      zh["joint.issue.nrv_not_positive"].replace("{code}", "J1 甲产品"),
    );
    expect(comparison()).toBeNull();
    type(field(0, "furtherCost"), "30000");
    type(field(1, "quantity"), "1.5");
    expect(issueOf(field(1, "quantity"))).toBe("须为 1 到 99,999,999 的整数。");
  });

  it("a price over the bound is too large; an empty joint cost is required but shows no message", async () => {
    await open("?sample=MA-18");
    type(field(1, "splitPrice"), "1000000");
    expect(issueOf(field(1, "splitPrice"))).toBe("不能超过 999,999.99。");
    type(field(1, "splitPrice"), "15");
    type(jointCost(), "");
    expect(jointCost().getAttribute("aria-invalid")).toBeNull();
    expect(comparison()).toBeNull();
    expect(screen.getByText(zh["joint.incomplete"])).toBeTruthy();
  });

  it("keeps two or three products; the buttons are disabled at the bounds", async () => {
    await open();
    const add = screen.getByRole("button", { name: zh["joint.add"] }) as HTMLButtonElement;
    const remove = (code: string) =>
      screen.getByRole("button", { name: `删除 ${code}` }) as HTMLButtonElement;
    expect(remove("J1").disabled).toBe(true);
    fireEvent.click(add);
    expect(add.disabled).toBe(true);
    expect(field(2, "quantity")).toBeTruthy();
    expect(remove("J1").disabled).toBe(false);
    fireEvent.click(remove("J3"));
    expect(field(2, "quantity")).toBeNull();
    expect(remove("J1").disabled).toBe(true);
    expect(add.disabled).toBe(false);
  });

  it("speaks English with the English names and the same figures", async () => {
    await open("?sample=MA-18", [], en);
    expect(screen.getByRole("heading", { name: en["joint.results"] })).toBeTruthy();
    expect(cellsOf(tables()[0], /^J1 Product A/u)[0]).toEqual([
      "72,000.00",
      "80,000.00",
      "83,636.36",
    ]);
    expect(cellsOf(tables()[1], /^J1 Product A/u)[0]?.at(-1)).toBe(en["joint.choice.process"]);
  });
});
