// AI-30 (D1122 §5 row h): variable costing's ✦ while the panel's code is still loading. The panel
// module is held until the test releases it; once loaded it stays cached, so the whole first load
// is one test: ③ leave the page, then ② open and collapse, then ① open and change an input.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { fixedAssetDepreciationZh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { variableCostingZh as zh } from "../src/management/variable-costing-labels.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import { settle, visit } from "./support/interpret-hold.ts";
import {
  explain,
  fill,
  panel,
  staleNotice,
  variableTable,
} from "./variable-costing-support.ts";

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
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});
const sample = "#/management/variable-costing?sample=MA-16";
const stale = () => staleNotice()?.textContent;

it("h: while the panel first loads, leaving, collapsing or changing an input leaves no panel", async () => {
  const fetcher = serve();
  prefer("zh", false, "red");
  window.history.replaceState(null, "", `/${sample}`);
  render(<App />);
  await variableTable(zh);

  fireEvent.click(explain(zh));
  visit("#/fixed-asset-depreciation");
  await screen.findByRole("heading", { name: fixedAssetDepreciationZh["depreciation.title"] });
  visit(sample);
  await variableTable(zh);

  fireEvent.click(explain(zh));
  fireEvent.click(explain(zh));
  expect(explain(zh).getAttribute("aria-expanded")).toBe("false");
  expect(stale()).toBe("");

  fireEvent.click(explain(zh));
  fill(zh, { salesUnits: "9000" });
  expect(explain(zh).getAttribute("aria-expanded")).toBe("false");
  expect(stale()).toBe(zh["variableCosting.stale"]);

  await act(async () => {
    gate.release();
    await settle();
  });
  expect(panel()).toBeNull();
  expect(stale()).toBe(zh["variableCosting.stale"]);
  expect(bodies(fetcher, "/api/v1/ai/interpret")).toEqual([]);
  fireEvent.click(explain(zh));
  expect(await screen.findByRole("complementary")).toBe(panel());
});
