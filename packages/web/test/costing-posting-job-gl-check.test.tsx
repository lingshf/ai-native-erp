// GL-COST-05 (D1087) AC6: the general ledger check under a job costing preview — the work in
// process table with job costing's notes, exactly three transfer rows, each note once and only when
// its difference is not 0, every row of the §4 state table, keyboard reachable, both languages and
// both themes, and every new key in both languages.
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { costingEn } from "../src/costing-posting/costing-labels-en.ts";
import { type CostingText, costingZh } from "../src/costing-posting/costing-labels.ts";
import {
  invalidPreview,
  jobAgrees,
  jobDiffers,
  jobOtherEntries,
  jobPreview,
} from "./support/costing-gl-check-previews.ts";
import { openForm, runId, table } from "./support/costing-posting-form.tsx";

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

const wipCaption = (t: CostingText) => t("costing.glCheck.process", { account: "1410" });
const transferCaption = (t: CostingText) => t("costing.glCheck.transfers");
const rowsOf = (caption: string) =>
  within(screen.getByRole("table", { name: caption }))
    .getAllByRole("row")
    .map((row) => row.textContent);
const notes = [
  "costing.glCheck.jobOpeningReason",
  "costing.glCheck.jobOtherEntries",
  "costing.glCheck.overheadReason",
  "costing.glCheck.overdrawn",
] as const;
/** How many times each §2 note appears on the page, in `notes` order. */
const noteCounts = (text: Record<(typeof notes)[number], string>) =>
  notes.map((key) => screen.queryAllByText(text[key]).length);

describe("job costing check (§2, §3)", () => {
  it("case 1: Agrees, three transfer rows, no notes, between the result and the lines", async () => {
    const { t, ask, post } = await openForm("jobCosting", [jobPreview({ glCheck: jobAgrees })]);
    await ask();
    await screen.findByRole("table", { name: wipCaption(t) });
    expect(rowsOf(wipCaption(t)).slice(1)).toEqual([
      "期初在产品0.000.000.00 · 一致",
      "过账后在产品借 1,100.00借 1,100.000.00 · 一致",
    ]);
    expect(rowsOf(transferCaption(t))).toEqual([
      "科目过账前余额本次转出过账后余额",
      "1403借 5,000.00贷 4,100.00借 900.00",
      "2211借 2,100.00贷 2,100.000.00 · 过账后余额为 0",
      "5101借 1,150.00贷 1,150.000.00 · 过账后余额为 0",
    ]);
    expect(noteCounts(costingZh)).toEqual([0, 0, 0, 0]);
    const lines = screen.getByRole("table", { name: t("costing.lines") });
    const transfers = screen.getByRole("table", { name: transferCaption(t) });
    expect(transfers.compareDocumentPosition(lines)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect((post() as HTMLButtonElement).disabled).toBe(false);
  });

  it("cases 2–4: the opening, overdrawn and overhead notes once each, in English", async () => {
    const options = { language: "en", teaching: true, theme: "green" } as const;
    const { t, ask, post } = await openForm(
      "jobCosting",
      [jobPreview({ glCheck: jobDiffers })],
      options,
    );
    await ask();
    await screen.findByRole("table", { name: wipCaption(t) });
    expect(rowsOf(wipCaption(t))[1]).toBe("Opening work in processDr 400.000.00Dr 400.00");
    expect(rowsOf(transferCaption(t)).slice(1)).toEqual([
      "1403Dr 4,000.00Cr 4,100.00Cr 100.00",
      "2211Dr 2,100.00Cr 2,100.000.00 · Nets to zero after posting",
      "5101Dr 1,200.00Cr 1,150.00Dr 50.00",
    ]);
    expect(noteCounts(costingEn)).toEqual([1, 0, 1, 1]);
    expect(screen.getAllByText(costingEn["costing.glCheck.teaching"])).toHaveLength(1);
    expect(document.querySelector(".workspace")?.getAttribute("data-theme")).toBe("green");
    expect((post() as HTMLButtonElement).disabled).toBe(false);
  });

  it("case 5 and the overhead variant: other entries and overhead notes once each", async () => {
    const { t, ask } = await openForm("jobCosting", [jobPreview({ glCheck: jobOtherEntries })]);
    await ask();
    await screen.findByRole("table", { name: wipCaption(t) });
    expect(rowsOf(wipCaption(t))[2]).toBe("过账后在产品借 800.00借 1,100.00贷 300.00");
    expect(rowsOf(transferCaption(t))[3]).toBe("5101借 1,100.00贷 1,150.00贷 50.00");
    expect(noteCounts(costingZh)).toEqual([0, 1, 1, 0]);
  });
});

describe("the §4 state table, job costing", () => {
  const checked = jobPreview({ glCheck: jobAgrees });
  const shownCheck = (t: CostingText) => [table(wipCaption(t)), table(transferCaption(t))];

  it("no preview → preview: shows both tables, each scroll region a Tab stop", async () => {
    const { t, ask } = await openForm("jobCosting", [checked]);
    expect(shownCheck(t)).toEqual([null, null]);
    await ask();
    for (const caption of [wipCaption(t), transferCaption(t)]) {
      const region = screen.getByRole("region", { name: caption });
      expect(region.tabIndex).toBe(0);
      region.focus();
      expect(document.activeElement).toBe(region);
    }
  });

  it("preview → input changed → preview again: hidden, then the new check", async () => {
    const { t, ask } = await openForm("jobCosting", [checked, jobPreview({ glCheck: jobDiffers })]);
    await ask();
    fireEvent.change(screen.getByLabelText(t("costing.column.sourceRef")), {
      target: { value: "B2" },
    });
    expect(shownCheck(t)).toEqual([null, null]);
    expect(table(t("costing.lines"))).toBeNull();
    await ask();
    await screen.findByRole("table", { name: wipCaption(t) });
    expect(rowsOf(transferCaption(t))[1]).toBe("1403借 4,000.00贷 4,100.00贷 100.00");
  });

  it.each([true, false])("no preview → existing (sameCommand %s): never shown", async (same) => {
    const reply = { ...checked, existing: { runId, sameCommand: same } };
    const { t, ask } = await openForm("jobCosting", [reply]);
    await ask();
    expect(shownCheck(t)).toEqual([null, null]);
    expect(screen.queryByText(/一致|过账后余额为 0/u)).toBeNull();
  });

  it("no preview → invalid: never shown", async () => {
    const { t, post } = await openForm("jobCosting", [invalidPreview]);
    fireEvent.click(screen.getByRole("button", { name: t("costing.preview") }));
    await vi.waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(shownCheck(t)).toEqual([null, null]);
    expect((post() as HTMLButtonElement).disabled).toBe(true);
  });

  it("preview → preview fails: hidden", async () => {
    const failed = new Response("{}", { status: 500 });
    const { t, ask } = await openForm("jobCosting", [checked, failed]);
    await ask();
    fireEvent.click(screen.getByRole("button", { name: t("costing.preview") }));
    await vi.waitFor(() => expect(shownCheck(t)).toEqual([null, null]));
  });

  it("preview → posted: hidden on the run's detail", async () => {
    const { t, ask, post } = await openForm("jobCosting", [checked]);
    await ask();
    fireEvent.click(post());
    await vi.waitFor(() => expect(window.location.hash).toContain(`#/costing-postings/${runId}`));
    await vi.waitFor(() => expect(shownCheck(t)).toEqual([null, null]));
  });
});

it("has every job costing check text in both languages (missing-key test)", () => {
  for (const key of [
    ...notes,
    "costing.glCheck.transfers",
    "costing.glCheck.transferred",
  ] as const) {
    expect(costingZh[key].trim()).not.toBe("");
    expect(costingEn[key].trim()).not.toBe("");
  }
});
