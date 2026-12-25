// FAMA-98 (D1364, FA-43's choice): 付款方式 is one fieldset of two native radios sharing a name,
// 延期收款 checked by default — so Tab stops once, on the checked radio, before K; each radio is
// named by its own label; the arrow keys move the check within the group and the page
// recalculates at once: advance payment changes table 2's heads and the price's side (case a);
// the Tab order is the choice, K, n, r, then 载入 FA-48, then ✦, whichever radio is checked.
import { significantFinancingNumberFields as fields } from "@erp/core/contracts/significant-financing";
import { fa48Contrasts, fa48SignificantFinancing as sample } from "@erp/core/textbook";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { significantFinancingEn as en } from "../src/significant-financing/significant-financing-labels-en.ts";
import {
  arrow,
  choose,
  claims,
  explain,
  heads,
  input,
  open,
  radio,
  resetPage,
  sampleButton,
  scheduleHeads,
  tab,
  tables,
  tablesOf,
  toAdvance,
} from "./significant-financing-support.tsx";

afterEach(resetPage);

const advance = fa48Contrasts.a ?? sample;

/** The page's Tab stops: a radio group stops once, on its checked radio. */
const tabStops = () =>
  [...document.querySelectorAll<HTMLElement>(".sfc-inputs input, .sfc-inputs button")].filter(
    (stop) => !(stop instanceof HTMLInputElement && stop.type === "radio" && !stop.checked),
  );

describe("FAMA-98 the payment timing choice", () => {
  it("is one fieldset named 付款方式 with two radios of one name, 延期收款 checked", async () => {
    await open();
    const set = document.querySelector("fieldset.sfc-timing") as HTMLFieldSetElement;
    expect(set.querySelector("legend")?.textContent).toBe("付款方式");
    const radios = [...set.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
    expect(radios).toEqual([radio("deferred"), radio("advance")]);
    expect(new Set(radios.map(({ name }) => name))).toEqual(new Set(["sfc-timing"]));
    expect(radios.map(({ value }) => value)).toEqual(["deferred", "advance"]);
    expect(radios.map(({ checked }) => checked)).toEqual([true, false]);
  });

  it("names each radio by the label around it; a click on the words chooses it", async () => {
    await open();
    expect(radio("deferred").labels?.[0]?.textContent).toBe("延期收款：先转让商品，后一次收款");
    expect(radio("advance").labels?.[0]?.textContent).toBe("预收款：先一次收款，后转让商品");
    expect(radio("advance").closest("label")?.className).toBe("sfc-radio");
    fireEvent.click(radio("advance").labels?.[0] as HTMLLabelElement);
    expect(radio("advance").checked).toBe(true);
  });

  it("names the choice in English", async () => {
    await open("", [], en);
    const set = document.querySelector("fieldset.sfc-timing") as HTMLFieldSetElement;
    expect(set.querySelector("legend")?.textContent).toBe("Payment timing");
    expect(radio("deferred", en).checked).toBe(true);
    expect(radio("deferred", en).labels?.[0]?.textContent).toBe(
      "Deferred: goods first, one payment later",
    );
    expect(radio("advance", en).labels?.[0]?.textContent).toBe(
      "Advance: one payment first, goods later",
    );
  });

  it.each(["deferred", "advance"] as const)(
    "Tab stops once on the checked radio (%s), then K, n, r and 载入 FA-48",
    async (timing) => {
      await open("?sample=FA-48");
      choose(timing);
      expect(tabStops()).toEqual([radio(timing), ...fields.map(input), sampleButton()]);
    },
  );

  it("Tab goes from the radio to K, n, r, to 载入 FA-48, then to ✦", async () => {
    await open();
    expect(tabStops()).toEqual([radio("deferred"), ...fields.map(input), sampleButton()]);
    // tab() walks DOM order without radio-group semantics, so it starts after the group.
    sampleButton().focus();
    expect(tab()).toBe(explain());
  });
});

describe("FAMA-98 advance payment", () => {
  it("case a: table 2's heads name the contract liability and interest expense", async () => {
    await open("?sample=FA-48");
    toAdvance();
    expect(tables()).toEqual(tablesOf(advance));
    expect(heads()[1]).toEqual(["年度", "期初合同负债", "利息费用", "期末合同负债"]);
    expect(heads()[1]).toEqual(scheduleHeads("advance"));
    expect(claims()[1]).toContain("高于合同对价");
  });

  it("heads table 2 in English under each timing", async () => {
    await open("?sample=FA-48", [], en);
    expect(heads()[1]).toEqual(scheduleHeads("deferred", en));
    choose("advance", en);
    expect(heads()[1]).toEqual([
      "Year",
      "Opening contract liability",
      "Interest expense",
      "Closing contract liability",
    ]);
  });

  it("the same numbers advance: the consideration grows instead of being discounted", async () => {
    await open("?sample=FA-48");
    choose("advance");
    expect(tables()[0]?.[1]).toEqual([
      ["合同对价", "1,210,000.00"],
      ["交易价格", "1,464,100.00"],
      ["融资成分", "254,100.00"],
    ]);
    expect(tables()[1]?.[1][0]).toEqual(["第 1 年", "1,210,000.00", "121,000.00", "1,331,000.00"]);
  });

  it("the arrow keys switch the choice and the tables follow at once", async () => {
    await open("?sample=FA-48");
    toAdvance();
    choose("deferred");
    radio("deferred").focus();
    arrow("ArrowDown");
    expect(radio("advance").checked).toBe(true);
    expect(document.activeElement).toBe(radio("advance"));
    expect(tables()).toEqual(tablesOf(advance));
    arrow("ArrowUp");
    expect(radio("deferred").checked).toBe(true);
    expect(heads()[1]).toEqual(scheduleHeads("deferred"));
    arrow("ArrowRight");
    expect(radio("advance").checked).toBe(true);
    arrow("ArrowLeft");
    expect(radio("deferred").checked).toBe(true);
  });

  it("the sample sets 延期收款 back after 预收款", async () => {
    await open();
    choose("advance");
    fireEvent.click(sampleButton());
    expect(radio("deferred").checked).toBe(true);
    expect(tables()).toEqual(tablesOf(sample));
  });
});
