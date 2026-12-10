import { act, fireEvent } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { dimensionInterpretWords } from "../src/dimensions/dimension-interpret.tsx";
import { definition, dimensionsUi, openDimensions } from "./support/dimension-interpret-api.tsx";

// AI-29 AC4 h (D1121 ⑥): while the panel's code first loads, a row owns the one panel from its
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
const zh = dimensionInterpretWords.zh;
const ui = dimensionsUi();
const disabled = (code: string) => ui.star(code).getAttribute("aria-disabled");

it("h: while the panel first loads, only the pressed row opens; collapsing or switching kind frees the others", async () => {
  const { held } = openDimensions(["DEPT", "SITE"].map(definition));
  const x = await ui.findStar("DEPT");
  const y = ui.star("SITE");
  fireEvent.click(x);
  expect(disabled("SITE")).toBe("true");
  expect(y.title).toBe(zh.other);
  fireEvent.click(y);
  expect(y.getAttribute("aria-expanded")).toBe("false");
  fireEvent.click(x);
  expect(disabled("SITE")).toBeNull();

  fireEvent.click(y);
  expect(disabled("DEPT")).toBe("true");
  fireEvent.change(ui.kind(), { target: { value: "structure" } });
  fireEvent.change(ui.kind(), { target: { value: "dimension" } });
  await ui.findStar("DEPT");
  expect(disabled("DEPT")).toBeNull();
  expect(disabled("SITE")).toBeNull();

  fireEvent.click(ui.star("DEPT"));
  fireEvent.click(ui.star("SITE"));
  await act(async () => gate.release());
  await ui.findPanel();
  expect(ui.panels()).toHaveLength(1);
  expect(ui.star("DEPT").getAttribute("aria-expanded")).toBe("true");
  expect(ui.star("SITE").getAttribute("aria-expanded")).toBe("false");
  expect(held).toEqual([]);
});
