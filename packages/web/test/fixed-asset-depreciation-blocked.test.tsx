// UI-18 (D1226 ②): the depreciation page's blocked ✦ in both languages — reachable by Tab,
// described by the visible reason, inert to Enter and click, and closing an open panel.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { fixedAssetDepreciationEn as en } from "../src/fixed-assets/fixed-asset-depreciation-labels-en.ts";
import { fixedAssetDepreciationZh as zh } from "../src/fixed-assets/fixed-asset-depreciation-labels.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
} from "./asset-interpret-blocked-support.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";
import { at, comparisonTable, field, type Text } from "./fixed-asset-depreciation-support.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const blocked = (language: "zh" | "en", t: Text): BlockedExplain => ({
  language,
  label: t["depreciation.explain"],
  reasonId: "depreciation-blocked",
  reason: `${t["depreciation.incomplete"]} ${t["depreciation.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("depreciation's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["depreciation.field.cost"]);
    const page = blocked(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when an input is cleared", async () => {
    at("?sample=FA-20");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await comparisonTable(t);
    await expectPanelClosesWhenBlocked(blocked(language, t), () =>
      fireEvent.change(field(t, "cost"), { target: { value: "" } }),
    );
  });
});
