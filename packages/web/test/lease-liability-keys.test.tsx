// FAMA-32 (D1047 AC3): the lease-liability page by keyboard alone, and every field's bound N passing
// and N+1 refused on the page, read out by role="alert" — the same rule the unit and HTTP tests
// hold.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fa14LeaseLiability as fa14 } from "@erp/core/textbook";
import { App } from "../src/App.tsx";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { leaseLiabilityZh as zh } from "../src/lease/lease-liability-labels.ts";
import { leaseLiabilityEn as en } from "../src/lease/lease-liability-labels-en.ts";
import {
  type BlockedExplain,
  expectActivationIgnored,
  expectBlockedAndDescribed,
  expectPanelClosesWhenBlocked,
  type Language,
} from "./asset-interpret-blocked-support.ts";
import { prefer, press, tabTo, type } from "./bank-reconciliation-support.ts";
import { bodies, serve } from "./cvp-stub.ts";
import {
  at,
  chooseByKeyboard,
  explain,
  field,
  journalTable,
  radio,
  type Text,
  table,
  tabToField,
} from "./lease-liability-support.ts";

beforeEach(() => at("?sample=FA-14"));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

const rightOfUse = () =>
  document.querySelector(".lease-liability-total dd")?.textContent ?? undefined;

describe("lease liability by keyboard (FAMA-32)", () => {
  it("fills all five inputs from blank by keyboard, chooses the timing with Space, and opens ✦ with Enter", async () => {
    at("");
    const fetcher = serve();
    prefer("zh", false, "red");
    render(<App />);
    await screen.findByLabelText(zh["leaseLiability.field.payment"]);
    for (const key of ["payment", "periods", "ratePercent", "initialDirectCosts"] as const)
      expect(field(zh, key).value).toBe("");
    expect(radio(zh, "end").checked || radio(zh, "start").checked).toBe(false);
    tabToField(zh, "payment");
    type(fa14.inputs.payment);
    tabToField(zh, "periods");
    type(fa14.inputs.periods);
    tabToField(zh, "ratePercent");
    type(fa14.inputs.ratePercent);
    chooseByKeyboard(zh, fa14.inputs.timing);
    tabToField(zh, "initialDirectCosts");
    type(fa14.inputs.initialDirectCosts);
    expect(rightOfUse()).toBe("442,947.67");
    tabToField(zh, "periods");
    type("1");
    expect(rightOfUse()).toBe("105,238.10");
    chooseByKeyboard(zh, "start");
    expect(radio(zh, "start").checked).toBe(true);
    expect(table(zh, "scheduleTable")).toBeNull();
    expect(rightOfUse()).toBe("110,000.00");
    tabToField(zh, "periods");
    type(fa14.inputs.periods);
    chooseByKeyboard(zh, "end");
    expect(rightOfUse()).toBe("442,947.67");
    tabTo(`✦ ${zh["leaseLiability.explain"]}`);
    press("Enter");
    expect(await screen.findByText(interpretLabels.zh.scopes.leaseLiability.summary)).toBeTruthy();
    await screen.findByRole("button", { name: `✦ ${interpretLabels.zh.demoSend}` });
    tabTo(`✦ ${interpretLabels.zh.demoSend}`);
    press("Enter");
    await vi.waitFor(() => expect(bodies(fetcher, "/api/v1/ai/interpret")).toHaveLength(1));
    const [sent] = bodies(fetcher, "/api/v1/ai/interpret") as [{ scope: unknown }];
    expect(sent.scope).toEqual({ kind: "leaseLiability", inputs: fa14.inputs });
    const panel = () => screen.queryByRole("complementary", { name: interpretLabels.zh.title });
    await vi.waitFor(() => expect(panel()).toBeTruthy());
    fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(explain(zh));
  });

  it("refills the sample from its button after a field is cleared", async () => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    tabToField(zh, "payment");
    type("");
    expect(table(zh, "journalTable")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.getElementById("lease-liability-blocked")?.textContent).toBe(
      `${zh["leaseLiability.incomplete"]} ${zh["leaseLiability.explainBlocked"]}`,
    );
    tabTo(zh["leaseLiability.sample"]);
    press("Enter");
    expect(await journalTable(zh)).toBeTruthy();
    expect(rightOfUse()).toBe("442,947.67");
  });
});

const tooLarge = "不能超过 999,999,999.99。";

/** [field, the bound N, N+1, the message N+1 gets]; every typed field, both ends where useful. */
const bounds = [
  ["payment", "999999999.99", "1000000000.00", tooLarge],
  ["payment", "0.01", "0.00", "不能小于 0.01。"],
  ["payment", "1.23", "1.234", zh["leaseLiability.issue.invalid_decimal"]],
  ["periods", "1", "0", "不能小于 1。"],
  ["periods", "60", "61", "不能超过 60。"],
  ["periods", "12", "1.5", zh["leaseLiability.issue.invalid_integer"]],
  ["ratePercent", "0", "-0.01", "不能小于 0.00。"],
  ["ratePercent", "20.00", "20.01", "不能超过 20.00。"],
  ["initialDirectCosts", "0", "-0.01", "不能小于 0.00。"],
  ["initialDirectCosts", "999999999.99", "1000000000.00", tooLarge],
] as const;

describe("lease liability field bounds (FAMA-32)", () => {
  it.each(bounds)("%s takes %s and refuses %s", async (key, n, over, message) => {
    serve();
    prefer("zh", false, "red");
    render(<App />);
    await journalTable(zh);
    const input = field(zh, key);
    input.focus();
    type(n);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await journalTable(zh)).toBeTruthy();
    type(over);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toBe(message);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe(alert.id);
    expect(table(zh, "journalTable")).toBeNull();
    expect(explain(zh).getAttribute("aria-disabled")).toBe("true");
  });
});

const blockedExplain = (language: Language, t: Text): BlockedExplain => ({
  language,
  label: t["leaseLiability.explain"],
  reasonId: "lease-liability-blocked",
  reason: `${t["leaseLiability.incomplete"]} ${t["leaseLiability.explainBlocked"]}`,
});

describe.each([
  ["zh", zh],
  ["en", en],
] as const)("lease liability's blocked ✦ in %s (UI-18)", (language, t) => {
  it("is reached by Tab, described by its reason, and ignores Enter and click", async () => {
    at("");
    serve();
    prefer(language, false, "red");
    render(<App />);
    await screen.findByLabelText(t["leaseLiability.field.payment"]);
    const page = blockedExplain(language, t);
    expectActivationIgnored(page, expectBlockedAndDescribed(page));
  });

  it("closes the open panel when an input is cleared", async () => {
    serve();
    prefer(language, false, "red");
    render(<App />);
    await journalTable(t);
    await expectPanelClosesWhenBlocked(blockedExplain(language, t), () =>
      fireEvent.change(field(t, "payment"), { target: { value: "" } }),
    );
  });
});
