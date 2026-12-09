import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../../src/App.tsx";
import { costingText } from "../../src/costing-posting/costing-labels.ts";
import { type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { company } from "../trade-orders-fixtures.ts";
import { companiesOf, json, stubFetch } from "./ai-origin.ts";

// GL-COST-04 / GL-COST-05 web support: a new costing posting with stubbed preview replies.

const base = `/api/v1/companies/${company.code}/costing-postings`;
export const runId = "441b8535-bc92-4c66-b767-b1653d5054c9";
export type Source = "jobCosting" | "processCosting" | "activityCosting";
export type Options = { language?: Language; teaching?: boolean; theme?: "red" | "green" };

/**
 * Opens a new posting; `previews` answer the preview calls in turn (a `Response` as it is), the
 * confirm returns `runId`.
 */
export async function openForm(source: Source, previews: unknown[], options: Options = {}) {
  const { language = "zh", teaching = false, theme = "red" } = options;
  window.localStorage.setItem(preferenceStorageKey, JSON.stringify({ language, theme, teaching }));
  window.history.replaceState(null, "", "/#/costing-postings/new");
  const replies = [...previews];
  stubFetch((url) => {
    const path = url.split("?")[0];
    if (path === "/api/v1/ai/status") return json({ provider: "demo", modes: ["interpret"] });
    if (path === `${base}/preview`) {
      const reply = replies.shift();
      return reply instanceof Response ? reply : json(reply);
    }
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
  // [Preview] stays disabled until the inputs block reports its inputs; a click before that is lost.
  const ask = async () => {
    const preview = screen.getByRole("button", { name: t("costing.preview") });
    await waitFor(() => expect((preview as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(preview);
    await screen.findByRole("heading", { name: t("costing.block.preview") });
  };
  return { t, ask, post: () => screen.getByRole("button", { name: t("costing.post") }) };
}

export const table = (name: string) => screen.queryByRole("table", { name });
