import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { expect } from "vitest";
import { App } from "../../src/App.tsx";
import { interpretLabels } from "../../src/ai-interpret/interpret-labels.ts";
import { label, type LabelKey, type Language, preferenceStorageKey } from "../../src/ui/index.ts";
import { type ActionApi, mockActionApi } from "./action-interpret-api.ts";

// AI-24: the adjustments page's steps for action-interpret.test.tsx.
export const opener = { zh: "✦ 解读这项调整", en: "✦ Explain this adjustment" } as const;
export const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);

/** Opens the adjustments in `language`, drafts a customer advance and previews it. */
export async function previewAdvance(api: ActionApi = {}, language: Language = "zh") {
  const theme = language === "en" ? "green" : "red";
  localStorage.setItem(
    preferenceStorageKey,
    JSON.stringify({ language, theme, teaching: language === "en" }),
  );
  const sent = mockActionApi(api);
  render(<App />);
  const l = (key: Exclude<LabelKey, "shell.httpError">) => label(language, key);
  fireEvent.change(await screen.findByLabelText(l("trade.side")), { target: { value: "AR" } });
  fireEvent.change(screen.getByLabelText(l("tinv.party")), { target: { value: "C1" } });
  fireEvent.change(screen.getByLabelText(l("tadj.gross")), { target: { value: "1234" } });
  fireEvent.click(screen.getByRole("button", { name: l("tinv.preview") }));
  return sent;
}
export const findOpener = (language: Language = "zh") =>
  screen.findByRole("button", { name: opener[language] });
export const noOpener = () => expect(screen.queryByRole("button", { name: opener.zh })).toBeNull();
export const panel = (language: Language = "zh") =>
  screen.queryByRole("complementary", { name: interpretLabels[language].title });
export const result = () => screen.queryByRole("region", { name: t("tadj.result") });

/** Focuses ✦ and opens its panel; returns both. */
export async function openPanel(language: Language = "zh") {
  const button = await findOpener(language);
  button.focus();
  fireEvent.click(button);
  const aside = await screen.findByRole("complementary", { name: interpretLabels[language].title });
  return { aside, button };
}
export async function send(aside: HTMLElement, language: Language = "zh") {
  const name = `✦ ${interpretLabels[language].demoSend}`;
  fireEvent.click(await within(aside).findByRole("button", { name }));
}
export async function confirm() {
  const button = screen.getByRole("button", { name: t("tadj.confirm") });
  await waitFor(() => expect(button.matches(":disabled")).toBe(false));
  fireEvent.click(button);
}
export async function expectAlert(root: Pick<typeof screen, "findByRole">, words: string) {
  const alert = await root.findByRole("alert");
  expect(within(alert).getByText(words).textContent).toBe(words);
}
