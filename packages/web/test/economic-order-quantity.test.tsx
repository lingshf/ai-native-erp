// FAMA-49 (D1142): the economic order quantity page — MA-20's deep link with the order quantity,
// the annual costs beside a custom size and the reorder point; each note only when its claim
// holds (the task's claim table), what the page discloses and the field rules. The ✦ state table
// is in the -state file, the async events in -races and the panel's first load in -loading.
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { economicOrderQuantityEn as en } from "../src/management/economic-order-quantity-labels-en.ts";
import { economicOrderQuantityZh as zh } from "../src/management/economic-order-quantity-labels.ts";
import {
  costColumns,
  costRow,
  costs,
  field,
  open,
  shownText,
  type Text,
  type,
} from "./economic-order-quantity-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const issueOf = (element: HTMLElement) =>
  document.getElementById(element.getAttribute("aria-describedby") ?? "")?.textContent;
/** The value cell of a two-column figure row such as Q or the reorder point. */
const figure = (name: string) =>
  [...document.querySelectorAll(".eoq-table tr")]
    .find((row) => row.querySelector("th")?.textContent === name)
    ?.querySelector("td")?.textContent;
/** Types each field's value in turn over MA-20. */
const fill = (values: Record<string, string>) => {
  for (const [name, value] of Object.entries(values)) type(field(name), value);
};
const shows = (text: string) => shownText().includes(text);

describe("FAMA-49 economic order quantity page", () => {
  it("opens MA-20 from ?sample=MA-20 with Q, the costs beside Qu 400 and the reorder point", async () => {
    await open("?sample=MA-20");
    expect(field("customQuantity").value).toBe("400");
    expect(shows("Q* = √(2DK/H) ≈ 600.00（只作说明）")).toBe(true);
    expect(figure(zh["eoq.quantity"])).toBe("600");
    expect(figure(zh["eoq.orders"])).toBe("6.00");
    expect(costColumns()).toEqual(["项目", "经济订货量 600 件", "自定批量 400 件"]);
    expect(costRow(zh["eoq.row.orderingCost"])).toEqual(["1,200.00", "1,800.00"]);
    expect(costRow(zh["eoq.row.holdingCost"])).toEqual(["1,200.00", "800.00"]);
    expect(costRow(zh["eoq.row.safetyStockCost"])).toEqual(["120.00", "120.00"]);
    expect(costRow(zh["eoq.row.total"])).toEqual(["2,520.00", "2,720.00"]);
    expect(costRow(zh["eoq.row.extra"])).toEqual(["—", "200.00"]);
    expect(document.querySelector(".eoq-extra")?.textContent).toBe("200.00");
    expect(figure(zh["eoq.leadDemand"])).toBe("50.00");
    expect(figure(zh["eoq.reorderPoint"])).toBe("80");
    await vi.waitFor(() =>
      expect(window.location.hash).toBe("#/management/economic-order-quantity"),
    );
  });

  it("case 1 shows the balanced, safety stock and costs-more notes and no other", async () => {
    await open("?sample=MA-20");
    expect(shows(zh["eoq.note.balanced"])).toBe(true);
    expect(shows("安全库存每年增加储存成本 120.00 元，但不改变经济订货量。")).toBe(true);
    expect(shows("自定批量 400 件每年多花 200.00 元。")).toBe(true);
    for (const note of ["neighbours", "tie", "belowOne", "roundedUp", "same"] as const)
      expect(shows(zh[`eoq.note.${note}`])).toBe(false);
  });

  it("case 2 compares the whole sizes beside Q* and takes 11, not Q* rounded to 10", async () => {
    await open("?sample=MA-20");
    fill({ demand: "1101", orderCost: "0.10", holdingCost: "2" });
    expect(shows("≈ 10.49")).toBe(true);
    expect(figure(zh["eoq.candidates"])).toBe("10 / 11");
    expect(figure(zh["eoq.quantity"])).toBe("11");
    expect(costRow(zh["eoq.row.total"])[0]).toBe("81.01");
    expect(figure(zh["eoq.reorderPoint"])).toBe("46");
    expect(shows(zh["eoq.note.neighbours"])).toBe(true);
    expect(shows(zh["eoq.note.roundedUp"])).toBe(true);
    for (const note of ["balanced", "tie", "belowOne"] as const)
      expect(shows(zh[`eoq.note.${note}`])).toBe(false);
  });

  it("case 3 orders one when the formula gives less than one", async () => {
    await open("?sample=MA-20");
    fill({ demand: "1", orderCost: "0.01", holdingCost: "999", leadDays: "0", safetyStock: "0" });
    expect(figure(zh["eoq.quantity"])).toBe("1");
    expect(costRow(zh["eoq.row.total"])[0]).toBe("499.51");
    expect(shows(zh["eoq.note.belowOne"])).toBe(true);
    expect(shows(zh["eoq.note.neighbours"])).toBe(false);
  });

  it("case 6 takes the smaller of two equal sizes; no safety stock, no safety note", async () => {
    await open("?sample=MA-20");
    fill({
      demand: "110",
      orderCost: "1",
      holdingCost: "2",
      safetyStock: "0",
      customQuantity: "11",
    });
    expect(figure(zh["eoq.quantity"])).toBe("10");
    expect(costRow(zh["eoq.row.total"])).toEqual(["21.00", "21.00"]);
    expect(shows(zh["eoq.note.tie"])).toBe(true);
    expect(shows("安全库存每年增加")).toBe(false);
    // Case 10: the other candidate costs exactly the same.
    expect(shows(zh["eoq.note.same"])).toBe(true);
    expect(document.querySelector(".eoq-extra")).toBeNull();
  });

  it("case 7: a custom size equal to Q claims neither more nor the same", async () => {
    await open("?sample=MA-20");
    type(field("customQuantity"), "600");
    expect(costRow(zh["eoq.row.extra"])).toEqual(["—", "0.00"]);
    expect(shows("自定批量 600 件每年多花")).toBe(false);
    expect(shows(zh["eoq.note.same"])).toBe(false);
  });

  it("case 9: the total rounds from the exact sum, so Qu 4 costs the same to the cent", async () => {
    await open("?sample=MA-20");
    fill({
      demand: "1",
      orderCost: "0.13",
      holdingCost: "0.01",
      leadDays: "0",
      safetyStock: "0",
      customQuantity: "4",
    });
    expect(figure(zh["eoq.quantity"])).toBe("5");
    expect(costRow(zh["eoq.row.total"])).toEqual(["0.05", "0.05"]);
    expect(shows(zh["eoq.rounding"])).toBe(true);
    expect(shows(zh["eoq.note.same"])).toBe(true);
  });

  it("case 11: ordering more than Q costs more too", async () => {
    await open("?sample=MA-20");
    type(field("customQuantity"), "900");
    expect(costRow(zh["eoq.row.total"])).toEqual(["2,520.00", "2,720.00"]);
    expect(shows("自定批量 900 件每年多花 200.00 元。")).toBe(true);
  });

  it.each([
    ["zh", zh],
    ["en", en],
  ] as const)("says in %s exactly what the panel discloses (S58 rule 2)", async (language, t) => {
    await open("?sample=MA-20", [], t as Text);
    const { summary, detail } = interpretLabels[language].scopes.economicOrderQuantity;
    const sentences = detail.split(language === "zh" ? "。" : ". ").filter(Boolean);
    const last = sentences[sentences.length - 1];
    expect(t["eoq.privacy"]).toBe(
      language === "zh" ? `${summary}。${last}。` : `${summary}. ${last}`,
    );
    expect(screen.getByText(t["eoq.privacy"])).toBeTruthy();
  });

  it("case 12: each field names its own problem and no stale result stays", async () => {
    await open("?sample=MA-20");
    fill({ demand: "0", orderCost: "0", customQuantity: "0", holdingCost: "" });
    expect(issueOf(field("demand"))).toBe(zh["eoq.issue.out_of_range.count"]);
    expect(issueOf(field("orderCost"))).toBe(zh["eoq.issue.out_of_range.cost"]);
    expect(issueOf(field("customQuantity"))).toBe(zh["eoq.issue.out_of_range.count"]);
    expect(field("holdingCost").getAttribute("aria-invalid")).toBeNull();
    expect(costs()).toBeNull();
    expect(screen.getByText(zh["eoq.fixFields"])).toBeTruthy();
  });

  it("case 12′: a lead time longer than the working year is out of range", async () => {
    await open("?sample=MA-20");
    fill({ workingDays: "5", leadDays: "6" });
    expect(issueOf(field("leadDays"))).toBe(zh["eoq.issue.out_of_range.leadDays"]);
    expect(costs()).toBeNull();
  });

  it("starts empty without the link and loads MA-20 from its button", async () => {
    await open();
    expect(costs()).toBeNull();
    expect(screen.getByText(zh["eoq.incomplete"])).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: zh["eoq.sample"] }));
    await vi.waitFor(() => expect(costs()).not.toBeNull());
    expect(figure(zh["eoq.reorderPoint"])).toBe("80");
  });

  it("speaks English with the same figures", async () => {
    await open("?sample=MA-20", [], en);
    expect(screen.getByRole("heading", { name: en["eoq.results"] })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: en["eoq.field.leadDays"] })).toBeTruthy();
    expect(costRow(en["eoq.row.total"])).toEqual(["2,520.00", "2,720.00"]);
    expect(figure(en["eoq.reorderPoint"])).toBe("80");
  });
});
