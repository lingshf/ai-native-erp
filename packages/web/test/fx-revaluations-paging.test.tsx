// FX-13b (D828) b5, x1, x3: the run history's object count and total change (gain less loss, a
// cancel run's negated), and the preview's pages of 100 objects with [Next page].
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { fxRevaluationEn, fxRevaluationZh } from "../src/ui/fx-revaluation-labels.ts";
import { fingerprint, run, world } from "./fx-revaluations-fixtures.ts";
import { preparePage, rowsOf, runPreview, start, t, writes } from "./fx-revaluations-steps.tsx";

preparePage();

const previewRows = () => rowsOf(t("fx.preview"));
const nextButton = () => screen.findByRole("button", { name: t("fx.preview.next") });
const pageTitle = (first: number, last: number, objectCount: number) =>
  screen.findByRole("heading", { name: t("fx.preview.range", { first, last, objectCount }) });
const page = "?company=DEFAULT&scope=items&date=2026-06-30";

describe("FX-13b run history totals", () => {
  it("b5: shows each run's objects and gain less loss, right-aligned, with both parts", async () => {
    start("", () => {
      world.runs = [
        run(3, { cancels: "R-2", objectCount: 2, gainMinor: 0, lossMinor: -100 }),
        run(2, { cancelledBy: "R-3", objectCount: 2, gainMinor: 0, lossMinor: 100 }),
        run(1, { objectCount: 0, gainMinor: 0, lossMinor: 0 }),
      ];
    });
    await waitFor(async () => expect(await rowsOf(t("fx.history"))).toHaveLength(3));
    const table = within(screen.getByRole("table", { name: t("fx.history") }));
    expect(table.getByRole("columnheader", { name: t("fx.objectCount") })).toBeTruthy();
    expect(table.getByRole("columnheader", { name: t("fx.deltaTotal") })).toBeTruthy();
    const cells = (await rowsOf(t("fx.history"))).map((row) => {
      const [count, total] = [...row.querySelectorAll("td")].slice(4, 6) as HTMLElement[];
      return [
        count?.className,
        count?.textContent,
        total?.className,
        total?.textContent,
        total?.title,
      ];
    });
    const detail = (gain: string, loss: string) => t("fx.deltaTotal.detail", { gain, loss });
    expect(cells).toEqual([
      ["num", "2", "num", "1.00", detail("0.00", "-1.00")],
      ["num", "2", "num", "-1.00", detail("0.00", "1.00")],
      ["num", "0", "num", "0.00", detail("0.00", "0.00")],
    ]);
  });

  it("x1: every new key reads in both languages", () => {
    const keys = [
      "fx.objectCount",
      "fx.deltaTotal",
      "fx.deltaTotal.detail",
      "fx.preview.range",
      "fx.preview.next",
    ] as const;
    for (const key of keys) {
      expect(fxRevaluationEn[key], key).toBeTruthy();
      expect(fxRevaluationZh[key], key).toBeTruthy();
      expect(fxRevaluationZh[key], key).not.toBe(fxRevaluationEn[key]);
    }
  });
});

describe("FX-13b preview pages", () => {
  it("b5, x3: [Next page] sends the cursor and fingerprint, shows 101–200 and moves the focus", async () => {
    const requests = start(page, () => {
      world.objectCount = 250;
    });
    await runPreview();
    expect(await pageTitle(1, 100, 250)).toBeTruthy();
    const next = await nextButton();
    next.focus();
    expect(document.activeElement).toBe(next);
    fireEvent.click(next);
    const title = await pageTitle(101, 200, 250);
    await waitFor(() => expect(document.activeElement).toBe(title));
    expect((await previewRows())[0]?.textContent).toContain("IT-101");
    expect(writes(requests, /\/preview$/u).at(-1)?.body).toEqual({
      scope: "items",
      revaluationDate: "2026-06-30",
      cursor: "IT-100",
      fingerprint,
    });
    fireEvent.click(await nextButton());
    await pageTitle(201, 250, 250);
    await waitFor(async () => expect(await previewRows()).toHaveLength(50));
    expect(screen.queryByRole("button", { name: t("fx.preview.next") })).toBeNull();
  });

  it("b5: a changed plan between pages says so and drops the pages; [Preview] starts at 1", async () => {
    start(page, () => {
      world.objectCount = 250;
    });
    await runPreview();
    const next = await nextButton();
    world.previewStale = true;
    fireEvent.click(next);
    expect(await screen.findByText(t("fx.error.stale"))).toBeTruthy();
    expect(screen.queryByRole("table", { name: t("fx.preview") })).toBeNull();
    world.previewStale = false;
    await runPreview();
    expect(await pageTitle(1, 100, 250)).toBeTruthy();
  });
});
