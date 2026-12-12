import { act, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { tradeInterpretWords } from "../src/trade-master/trade-interpret.tsx";
import { listKey, openTrade, party, terms, tradeUi } from "./support/trade-interpret-api.tsx";

// AI-31 AC4 h (D1167 ④): while the panel's code first loads, a row owns the one panel from its
// click. The panel module is held until the test releases it; once loaded it stays cached, so the
// whole first load is one test.
const gate = vi.hoisted(() => {
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { loaded, release: () => release() };
});
vi.mock("../src/ai-interpret/interpret-panel.tsx", async (importOriginal) => {
  await gate.loaded;
  return importOriginal();
});

afterEach(() => {
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});
const zh = tradeInterpretWords.zh;
const ui = tradeUi();
const disabled = (code: string) => ui.star(code).getAttribute("aria-disabled");

it("h: while the panel first loads, only the pressed row opens; collapsing or switching kind frees the others", async () => {
  const more = { [listKey("DEFAULT", "tradeTerms")]: [[terms("NET30")]] };
  const { held } = openTrade(["V1", "V2"].map(party), "zh", more);
  const x = await ui.findStar("V1");
  const y = ui.star("V2");
  fireEvent.click(x);
  expect(disabled("V2")).toBe("true");
  expect(y.title).toBe(zh.other);
  fireEvent.click(y);
  expect(y.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(x);
  expect(disabled("V2")).toBeNull();

  fireEvent.click(y);
  expect(disabled("V1")).toBe("true");
  fireEvent.change(ui.kind(), { target: { value: "tradeTerms" } });
  await ui.findStar("NET30");
  fireEvent.change(ui.kind(), { target: { value: "tradeParty" } });
  await ui.findStar("V1");
  expect(disabled("V1")).toBeNull();
  expect(disabled("V2")).toBeNull();

  fireEvent.click(ui.star("V1"));
  fireEvent.click(ui.star("V2"));
  await act(async () => gate.release());
  await ui.findPanel();
  expect(ui.panels()).toHaveLength(1);
  expect(ui.star("V1").getAttribute("aria-expanded")).toBe("true");
  expect(ui.star("V2").getAttribute("aria-expanded")).toBe("false");
  expect(held).toEqual([]);
});
