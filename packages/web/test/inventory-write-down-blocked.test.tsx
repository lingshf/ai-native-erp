// UI-18 (D1226 ②): the inventory write-down page's blocked ✦ in both languages — reachable by Tab,
// described by the visible reason, inert to Enter and click, and closing an open panel.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import {
  inventoryWriteDownEn as en,
  inventoryWriteDownZh as zh,
} from "../src/inventory/inventory-write-down-labels.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
} from "./asset-interpret-blocked-support.ts";
import { prefer } from "./bank-reconciliation-support.ts";
import { serve } from "./cvp-stub.ts";
import { at, cell, itemTable, type Text } from "./inventory-write-down-support.ts";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const blocked = (language: "zh" | "en", t: Text): BlockedExplain => ({
  language,
  label: t["writeDown.explain"],
  reasonId: "write-down-blocked",
  reason: `${t["writeDown.incomplete"]} ${t["writeDown.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("inventory write-down's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByRole("button", { name: t["writeDown.sample"] });
    const page = blocked(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when an input breaks", async () => {
    at("?sample=FA-9");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await itemTable(t);
    await expectPanelClosesWhenBlocked(blocked(language, t), () =>
      fireEvent.change(cell(t, 2, "cost"), { target: { value: "-1" } }),
    );
  });
});
