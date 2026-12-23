// FAMA-88 (D1336, FA-30's choice): 转让是否属于销售 is one fieldset of two native radios sharing a
// name, 属于销售 checked by default — so Tab stops once, on the checked radio, before CA; the arrow
// keys move the check within the group and the page recalculates at once; the Tab order is the
// choice, CA, FV, P, R, n, r, then 载入 FA-43, then ✦, whichever radio is checked.
import { saleLeasebackNumberFields as fields } from "@erp/core/contracts/sale-leaseback";
import { fa43Contrasts, fa43Inputs, fa43SaleLeaseback } from "@erp/core/textbook";
import { act, fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { saleLeasebackEn as en } from "../src/sale-leaseback/sale-leaseback-labels-en.ts";
import {
  choose,
  claims,
  explain,
  input,
  open,
  radio,
  resetPage,
  sampleButton,
  tab,
  tables,
  tablesOf,
} from "./sale-leaseback-support.tsx";

afterEach(resetPage);

const sample = { inputs: fa43Inputs, expected: fa43SaleLeaseback.expected };

/** The page's Tab stops: a radio group stops once, on its checked radio. */
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>(".slb-inputs input, .slb-inputs button")].filter(
    (stop) => !(stop instanceof HTMLInputElement && stop.type === "radio" && !stop.checked),
  );

/** An arrow key on the focused radio, as a browser moves a native group: focus and check the next. */
function arrow(key: "ArrowDown" | "ArrowRight" | "ArrowUp" | "ArrowLeft") {
  const focused = document.activeElement as HTMLInputElement;
  expect(focused.type).toBe("radio");
  fireEvent.keyDown(focused, { key });
  const group = [
    ...document.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${focused.name}"]`),
  ];
  const step = key === "ArrowDown" || key === "ArrowRight" ? 1 : -1;
  const next = group[(group.indexOf(focused) + step + group.length) % group.length] as HTMLElement;
  act(() => next.focus());
  act(() => next.click());
}

describe("FAMA-88 the transfer choice", () => {
  it("is one fieldset named 转让是否属于销售 with two radios of one name, 属于销售 checked", async () => {
    await open();
    const set = document.querySelector("fieldset.slb-transfer") as HTMLFieldSetElement;
    expect(set.querySelector("legend")?.textContent).toBe("转让是否属于销售");
    const radios = [...set.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios).toEqual([radio("sale"), radio("notSale")]);
    expect(new Set(radios.map(({ name }) => name))).toEqual(new Set(["slb-transfer"]));
    expect(radios.map(({ checked }) => checked)).toEqual([true, false]);
  });

  it("names the choice in English", async () => {
    await open("", [], en);
    const set = document.querySelector("fieldset.slb-transfer") as HTMLFieldSetElement;
    expect(set.querySelector("legend")?.textContent).toBe("Is the transfer a sale?");
    expect(radio("sale", en).checked).toBe(true);
    expect(radio("notSale", en)).toBeTruthy();
  });

  it.each(["sale", "notSale"] as const)(
    "Tab stops once on the checked radio (%s), then CA … r and 载入 FA-43",
    async (transfer) => {
      await open("?sample=FA-43");
      choose(transfer);
      expect(tabStops()).toEqual([radio(transfer), ...fields.map(input), sampleButton()]);
    },
  );

  it("Tab goes from r to 载入 FA-43, then to ✦", async () => {
    await open();
    input("discountRate").focus();
    expect(tab()).toBe(sampleButton());
    expect(tab()).toBe(explain());
  });

  it("the arrow keys switch the choice and the tables follow at once", async () => {
    await open("?sample=FA-43");
    radio("sale").focus();
    arrow("ArrowDown");
    expect(radio("notSale").checked).toBe(true);
    expect(document.activeElement).toBe(radio("notSale"));
    expect(tables()).toEqual(tablesOf(fa43Contrasts.notSale));
    expect(claims()[1]).toBe("不终止确认资产，不确认使用权资产，也不确认处置利得。");
    arrow("ArrowUp");
    expect(radio("sale").checked).toBe(true);
    expect(tables()).toEqual(tablesOf(sample));
    arrow("ArrowRight");
    expect(radio("notSale").checked).toBe(true);
    arrow("ArrowLeft");
    expect(radio("sale").checked).toBe(true);
    expect(tables()).toEqual(tablesOf(sample));
  });

  it("the sample sets 属于销售 back after 不属于销售", async () => {
    await open();
    choose("notSale");
    fireEvent.click(sampleButton());
    expect(radio("sale").checked).toBe(true);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
