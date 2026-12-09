import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { interpretLabels } from "../src/ai-interpret/interpret-labels.ts";
import { tradeActionInterpretLabels } from "../src/ai-interpret/interpret-labels-trade-action.ts";
import { fxProblemText } from "../src/trade-fx/fx-problem-text.tsx";
import { label } from "../src/ui/index.ts";
import { returnLabels } from "../src/ui/inventory-return-labels.ts";
import { fxError } from "./support/fx-entry-fixtures.ts";
import {
  answer,
  fingerprintOf,
  internal,
  invalid,
  revision,
  staleBody,
} from "./support/action-interpret-api.ts";
import {
  confirm,
  expectAlert,
  findOpener,
  noOpener,
  opener,
  openPanel,
  panel,
  previewAdvance,
  result,
  send,
  t,
} from "./support/action-interpret-steps.tsx";

// AI-24 AC4, AC5 (D1079): the adjustment preview's ✦ follows §5's state table row by row. It
// sends the command and fingerprint of the latest successful preview; any failed preview or
// confirmation, an edit and a receipt hide it (and close an open panel), even where the old
// preview stays shown. settlement-interpret.test.tsx keeps covering the settlement's ✦.

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/#/trade-adjustments");
});
afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe.each(["zh", "en"] as const)("the adjustment preview's ✦ in %s", (language) => {
  it("sends the previewed command with its fingerprint and closes on Esc", async () => {
    const sent = await previewAdvance({}, language);
    const { aside, button } = await openPanel(language);
    const scope = interpretLabels[language].scopes.tradeAction;
    expect(within(aside).getByText(scope.summary)).toBeTruthy();
    await send(aside, language);
    await within(aside).findByText(answer);
    const [command] = sent.previews;
    expect(command).toMatchObject({ kind: "advance", side: "AR", party: "C1", gross: 1234 });
    expect(sent.interprets).toEqual([
      {
        company: "DEFAULT",
        month: command?.accountingDate.slice(0, 7),
        scope: { kind: "tradeAction", command, fingerprint: fingerprintOf(1) },
        teaching: language === "en",
        language,
      },
    ]);
    fireEvent.keyDown(aside, { key: "Escape" });
    expect(panel(language)).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("shows the stale notice for the real 409 fingerprint / stale body", async () => {
    await previewAdvance({ interpret: staleBody }, language);
    const { aside } = await openPanel(language);
    await send(aside, language);
    await expectAlert(within(aside), tradeActionInterpretLabels[language].stale);
    expect(screen.getByRole("button", { name: opener[language] })).toBeTruthy();
  });

  it("states on the page that ✦ only opens the disclosure and only a submitted request sends the allow-list", async () => {
    await previewAdvance({}, language);
    const boundary = returnLabels[language].boundary;
    expect(screen.getByText(boundary)).toBeTruthy();
    expect(boundary).toContain(`“${opener[language]}”`);
    expect(boundary).not.toMatch(/不会发送给 AI|No trade data is sent to AI/);
    expect(boundary).toContain(
      language === "zh"
        ? "只有在面板内提交解读请求时"
        : "only when you submit a request in that panel",
    );
  });
});

it.each([
  ["another 409", revision],
  ["a 400", invalid],
  ["a 500", internal],
])("keeps AiErrorBar's words when the interpretation gets %s", async (_, interpret) => {
  await previewAdvance({ interpret });
  const { aside } = await openPanel();
  await send(aside);
  await expectAlert(within(aside), label("zh", "ai.error"));
});

it("shows no ✦ while the preview runs", async () => {
  const sent = await previewAdvance({ preview: () => "hold" });
  await waitFor(() => expect(sent.previews).toHaveLength(1));
  noOpener();
});

it("hides ✦ and closes its panel once a field changes after the preview", async () => {
  await previewAdvance();
  await openPanel();
  fireEvent.change(screen.getByLabelText(t("tadj.gross")), { target: { value: "1235" } });
  await waitFor(noOpener);
  expect(panel()).toBeNull();
  expect(result()).toBeNull();
});

it.each([
  ["a 4xx clears the old preview", invalid, false],
  ["a 500 keeps the old preview shown", internal, true],
  ["a network error keeps the old preview shown", "network" as const, true],
])("hides ✦ when a second preview fails: %s", async (_, fail, kept) => {
  const reply = typeof fail === "string" ? fail : fail();
  await previewAdvance({ preview: (n) => (n === 2 ? reply : undefined) });
  await openPanel();
  fireEvent.click(screen.getByRole("button", { name: t("tinv.preview") }));
  expect(await screen.findByRole("alert")).toBeTruthy();
  noOpener();
  expect(panel()).toBeNull();
  expect(result() !== null).toBe(kept);
});

it("shows no ✦ on the receipt once the adjustment is posted", async () => {
  await previewAdvance();
  await openPanel();
  await confirm();
  await screen.findByRole("status");
  noOpener();
  expect(panel()).toBeNull();
});

it.each([
  ["a plain 409 fingerprint / stale, without previewing again", staleBody, false],
  ["a 409 revision / stale", revision, false],
  ["a 400", invalid, false],
  ["a 500, leaving the outcome uncertain", internal, true],
  ["a network error, leaving the outcome uncertain", "network" as const, true],
])("hides ✦ when the confirmation fails with %s", async (_, fail, kept) => {
  const reply = typeof fail === "string" ? fail : fail();
  const sent = await previewAdvance({ confirm: () => reply });
  await openPanel();
  await confirm();
  expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
  noOpener();
  expect(panel()).toBeNull();
  expect(result() !== null).toBe(kept);
  expect(sent.previews).toHaveLength(1);
});

it("shows ✦ for the new pair beside the rate notice once a stale rate is previewed again", async () => {
  const sent = await previewAdvance({
    confirm: (n) => (n === 1 ? fxError("FX_RATE_STALE") : undefined),
  });
  await openPanel();
  await confirm();
  await waitFor(() => expect(sent.previews).toHaveLength(2));
  expect(panel()).toBeNull();
  const notice = fxProblemText("zh", { reason: "FX_RATE_STALE", currency: "", date: "" });
  expect(within(await screen.findByRole("alert")).getByText(notice)).toBeTruthy();
  await send((await openPanel()).aside);
  await within(panel() as HTMLElement).findByText(answer);
  expect(sent.interprets).toMatchObject([
    { scope: { kind: "tradeAction", command: sent.previews[1], fingerprint: fingerprintOf(2) } },
  ]);
});

it("hides ✦ when the preview after a stale rate fails", async () => {
  const sent = await previewAdvance({
    confirm: (n) => (n === 1 ? fxError("FX_RATE_STALE") : undefined),
    preview: (n) => (n === 2 ? internal() : undefined),
  });
  await openPanel();
  await confirm();
  await waitFor(() => expect(sent.previews).toHaveLength(2));
  expect(await screen.findByRole("alert")).toBeTruthy();
  await waitFor(noOpener);
  expect(panel()).toBeNull();
});

/** D1079 ②'s whitelist row by row, each with the words the disclosure must use. */
const whitelist = {
  kind: [
    "动作种类、方向、币种、记账日期、金额与变化项数",
    "kind, side, currency, accounting date, amount and change count",
  ],
  changes: [
    "前 10 项的项目类型、调整前后剩余金额与状态",
    "first 10 items, the item type, the remaining amount before and after and the status",
  ],
  creditLines: [
    "数量、不含税金额、税额、可抵扣税额、退货成本与毛利影响及行数",
    "quantity, net amount, tax, deductible tax, return cost and margin effect, and the line count",
  ],
  fx: ["汇率与本位币金额", "rate and accounting amount"],
  realized: ["已实现汇兑损益净额及其方向", "net realized exchange difference with its direction"],
  question: ["你的追问、教学模式与界面语言", "Your question, the teaching flag and language"],
  withheld: [
    "伙伴、单据号、原因说明与科目不发送",
    "The party, document numbers, reason and accounts are not sent",
  ],
} as const;

it("discloses the whitelist in both languages, names what is withheld and misses no key", () => {
  const { zh, en } = tradeActionInterpretLabels;
  expect(Object.keys(en).sort()).toEqual(Object.keys(zh).sort());
  for (const [index, language] of (["zh", "en"] as const).entries()) {
    const scope = interpretLabels[language].scopes.tradeAction;
    expect(scope).toEqual(tradeActionInterpretLabels[language]);
    for (const value of Object.values(scope)) expect(value.trim()).not.toBe("");
    const disclosure = `${scope.summary} ${scope.detail}`;
    for (const words of Object.values(whitelist)) expect(disclosure).toContain(words[index]);
  }
});

it("at 390 px keeps ✦ out of the scrolling tables and the panel within the viewport", async () => {
  await previewAdvance();
  const button = await findOpener();
  expect(button.closest(".grid-wrap")).toBeNull();
  expect(button.closest("section")?.classList.contains("tadj-result")).toBe(true);
  const css = readFileSync(
    resolve(import.meta.dirname, "../src/ai-interpret/ai-interpret.css"),
    "utf8",
  );
  expect(css).toMatch(/\.ai-interpret\s*\{[^}]*width:\s*min\(100vw,/u);
});
