import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { event, world } from "./tax-settlement-fixtures.ts";
import {
  button,
  change,
  click,
  gate,
  posts,
  preparePage,
  ready,
  start,
  t,
} from "./tax-settlement-steps.tsx";

preparePage();

const to = (requests: ReturnType<typeof start>, path: string) =>
  posts(requests).filter((request) => request.url.pathname.endsWith(`/tax-settlements/${path}`));

describe("TAX-04 payment in one click (AC 4)", () => {
  it("changing the amount while the preview is in flight posts nothing for the old amount", async () => {
    const held = gate();
    const requests = start("?period=2026-09", () => {
      world.payableMinor = 5000;
      world.holds.set("payments/preview", held.until);
    });
    await ready();
    change("tax-payment-amount", "12");
    click(t("tax.pay"));
    change("tax-payment-amount", "13");
    held.release();
    click(t("tax.pay"));
    await screen.findByText(t("tax.recorded", { event: "TP-000001" }));
    const confirms = to(requests, "payments/confirm");
    expect(confirms.map((request) => request.body?.amountMinor)).toEqual([1300]);
  });

  it("[Retry] after a lost answer resends the same confirm and records one payment", async () => {
    const requests = start("?period=2026-09", () => {
      world.payableMinor = 5000;
      world.loseOnce.add("payments/confirm");
    });
    await ready();
    change("tax-payment-amount", "12");
    click(t("tax.pay"));
    const retry = await screen.findByRole("button", { name: t("master.retry") });
    // The same amount typed differently must not turn the retry into a new payment.
    change("tax-payment-amount", "12.00");
    fireEvent.click(retry);
    await screen.findByText(t("tax.recorded", { event: "TP-000001" }));
    const [first, again] = to(requests, "payments/confirm");
    expect(again?.body).toEqual(first?.body);
    expect(to(requests, "payments/preview")).toHaveLength(1);
    expect(world.events.filter((row) => row.kind === "payment")).toHaveLength(1);
  });
});

describe("TAX-04 cancel in one click (AC 2a)", () => {
  it("closing the dialog while its preview is in flight posts no cancel for that click", async () => {
    const held = gate();
    const requests = start("?period=2026-09", () => {
      world.events = [event(1)];
      world.holds.set("events/TS-000001/cancel/preview", held.until);
    });
    await ready();
    fireEvent.click(
      await screen.findByRole("button", { name: t("tax.cancel", { event: "TS-000001" }) }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: t("tax.cancel.confirm") }));
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    held.release();
    fireEvent.click(button(t("tax.cancel", { event: "TS-000001" })));
    const again = await screen.findByRole("dialog");
    fireEvent.click(within(again).getByRole("button", { name: t("tax.cancel.confirm") }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(to(requests, "events/TS-000001/cancel/preview")).toHaveLength(2);
    expect(to(requests, "events/TS-000001/cancel/confirm")).toHaveLength(1);
  });
});
