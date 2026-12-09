// GL-COST-04 (D1078) AC6: the general ledger check under a process or activity costing preview —
// "Dr / Cr" text, the reason sentences, "Agrees" / "Nets to zero", the teaching sentence, every row
// of the §4 state table, [Post] unaffected, keyboard reachable, both languages and both themes.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "../src/App.tsx";
import { costingEn } from "../src/costing-posting/costing-labels-en.ts";
import { costingText, costingZh } from "../src/costing-posting/costing-labels.ts";
import { type Language, preferenceStorageKey } from "../src/ui/index.ts";
import { companiesOf, json, stubFetch } from "./support/ai-origin.ts";
import {
  activityCheck,
  activityPreview,
  invalidPreview,
  processAgrees,
  processDiffers,
  processPreview,
} from "./support/costing-gl-check-previews.ts";
import { company } from "./trade-orders-fixtures.ts";

const base = `/api/v1/companies/${company.code}/costing-postings`;
const runId = "441b8535-bc92-4c66-b767-b1653d5054c9";
type Source = "processCosting" | "activityCosting";
type Options = { language?: Language; teaching?: boolean; theme?: "red" | "green" };

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  window.localStorage.clear();
});

/** Opens a new posting; `previews` answer the preview calls in turn, the confirm returns `runId`. */
async function openForm(source: Source, previews: unknown[], options: Options = {}) {
  const { language = "zh", teaching = false, theme = "red" } = options;
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", "/#/costing-postings/new");
  const replies = [...previews];
  stubFetch((url) => {
    const path = url.split("?")[0];
    if (path === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
    if (path === `${base}/preview`) return json(replies.shift());
    if (path === base) return json({ runId, journalId: "J-1" });
    if (path === `${base}/${runId}`) return new Promise<Response>(() => {});
    if (path?.endsWith("/accounts")) return json({ items: [], nextCursor: null });
    return undefined;
  }, companiesOf(company));
  render(<App />);
  const t = costingText(language);
  fireEvent.click(await screen.findByRole("radio", { name: t(`costing.sourceType.${source}`) }));
  if (source === "processCosting")
    fireEvent.click(screen.getByRole("radio", { name: t("costing.method.fifo") }));
  const ask = async () => {
    fireEvent.click(screen.getByRole("button", { name: t("costing.preview") }));
    await screen.findByRole("heading", { name: t("costing.block.preview") });
  };
  return { t, ask, post: () => screen.getByRole("button", { name: t("costing.post") }) };
}
const captionOf = (source: Source, t: ReturnType<typeof costingText>) =>
  source === "processCosting"
    ? t("costing.glCheck.process", { account: "1410" })
    : t("costing.glCheck.activity");
const table = (name: string) => screen.queryByRole("table", { name });

describe("process costing check (§3)", () => {
  it("shows Dr / Cr text, both reasons and Agrees only on the zero row, in Chinese", async () => {
    const { t, ask, post } = await openForm("processCosting", [
      processPreview({ glCheck: processDiffers }),
    ]);
    await ask();
    const shown = await screen.findByRole("table", { name: captionOf("processCosting", t) });
    const rows = within(shown)
      .getAllByRole("row")
      .map((row) => row.textContent);
    expect(rows[1]).toBe("期初在产品借 5,180.00借 5,480.00贷 300.00");
    expect(rows[2]).toBe("过账后在产品借 10,800.00借 10,800.000.00 · 一致");
    const block = shown.closest(".costing-gl-check");
    expect(block?.textContent).toContain(costingZh["costing.glCheck.openingReason"]);
    expect(block?.textContent).toContain(costingZh["costing.glCheck.otherEntries"]);
    expect(block?.textContent).not.toContain(costingZh["costing.glCheck.teaching"]);
    expect((post() as HTMLButtonElement).disabled).toBe(false);
  });

  it("gives no reason when both rows agree, and the teaching sentence in English", async () => {
    const { t, ask, post } = await openForm(
      "processCosting",
      [processPreview({ glCheck: processAgrees })],
      { language: "en", teaching: true, theme: "green" },
    );
    await ask();
    const shown = await screen.findByRole("table", { name: captionOf("processCosting", t) });
    const block = shown.closest(".costing-gl-check");
    expect(block?.querySelectorAll("p")).toHaveLength(1);
    expect(block?.textContent).toContain(costingEn["costing.glCheck.teaching"]);
    expect(within(shown).getAllByText(/0\.00 · Agrees/u)).toHaveLength(2);
    expect(shown.textContent).toContain("Dr 5,480.00");
    expect(document.querySelector(".workspace")?.getAttribute("data-theme")).toBe("green");
    expect((post() as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("activity costing check (§3)", () => {
  it("shows Cr for the allocation, Nets to zero, and the pool reason", async () => {
    const { t, ask, post } = await openForm(
      "activityCosting",
      [activityPreview({ glCheck: activityCheck })],
      { language: "en" },
    );
    await ask();
    const shown = await screen.findByRole("table", { name: captionOf("activityCosting", t) });
    const rows = within(shown)
      .getAllByRole("row")
      .map((row) => row.textContent);
    expect(rows[1]).toBe("5101Dr 80,000.00Cr 80,000.000.00 · Nets to zero after posting");
    expect(rows[2]).toBe("5401Dr 20,200.00Cr 20,000.00Dr 200.00");
    expect(shown.textContent).not.toContain(costingEn["costing.glCheck.agrees"]);
    const block = shown.closest(".costing-gl-check");
    expect(block?.textContent).toContain(costingEn["costing.glCheck.poolReason"]);
    expect((post() as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("the §4 state table", () => {
  const checked = {
    processCosting: processPreview({ glCheck: processAgrees }),
    activityCosting: activityPreview({ glCheck: activityCheck }),
  };
  describe.each(["processCosting", "activityCosting"] as const)("%s", (source) => {
    it("no preview → preview: shows the check, its scroll region a Tab stop", async () => {
      const { t, ask } = await openForm(source, [checked[source]]);
      expect(table(captionOf(source, t))).toBeNull();
      await ask();
      const region = screen.getByRole("region", { name: captionOf(source, t) });
      expect(region.tabIndex).toBe(0);
      region.focus();
      expect(document.activeElement).toBe(region);
    });

    it("preview → any input changed: hidden with the journal lines", async () => {
      const { t, ask } = await openForm(source, [checked[source]]);
      await ask();
      fireEvent.change(screen.getByLabelText(t("costing.column.sourceRef")), {
        target: { value: "B2" },
      });
      expect(table(captionOf(source, t))).toBeNull();
      expect(table(t("costing.lines"))).toBeNull();
    });

    it("preview → invalid preview: hidden", async () => {
      const { t, ask, post } = await openForm(source, [checked[source], invalidPreview]);
      await ask();
      fireEvent.click(screen.getByRole("button", { name: t("costing.preview") }));
      await vi.waitFor(() => expect(table(captionOf(source, t))).toBeNull());
      expect((post() as HTMLButtonElement).disabled).toBe(true);
    });

    it("preview → posted: hidden on the run's detail", async () => {
      const { t, ask, post } = await openForm(source, [checked[source]]);
      await ask();
      fireEvent.click(post());
      await vi.waitFor(() => expect(window.location.hash).toContain(`#/costing-postings/${runId}`));
      await vi.waitFor(() => expect(table(captionOf(source, t))).toBeNull());
    });

    it.each([true, false])("preview with existing (sameCommand %s): never shown", async (same) => {
      const extra = { existing: { runId, sameCommand: same } };
      const reply = { ...checked[source], ...extra };
      const { t, ask } = await openForm(source, [reply]);
      await ask();
      expect(table(captionOf(source, t))).toBeNull();
      expect(screen.queryByText(/一致|过账后余额为 0/u)).toBeNull();
    });
  });
});

it("has every check text in both languages (missing-key test)", () => {
  const keys = Object.keys(costingEn).filter((key) => key.startsWith("costing.glCheck."));
  expect(keys).toHaveLength(20);
  for (const key of keys) {
    expect(costingZh[key as keyof typeof costingZh].trim()).not.toBe("");
    expect(costingEn[key as keyof typeof costingEn].trim()).not.toBe("");
  }
});

// D1083: real Chrome checks whole words at 390 px (infra costing-posting-*-gui.slow tests).
it("at 390 px wraps the check only between words (costing-posting.css)", async () => {
  const css = readFileSync(
    resolve(import.meta.dirname, "../src/costing-posting/costing-posting.css"),
    "utf8",
  );
  expect(css).toMatch(
    /\.costing-gl-check \.grid :is\(th, td\) \{\s*padding-inline: var\(--space-2\);\s*white-space: normal;\s*overflow-wrap: normal;/u,
  );
  const { t, ask } = await openForm("processCosting", [
    processPreview({ glCheck: processDiffers }),
  ]);
  await ask();
  const shown = await screen.findByRole("table", { name: captionOf("processCosting", t) });
  expect(shown.matches(".costing-gl-check .grid")).toBe(true);
});
