import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";
import type { DimensionDto } from "@erp/core/contracts/dimensions";
import { App } from "../../src/App.tsx";
import { interpretLabels } from "../../src/ai-interpret/interpret-labels.ts";
import { dimensionText } from "../../src/dimensions/dimension-text.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { annualCompany, type Held, teachingCompany, viewport } from "./account-interpret-api.tsx";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// AI-29 (D1121 ⑤⑥): the dimensions page's fake API for dimension-interpret*.test.tsx. Every
// interpret request waits until the test releases it, so each async event of §6 can be ordered by
// hand. A list is its pages, keyed by company, kind and parent dimension; saves bump the revision.
const span = { revision: 1, active: true, from: "2026-01-01", to: "2026-12-31" } as const;
export const definition = (code: string): DimensionDto => ({
  ...span,
  kind: "dimension",
  code,
  name: `Dimension ${code}`,
});
export const value = (dimension: string, code: string): DimensionDto => ({
  ...span,
  kind: "value",
  dimension,
  code,
  name: `Value ${code}`,
});

/** `${company}:${kind}:${parent}` → its pages, each loaded on its own cursor. */
export type Lists = Record<string, DimensionDto[][]>;
export const listKey = (company: string, kind: string, parent = "") =>
  `${company}:${kind}:${parent}`;

function listOf(lists: Lists, url: URL) {
  const query = url.searchParams;
  const key = listKey(
    query.get("company") ?? "",
    query.get("kind") ?? "",
    query.get("dimension") ?? "",
  );
  const pages = lists[key] ?? [[]];
  const at = Number(query.get("cursor") ?? 0);
  return json({
    items: pages[at] ?? [],
    nextCursor: at + 1 < pages.length ? String(at + 1) : null,
  });
}

function save(lists: Lists, body: { company: string; config: DimensionDto }) {
  const saved = { ...body.config, revision: body.config.revision + 1 } as DimensionDto;
  const parent = saved.kind === "value" ? saved.dimension : "";
  const key = listKey(body.company, saved.kind, parent);
  lists[key] = (lists[key] ?? []).map((page) =>
    page.map((row) => (row.code === saved.code ? saved : row)),
  );
  return json(saved);
}

/** Opens `#/dimensions` for DEFAULT on its definitions; `lists` default to `rows` as one page. */
export function openDimensions(rows: DimensionDto[], language: Language = "zh", more: Lists = {}) {
  const teaching = language === "en";
  const theme = language === "en" ? "green" : "red";
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", "/#/dimensions?company=DEFAULT");
  viewport();
  const lists: Lists = {
    [listKey("DEFAULT", "dimension")]: [rows],
    [listKey("AI", "dimension")]: [[definition("AIDIM")]],
    ...more,
  };
  const held: Held[] = [];
  const fetchMock = stubFetch(companiesOf(teachingCompany, annualCompany), (url, init) => {
    const path = url.split("?")[0] ?? "";
    if (path === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
    if (path === "/api/v1/ai/interpret")
      return new Promise<Response>((release) => {
        const body = JSON.parse(String(init?.body));
        held.push({ body, signal: init?.signal as AbortSignal, release });
      });
    if (path !== "/api/v1/dimensions") return undefined;
    if (init?.method) return save(lists, JSON.parse(String(init.body)));
    return listOf(lists, new URL(url, "http://localhost"));
  });
  render(<App />);
  return { held, fetchMock, lists };
}

/** The page's words for `language`, and finders for ✦, the panel and the page's own controls. */
export function dimensionsUi(language: Language = "zh") {
  const text = interpretLabels[language];
  const t = dimensionText(language);
  const name = (code: string) => (language === "zh" ? `解读 ${code}` : `Explain ${code}`);
  const findPanel = () => screen.findByRole("complementary", { name: text.title });
  return {
    text,
    t,
    star: (code: string) => screen.getByRole("button", { name: name(code) }),
    findStar: (code: string) => screen.findByRole("button", { name: name(code) }),
    panel: () => screen.getByRole("complementary", { name: text.title }),
    findPanel,
    panels: () => screen.queryAllByRole("complementary", { name: text.title }),
    findSend: async () =>
      within(await findPanel()).findByRole("button", { name: `✦ ${text.demoSend}` }),
    edit: (code: string) => screen.getByRole("button", { name: `${t("dim.edit")} ${code}` }),
    kind: () => screen.getByLabelText<HTMLSelectElement>(t("dim.kind")),
    parent: () => screen.findByLabelText<HTMLSelectElement>(t("dim.parent")),
  };
}

type Ui = ReturnType<typeof dimensionsUi>;

/** Opens `code`'s panel and sends; resolves once the request is held. */
export async function sendFor(ui: Ui, held: Held[], code: string) {
  fireEvent.click(await ui.findStar(code));
  const count = held.length;
  fireEvent.click(await ui.findSend());
  await waitFor(() => expect(held).toHaveLength(count + 1));
  return held[count];
}

export async function release(request: Held | undefined, response: Response) {
  await act(async () => request?.release(response));
}

/** Saves definition `code` from the editor with a new name, bumping its revision. */
export async function rename(ui: Ui, code: string, name: string) {
  fireEvent.click(ui.edit(code));
  fireEvent.change(screen.getByLabelText(ui.t("dim.name")), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: ui.t("dim.save") }));
  await screen.findByText(name);
}
