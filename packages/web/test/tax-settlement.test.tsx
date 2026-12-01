import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { previousMonth } from "../src/tax/tax-address.ts";
import { label } from "../src/ui/labels.ts";
import { taxText } from "../src/ui/tax-labels.ts";
import { event, world } from "./tax-settlement-fixtures.ts";
import {
  address,
  button,
  change,
  click,
  gate,
  input,
  posts,
  preparePage,
  ready,
  rowOf,
  start,
  t,
} from "./tax-settlement-steps.tsx";

preparePage();

const groups = () => screen.queryByRole("table", { name: t("tax.preview.groups") });

describe("TAX-04 explanations and next steps (AC 2)", () => {
  it("without settings shows only the settings section, and saving them opens the page", async () => {
    const requests = start("?period=2026-09", () => {
      world.settings = null;
    });
    expect(await screen.findByText(t("tax.settings.none"))).toBeTruthy();
    await screen.findByRole("option", { name: /^2170/u });
    expect(requests.some((request) => request.url.pathname.endsWith("/position"))).toBe(false);
    expect(screen.queryByRole("button", { name: t("tax.preview") })).toBeNull();
    change("tax-settlementAccount", "2170");
    change("tax-paymentAccount", "1002");
    click(t("tax.settings.save"));
    await ready();
    expect(posts(requests)[0]?.body).toEqual({
      company: "DEFAULT",
      settlementAccount: "2170",
      paymentAccount: "1002",
    });
  });

  it("an unchanged period says so, names the next step and offers no confirm", async () => {
    start("?period=2026-09", () => {
      world.previewStatus = "unchanged";
    });
    click((await ready()).textContent ?? "");
    expect(await screen.findByText(new RegExp(t("tax.preview.unchangedNext"), "u"))).toBeTruthy();
    expect(screen.getByText(new RegExp(t("tax.preview.unchanged", { period: "2026-09" }), "u")));
    expect(button(t("tax.confirm")).disabled).toBe(true);
  });

  it("a failed read or preview explains itself and [Retry] recovers", async () => {
    start("?period=2026-09", () => {
      world.failOnce.add("GET /api/v1/tax-settlements/settings");
      world.failOnce.add("POST /api/v1/tax-settlements/preview");
    });
    expect(await screen.findByText(t("master.error"))).toBeTruthy();
    click(t("master.retry"));
    click((await ready()).textContent ?? "");
    await screen.findByText(t("master.error"));
    click(t("master.retry"));
    await waitFor(() => expect(groups()).not.toBeNull());
    expect(button(t("tax.confirm")).disabled).toBe(false);
  });
});

describe("TAX-04 history (AC 2a)", () => {
  it("a zero settlement reads as such and has no journal link", async () => {
    start("?period=2026-09", () => {
      world.events = [
        event(2, { journalId: null, amountMinor: 0 }),
        event(1, { taxPeriod: "2026-08", accountingDate: "2026-08-31" }),
      ];
    });
    const zero = await rowOf(t("tax.kind.zero"));
    expect(within(zero).queryByRole("link")).toBeNull();
    const first = await rowOf("2026-08");
    const link = within(first).getByRole("link", { name: "TS-000001" });
    expect(link.getAttribute("href")).toBe(
      "#/journals?company=DEFAULT&id=00000000-0000-4000-8000-000000000001",
    );
  });

  it("events up to the settings boundary offer no cancel", async () => {
    start("?period=2026-09", () => {
      world.settings = {
        ...(world.settings as NonNullable<typeof world.settings>),
        boundarySequence: 2,
      };
      world.events = [event(2), event(1)];
    });
    await rowOf("TS-000002");
    expect(
      screen.queryByRole("button", { name: t("tax.cancel", { event: "TS-000002" }) }),
    ).toBeNull();
  });

  it("the boundary rejection is explained in the dialog; Esc returns focus to the trigger", async () => {
    start("?period=2026-09", () => {
      world.events = [event(1)];
      world.rejects.set("events/TS-000001/cancel/preview", "TAX_POSITION_SETTINGS_BOUNDARY");
    });
    const trigger = await screen.findByRole("button", {
      name: t("tax.cancel", { event: "TS-000001" }),
    });
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog");
    expect(document.activeElement).toBe(
      within(dialog).getByRole("button", { name: t("master.cancel") }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: t("tax.cancel.confirm") }));
    expect(await within(dialog).findByText(t("tax.cancel.settingsBoundary"))).toBeTruthy();
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(trigger);
  });
});

describe("TAX-04 preview and period (AC 4)", () => {
  it("changing the period voids the preview until it is previewed again", async () => {
    const requests = start();
    click((await ready()).textContent ?? "");
    await waitFor(() => expect(groups()).not.toBeNull());
    change("tax-period", "2026-08");
    expect(address().get("period")).toBe("2026-08");
    expect(groups()).toBeNull();
    expect(screen.getByText(t("tax.preview.stale"))).toBeTruthy();
    expect(button(t("tax.confirm")).disabled).toBe(true);
    expect(input("tax-date").value).toBe("2026-08-31");
    click(t("tax.preview"));
    await waitFor(() => expect(button(t("tax.confirm")).disabled).toBe(false));
    click(t("tax.confirm"));
    await screen.findByText(t("tax.recorded", { event: "TS-000001" }));
    const confirm = posts(requests).find((request) => request.url.pathname.endsWith("/confirm"));
    expect(confirm?.body).toMatchObject({ taxPeriod: "2026-08", accountingDate: "2026-08-31" });
  });

  it("a late preview for a period the user left is dropped, even after coming back (A→B→A)", async () => {
    const held = gate();
    start("?period=2026-09", () => {
      world.holds.set("preview", held.until);
    });
    click((await ready()).textContent ?? "");
    change("tax-period", "2026-08");
    change("tax-period", "2026-09");
    held.release();
    await waitFor(() => expect(button(t("tax.preview")).disabled).toBe(false));
    expect(groups()).toBeNull();
    expect(screen.queryByText(t("tax.preview.stale"))).toBeNull();
    expect(button(t("tax.confirm")).disabled).toBe(true);
  });

  it("restoring a changed date does not revive the preview", async () => {
    start();
    click((await ready()).textContent ?? "");
    await waitFor(() => expect(button(t("tax.confirm")).disabled).toBe(false));
    change("tax-date", "2026-09-29");
    change("tax-date", "2026-09-30");
    expect(groups()).toBeNull();
    expect(screen.getByText(t("tax.preview.stale"))).toBeTruthy();
    expect(button(t("tax.confirm")).disabled).toBe(true);
  });

  it("a partly typed month disables preview and confirm", async () => {
    start();
    click((await ready()).textContent ?? "");
    await waitFor(() => expect(button(t("tax.confirm")).disabled).toBe(false));
    change("tax-period", "2026-0");
    expect(button(t("tax.confirm")).disabled).toBe(true);
    expect(button(t("tax.preview")).disabled).toBe(true);
  });

  it("a malformed ?period falls back to last month and says so", async () => {
    start("?period=2026-13");
    const period = previousMonth(new Date());
    expect(await screen.findByText(t("tax.preview.address", { period }))).toBeTruthy();
    expect(input("tax-period").value).toBe(period);
  });

  it("language, theme and teaching keep the input and write nothing", async () => {
    const requests = start("?period=2026-09", () => {}, true);
    expect(await screen.findByText(t("tax.teaching"))).toBeTruthy();
    await ready();
    change("tax-period", "2026-0");
    change("tax-payment-amount", "12.5");
    fireEvent.change(screen.getByLabelText(label("zh", "shell.language")), {
      target: { value: "en" },
    });
    fireEvent.change(screen.getByLabelText(label("en", "shell.theme")), {
      target: { value: "green" },
    });
    fireEvent.click(document.querySelector("#workspace-teaching") as HTMLInputElement);
    await screen.findByRole("button", { name: taxText("en")("tax.preview") });
    expect(screen.queryByText(taxText("en")("tax.teaching"))).toBeNull();
    expect(input("tax-period").value).toBe("2026-0");
    expect(input("tax-payment-amount").value).toBe("12.5");
    expect(posts(requests)).toHaveLength(0);
  });
});

describe("TAX-06 settlement totals (AC 5)", () => {
  it("shows five totals in order, a zero offset too, and switches language without a request", async () => {
    const requests = start();
    click((await ready()).textContent ?? "");
    const amounts = { output: "20.00", input: "7.00", amount: "13.00", offset: "0.00" };
    const totals = { ...amounts, payable: "13.00" };
    const exact = { normalizer: (text: string) => text };
    expect(await screen.findByText(t("tax.preview.totals", totals), exact)).toBeTruthy();
    const before = requests.length;
    fireEvent.change(screen.getByLabelText(label("zh", "shell.language")), {
      target: { value: "en" },
    });
    expect(
      await screen.findByText(taxText("en")("tax.preview.totals", totals), exact),
    ).toBeTruthy();
    expect(requests).toHaveLength(before);
  });
});
