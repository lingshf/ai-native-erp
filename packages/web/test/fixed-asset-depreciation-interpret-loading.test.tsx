// AI-30 (D1122 §5 row h): depreciation's ✦ while the panel's code is still loading. The panel
// module is held until the test releases it; once loaded it stays cached, so the whole first load
// is one test: ③ leave the page, ② open and collapse, ① a general edit, then leaving the units
// inputs, whose panel appears blank with the notice once the module arrives.
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import { variableCostingZh } from "../src/management/variable-costing-labels.ts";
import { bodies } from "./cvp-stub.ts";
import { at, comparisonTable, explain, field } from "./fixed-asset-depreciation-support.ts";
import {
  changed,
  choose,
  enter,
  open,
  panel,
  usedUp,
} from "./fixed-asset-depreciation-units-support.tsx";
import { settle, visit } from "./support/interpret-hold.ts";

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
const expanded = () => explain(zh).getAttribute("aria-expanded");

it("h: while the panel first loads, only leaving the units inputs leaves a panel, blank and marked", async () => {
  at("?sample=FA-20");
  const fetcher = await open();

  fireEvent.click(explain(zh));
  visit("#/management/variable-costing");
  await screen.findByRole("heading", { name: variableCostingZh["variableCosting.title"] });
  visit("#/fixed-asset-depreciation?sample=FA-20");
  await comparisonTable(zh);
  enter(usedUp, ["1000", "900", "100"]);

  fireEvent.click(explain(zh));
  fireEvent.click(explain(zh));
  expect(expanded()).toBe("false");

  fireEvent.click(explain(zh));
  fireEvent.change(field(zh, "periodUnits"), { target: { value: "50" } });
  expect(expanded()).toBe("false");
  expect(changed()).toBeNull();

  fireEvent.click(explain(zh));
  choose("straightLine");
  expect(changed()).toBeTruthy();

  await act(async () => {
    gate.release();
    await settle();
  });
  const aside = await screen.findByRole("complementary", { name: interpretLabels.zh.title });
  expect(aside).toBe(panel());
  expect(within(aside).getByText(interpretLabels.zh.empty)).toBeTruthy();
  expect(changed()).toBeTruthy();
  expect(bodies(fetcher, "/api/v1/ai/interpret")).toEqual([]);
});
