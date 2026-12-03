import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { JournalDraftDto } from "@erp/core/contracts";
import { App } from "../src/App.tsx";
import { offerAiHandoff } from "../src/ai-handoff.ts";
import { company } from "./trade-orders-fixtures.ts";
import { t } from "./support/trade-invoice-fixtures.ts";
import {
  clearAiHandoffs,
  companiesOf,
  filledBar,
  json,
  setLanguage,
  stubFetch,
  writesOf,
} from "./support/ai-origin.ts";

// AI-10 AC6 (D870): a journal taken from the AI hand-off is saved with `aiFilled: true` until it
// is saved, discarded or replaced; a new draft, another company or a reload never carries it.
const candidate: JournalDraftDto = {
  id: "00000000-0000-4000-8000-000000000077",
  revision: 0,
  sourceRef: "AI-JV",
  date: "2026-01-15",
  memo: "AI candidate",
  kind: "normal",
  operation: "journal",
  originalId: null,
  headerDimensions: {},
  lines: [
    { account: "1000", debit: "100", credit: "0", dimensions: {}, suspense: null },
    { account: "4000", debit: "0", credit: "100", dimensions: {}, suspense: null },
  ],
};
const branch = { ...company, code: "BRANCH", name: "Branch" };
const drafts = "/api/v1/journals/drafts";

function serveJournals() {
  return stubFetch(companiesOf(company, branch), (url, init) => {
    const path = url.split("?")[0] ?? "";
    if (["/api/v1/accounts", "/api/v1/dimensions", "/api/v1/journals"].includes(path))
      return json({ items: [], nextCursor: null });
    if (!path.startsWith(drafts) || !init?.body) return undefined;
    const body = JSON.parse(String(init.body)) as { draft: JournalDraftDto; aiFilled?: boolean };
    const saved = { ...body.draft, revision: body.draft.revision + 1 };
    return json({ ...saved, aiFilled: body.aiFilled === true });
  });
}
const offer = () =>
  act(() => offerAiHandoff({ company: "DEFAULT", page: "journals", draft: candidate }));
const click = (key: Parameters<typeof t>[0]) =>
  fireEvent.click(screen.getByRole("button", { name: t(key) }));
async function saveOnce(fetchMock: ReturnType<typeof serveJournals>, count: number) {
  click("journal.save");
  await waitFor(() => expect(writesOf(fetchMock)).toHaveLength(count));
  await screen.findByText(t("journal.saved"));
  return writesOf(fetchMock)[count - 1];
}
async function renderFilled() {
  const fetchMock = serveJournals();
  offer();
  const view = render(<App />);
  await screen.findByText(filledBar);
  return { fetchMock, view };
}

beforeEach(() => {
  setLanguage("zh");
  window.history.replaceState(null, "", "/#/journals");
});
afterEach(() => {
  clearAiHandoffs();
  window.history.replaceState(null, "", "/");
});

describe("journal AI origin (AC6)", () => {
  it("saves the edited hand-off with aiFilled, then saves the same draft again without it", async () => {
    const { fetchMock } = await renderFilled();
    fireEvent.change(screen.getByLabelText(`${t("journal.line")} 1 ${t("journal.debit")}`), {
      target: { value: "120" },
    });
    const first = await saveOnce(fetchMock, 1);
    expect(first).toMatchObject({ method: "POST", path: drafts });
    expect(first?.body).toMatchObject({ company: "DEFAULT", aiFilled: true });
    expect(first?.body.draft).toMatchObject({ id: candidate.id, revision: 0 });
    expect(JSON.stringify(first?.body.draft)).toContain('"debit":"120"');
    const second = await saveOnce(fetchMock, 2);
    expect(second).toMatchObject({ method: "PUT", path: `${drafts}/${candidate.id}` });
    expect(second?.body.draft).toMatchObject({ id: candidate.id, revision: 1 });
    expect(second?.body).not.toHaveProperty("aiFilled");
  });

  it("writes nothing when the hand-off is discarded, and a new draft after it saves without aiFilled", async () => {
    const { fetchMock } = await renderFilled();
    click("journal.cancel");
    await waitFor(() => expect(screen.queryByText(filledBar)).toBeNull());
    expect(writesOf(fetchMock)).toEqual([]);
    click("journal.new");
    const saved = await saveOnce(fetchMock, 1);
    expect(saved?.body).not.toHaveProperty("aiFilled");
    expect(saved?.body.draft).not.toMatchObject({ id: candidate.id });
  });

  it("keeps the company fixed while the hand-off is open; after switching, a new draft has no aiFilled", async () => {
    const { fetchMock } = await renderFilled();
    const picker = screen.getByLabelText<HTMLSelectElement>(t("master.company"));
    expect(picker.disabled).toBe(true);
    click("journal.cancel");
    await waitFor(() => expect(picker.disabled).toBe(false));
    fireEvent.change(picker, { target: { value: "BRANCH" } });
    fireEvent.click(await screen.findByRole("button", { name: t("journal.new") }));
    const saved = await saveOnce(fetchMock, 1);
    expect(saved?.body).toMatchObject({ company: "BRANCH" });
    expect(saved?.body).not.toHaveProperty("aiFilled");
  });

  it("drops the hand-off on reload (D835): a new draft afterwards saves without aiFilled", async () => {
    const { fetchMock, view } = await renderFilled();
    view.unmount();
    render(<App />);
    fireEvent.click(await screen.findByRole("button", { name: t("journal.new") }));
    expect(screen.queryByText(filledBar)).toBeNull();
    const saved = await saveOnce(fetchMock, 1);
    expect(saved?.body).not.toHaveProperty("aiFilled");
    expect(saved?.body.draft).not.toMatchObject({ id: candidate.id });
  });
});
