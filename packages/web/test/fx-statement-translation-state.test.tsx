// FAMA-63 (D1251): the ✦ state table (FAMA-43's "入口与提示的状态转换"): what blocks ✦, what is
// sent, and every entry the task lists that makes an answer stale — each of the nine fields,
// loading FA-32 — while nothing else does (the business key: the company and each field's
// validity and normalised value). Also a′'s two cases and async row i: closing an open panel after
// A is cleared (`required`), once by click and once by Esc. Switching company is in -races (row
// g) and -loading; the other async events are there too.
import type { FxStatementTranslationField } from "@erp/core/contracts/fx-statement-translation";
import { fa32Contrasts, fa32Inputs } from "@erp/core/textbook";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fxStatementTranslationZh as zh } from "../src/fx-statement-translation/fx-statement-translation-labels.ts";
import {
  clearAssets,
  collapse,
  expectReblocked,
  explain,
  fill,
  fivePlaceRate,
  input,
  issueOf,
  mendAssets,
  open,
  openAndSend,
  panel,
  sentBodies,
  stale,
  statement,
  type,
  usable,
} from "./fx-statement-translation-support.tsx";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** FA-32 (or the page after `setUp`) answered once by the default demo answer. */
async function answered(setUp: () => void = () => {}) {
  const fetcher = await open("?sample=FA-32");
  setUp();
  await openAndSend(fetcher);
  await screen.findByText("演示解读");
  expect(stale()).toBe("");
  return fetcher;
}

/** Each field with another valid value: the answer becomes stale. */
const changes: [FxStatementTranslationField, string][] = [
  ["totalAssets", "2000000.01"],
  ["totalLiabilities", "800000.01"],
  ["paidInCapital", "1000000.01"],
  ["netProfit", "150000.01"],
  ["openingRetainedEarnings", "345000.01"],
  ["openingTranslationDifference", "152500.01"],
  ["closingRate", "7.1001"],
  ["capitalRate", "6.8001"],
  ["averageRate", "7.0501"],
];

describe("FAMA-63 ✦ state table", () => {
  it("✦ sits beside the results heading with its own accessible name", async () => {
    await open("?sample=FA-32");
    const head = screen.getByRole("heading", { name: zh["fst.title"], level: 3 }).parentElement;
    expect(head?.contains(explain())).toBe(true);
    expect(explain().textContent).toContain("✦");
    expect(explain().getAttribute("aria-label")).toBe("解读外币报表折算");
    expect(usable()).toBe(true);
  });

  it("an empty form blocks a closed ✦ with the reason; clicks open nothing", async () => {
    const fetcher = await open();
    expectReblocked(zh["fst.incomplete"]);
    expect(sentBodies(fetcher)).toHaveLength(0);
  });

  it("sends exactly the nine inputs: no sample, result, claims or company name", async () => {
    const fetcher = await answered();
    const [body] = sentBodies(fetcher);
    expect(body?.scope).toEqual({ kind: "fxStatementTranslation", input: fa32Inputs });
    const sent = JSON.stringify(body);
    for (const text of ["FA-32", '"status"', '"claims"', '"result"', '"equity"', "甲公司"])
      expect(sent).not.toContain(text);
  });

  it.each(changes)("%s → %s marks the answer stale", async (name, value) => {
    await answered();
    type(input(name), value);
    expect(stale()).toBe(zh["fst.stale"]);
    type(input(name), fa32Inputs[name]);
    expect(stale()).toBe("");
  });

  it("loading FA-32 after case a's answer marks it stale; collapsing drops the notice", async () => {
    await answered(() => fill(fa32Contrasts.lowerClosingRate.inputs));
    fireEvent.click(screen.getByRole("button", { name: zh["fst.sample"] }));
    expect(stale()).toBe(zh["fst.stale"]);
    collapse();
    expect(stale()).toBe("");
  });

  it("a′: rC 7.1 → 7.1000 and 07.1 are the same valid value: not stale", async () => {
    await answered(() => type(input("closingRate"), "7.1"));
    type(input("closingRate"), "7.1000");
    expect(stale()).toBe("");
    type(input("closingRate"), "07.1");
    expect(stale()).toBe("");
    expect(statement()).toHaveLength(7);
  });

  it("a′: rC 7.1 → 7.10000 is the same number but invalid: stale, result hidden", async () => {
    await answered(() => type(input("closingRate"), "7.1"));
    fivePlaceRate();
    expect(stale()).toBe(zh["fst.stale"]);
    expect(issueOf("closingRate")).toBe(zh["fst.issue.invalidRate"]);
    expect(statement()).toEqual([]);
    collapse();
    expect(explain().title).toBe(zh["fst.fixFields"]);
  });

  it.each([
    ["Esc", () => fireEvent.keyDown(panel() as HTMLElement, { key: "Escape" })],
    // A real click focuses the button first; jsdom's click does not.
    [
      "✦",
      () => {
        explain().focus();
        fireEvent.click(explain());
      },
    ],
  ])(
    "i: closing the panel with %s after A is cleared blocks ✦ again until it is mended",
    async (_how, close) => {
      await answered();
      clearAssets();
      expect(statement()).toEqual([]);
      expect(usable()).toBe(true);
      close();
      expect(panel()).toBeNull();
      expect(document.activeElement).toBe(explain());
      expectReblocked(zh["fst.incomplete"]);
      mendAssets();
      expect(usable()).toBe(true);
      fireEvent.click(explain());
      expect(panel()).toBeTruthy();
    },
  );
});
