import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { cancelFingerprint, fingerprint, run, world } from "./fx-revaluations-fixtures.ts";
import {
  address,
  change,
  click,
  field,
  preparePage,
  rowsOf,
  runPreview,
  section,
  start,
  t,
  writes,
} from "./fx-revaluations-steps.tsx";

preparePage();

const previewRows = () => rowsOf(t("fx.preview"));
const historyRows = () => rowsOf(t("fx.history"));
const confirmButton = () =>
  screen.queryByRole("button", { name: t("fx.confirm") }) as HTMLButtonElement | null;
const cancelDialog = async () => within(await screen.findByRole("dialog"));

/**
 * FLAKE-17 (D970): leaves the current entry one before the end, as an earlier file's Back can
 * with isolate: false. A push then drops the forward entry, so `history.length` stays the same;
 * c6 counts the push itself instead.
 */
async function stopBeforeTheEnd() {
  window.history.pushState(null, "", window.location.href);
  window.history.pushState(null, "", window.location.href);
  const landed = new Promise((resolve) => {
    window.addEventListener("popstate", resolve, { once: true });
  });
  window.history.back();
  await landed;
}

describe("FX-08c preview and confirm", () => {
  it("c4: items shows ≤ 100 objects, the count and both totals in words; confirm sends the fingerprint", async () => {
    const requests = start("?company=DEFAULT&scope=items&date=2026-06-30", () => {
      world.objectCount = 150;
    });
    await runPreview();
    await waitFor(async () => expect(await previewRows()).toHaveLength(100));
    expect(screen.getByText(t("fx.preview.count", { objectCount: 150 }))).toBeTruthy();
    expect(screen.getByText(/未实现收益 123\.45 · 未实现损失 20\.00/u)).toBeTruthy();
    expect((await previewRows())[0]?.textContent).toContain("100.00 USD");
    fireEvent.click(confirmButton() as HTMLButtonElement);
    const outcome = await screen.findByText(t("fx.confirmed", { runId: "R-1" }));
    await waitFor(() => expect(document.activeElement).toBe(outcome));
    expect(writes(requests, /\/fx-revaluations$/u)[0]?.body).toEqual({
      scope: "items",
      revaluationDate: "2026-06-30",
      fingerprint,
    });
    await waitFor(async () => expect((await historyRows())[0]?.textContent).toContain("J-1"));
    expect((await historyRows())[0]?.textContent).toContain(t("fx.status.active"));
    expect(screen.queryByRole("table", { name: t("fx.preview") })).toBeNull();
  });

  it("c4: gl previews empty, says so, and cannot be confirmed", async () => {
    start("?company=DEFAULT&scope=gl&date=2026-06-30");
    await runPreview();
    const none = t("fx.preview.none", { scope: t("fx.scope.gl") });
    expect(await screen.findByText(none)).toBeTruthy();
    expect(confirmButton()?.disabled).toBe(true);
  });
});

describe("FX-08c history and cancel", () => {
  it("c5: [Lines] pages the run's lines; cancel previews, confirms and adds the cancel run", async () => {
    const requests = start("", () => {
      world.runs = [run(1, { accountingDate: "2026-07-01" })];
      world.objectCount = 150;
    });
    fireEvent.click(
      await (await section(t("fx.history"))).findByRole("button", { name: t("fx.lines") }),
    );
    const lines = t("fx.lines.title", { runId: "R-1" });
    await waitFor(async () => expect(await rowsOf(lines)).toHaveLength(100));
    click(await section(lines), t("fx.loadMore"));
    await waitFor(async () => expect(await rowsOf(lines)).toHaveLength(150));
    const ids = (await rowsOf(lines)).map((row) => row.querySelector("td")?.textContent);
    expect(new Set(ids).size).toBe(150);

    fireEvent.click(field<HTMLButtonElement>("fxr-cancel-R-1"));
    const dialog = await cancelDialog();
    expect(field("fxr-cancel-accountingDate").value).toBe("2026-07-01");
    click(dialog, t("fx.preview"));
    expect(await dialog.findByText(t("fx.cancel.summary", { objects: 3, lines: 4 }))).toBeTruthy();
    click(dialog, t("fx.cancel.confirm"));
    const done = await screen.findByText(t("fx.cancel.done", { runId: "R-1" }));
    await waitFor(() => expect(document.activeElement).toBe(done));
    expect(writes(requests, /\/R-1\/cancel$/u)[0]?.body).toEqual({
      accountingDate: "2026-07-01",
      fingerprint: cancelFingerprint,
    });
    await waitFor(async () => expect(await historyRows()).toHaveLength(2));
    const [cancelRun, original] = await historyRows();
    expect(cancelRun?.textContent).toContain(t("fx.status.cancelRun", { runId: "R-1" }));
    expect(original?.textContent).toContain(t("fx.status.cancelled"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.querySelector("#fxr-cancel-R-1")).toBeNull();
  });

  it("c5: a late cancel preview for an edited accounting date never enables [Confirm cancel]", async () => {
    let answer = () => {};
    const requests = start("", () => {
      world.runs = [run(1, { accountingDate: "2026-07-01" })];
      world.cancelPreviewHeld = new Promise((resolve) => {
        answer = resolve;
      });
    });
    fireEvent.click(await screen.findByRole("button", { name: t("fx.cancel") }));
    const dialog = await cancelDialog();
    click(dialog, t("fx.preview"));
    await waitFor(() => expect(writes(requests, /\/cancel\/preview$/u)).toHaveLength(1));
    change("fxr-cancel-accountingDate", "2026-07-15");
    answer();
    await waitFor(() =>
      expect(dialog.getByRole("button", { name: t("fx.preview") })).toHaveProperty(
        "disabled",
        false,
      ),
    );
    const confirmCancel = dialog.getByRole("button", { name: t("fx.cancel.confirm") });
    expect(confirmCancel).toHaveProperty("disabled", true);
    expect(dialog.queryByText(t("fx.cancel.summary", { objects: 3, lines: 4 }))).toBeNull();
    click(dialog, t("fx.preview"));
    await waitFor(() => expect(confirmCancel).toHaveProperty("disabled", false));
    click(dialog, t("fx.cancel.confirm"));
    await screen.findByText(t("fx.cancel.done", { runId: "R-1" }));
    expect(writes(requests, /\/R-1\/cancel$/u)[0]?.body).toEqual({
      accountingDate: "2026-07-15",
      fingerprint: cancelFingerprint,
    });
  });

  it("c5: a refusal keeps the dialog open; Esc gives the focus back to the row's [Cancel]", async () => {
    start("", () => {
      world.runs = [run(1)];
      world.cancelRefusal = "FX_REVALUATION_NOT_LATEST";
    });
    fireEvent.click(await screen.findByRole("button", { name: t("fx.cancel") }));
    const dialog = await cancelDialog();
    click(dialog, t("fx.preview"));
    expect(await dialog.findByText(t("fx.error.notLatest"))).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(document.activeElement?.id).toBe("fxr-cancel-R-1"));
  });
});

describe("FX-08c address", () => {
  it("c6: the address restores scope and day without previewing; scope pushes; a company switch clears", async () => {
    await stopBeforeTheEnd();
    const requests = start("?company=DEFAULT&scope=cash&date=2026-07-31");
    await waitFor(() => expect(field<HTMLSelectElement>("fxr-run-scope").value).toBe("cash"));
    expect(field("fxr-run-revaluationDate").value).toBe("2026-07-31");
    await section(t("fx.history"));
    expect(writes(requests, /\/preview$/u)).toHaveLength(0);

    const push = vi.spyOn(window.history, "pushState");
    const replace = vi.spyOn(window.history, "replaceState");
    change("fxr-run-scope", "items");
    await waitFor(() => expect(address().get("scope")).toBe("items"));
    expect(push).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
    const pushed = new URLSearchParams(String(push.mock.calls[0]?.[2]).split("?")[1]);
    expect(pushed.get("scope")).toBe("items");
    expect(pushed.get("date")).toBe("2026-07-31");
    expect(address().get("date")).toBe("2026-07-31");
    await runPreview();
    await waitFor(async () => expect(await previewRows()).toHaveLength(3));
    change("fxr-company", "SECOND");
    await waitFor(() => expect(address().get("company")).toBe("SECOND"));
    expect(screen.queryByRole("table", { name: t("fx.preview") })).toBeNull();
    expect(address().has("scope")).toBe(false);
  });
});
