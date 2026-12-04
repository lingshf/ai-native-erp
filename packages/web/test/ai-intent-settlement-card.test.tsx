import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import { aiCommandLabels } from "../src/ai-command/ai-command-labels.ts";
import { IntentResult } from "../src/ai-command/intent-result.tsx";
import { label, type Language } from "../src/ui/index.ts";

// AI-13 (D906, D915) AC6/AC8: the payment and receipt settlement cards list the items in settling
// order with a partial badge, reach their only button by Tab, never show the payment id, and read
// in full zh and en; an amount over the open items names their total.
const paymentId = "0B5C4E6A-7A3B-4C2D-9E1F-0A1B2C3D4E5F";
const day = "2026-01-31";
const settlement = (side: "AP" | "AR") =>
  ({
    status: "candidate",
    kind: "settlement",
    target: { page: "tradeSettlements" },
    command: {
      company: "AI",
      side,
      party: "C",
      currency: "CNY",
      accountingDate: day,
      documentDate: day,
      taxDate: day,
      items: [],
    },
    previewOnly: ["paymentId"],
    amount: "2000.00",
    lines: [
      {
        externalNo: "INV-1",
        dueDate: "2026-01-10",
        openGross: "1130.00",
        gross: "1130.00",
        partial: false,
      },
      {
        externalNo: "INV-2",
        dueDate: "2026-01-20",
        openGross: "2260.00",
        gross: "870.00",
        partial: true,
      },
    ],
    preview: { paymentId },
    explanation: "",
  }) as unknown as AiIntentResultDto;

function show(result: AiIntentResultDto, language: Language) {
  return render(
    <IntentResult
      result={result}
      t={(key) => label(language, key)}
      text={aiCommandLabels[language]}
      language={language}
      scale={2}
      badge={null}
      fill={() => {}}
      rewrite={() => {}}
    />,
  );
}

it.each(["zh", "en"] as const)("shows a settlement card per side (%s)", (language) => {
  const text = aiCommandLabels[language];
  for (const [side, title] of [
    ["AP", text.settlementAP],
    ["AR", text.settlementAR],
  ] as const) {
    const { unmount } = show(settlement(side), language);
    const card = screen.getByRole("region", { name: title });
    const buttons = within(card).getAllByRole("button") as HTMLButtonElement[];
    expect(buttons.map((button) => button.textContent)).toEqual([text.fillSettlement]);
    expect([buttons[0]?.tabIndex, buttons[0]?.disabled]).toEqual([0, false]);
    buttons[0]?.focus();
    expect(document.activeElement).toBe(buttons[0]);
    const rows = within(card)
      .getAllByRole("row")
      .map((row) => row.textContent);
    expect(rows.slice(1)).toEqual([
      expect.stringMatching(/^INV-12026-01-101,130\.001,130\.00$/u),
      `INV-22026-01-202,260.00870.00 ${text.partial}`,
    ]);
    for (const word of [text.party, text.settlementDate, text.documentNo, text.dueDate])
      expect(card.textContent).toContain(word);
    expect(card.textContent).toContain(`${text.settlementTotal} 2,000.00`);
    expect(card.textContent).not.toContain(paymentId);
    unmount();
  }
});

it("has every settlement label in both languages, Chinese only in zh", () => {
  const { zh, en } = aiCommandLabels;
  for (const key of [
    "settlementAP",
    "settlementAR",
    "fillSettlement",
    "settlementDate",
    "documentNo",
    "dueDate",
    "openGross",
    "settledGross",
    "partial",
    "settlementTotal",
    "no_open_items",
    "duplicate_ref",
    "amount_precision",
    "ref_not_open",
    "ref_beyond_limit",
    "ref_ambiguous",
    "exceeds_selected_open",
    "exceeds_open",
    "settlement_scope_too_large",
  ] as const) {
    expect([zh[key].trim() !== "", en[key].trim() !== ""]).toEqual([true, true]);
    expect(zh[key]).not.toBe(en[key]);
    expect(en[key]).not.toMatch(/\p{Script=Han}/u);
  }
  expect(zh.fillSettlement).toBe("填入核销（不保存）");
});

it.each(["zh", "en"] as const)("names the open total an amount exceeds (%s)", (language) => {
  const text = aiCommandLabels[language];
  const issues = [
    { path: ["amount"], code: "exceeds_open", params: { total: "3955.00" } },
    { path: ["amount"], code: "settlement_scope_too_large" },
  ];
  show({ status: "invalid", kind: "settlement", issues } as AiIntentResultDto, language);
  const items = screen.getAllByRole("listitem").map((item) => item.textContent);
  expect(items).toEqual([
    `amount: ${text.exceeds_open} 3955.00`,
    `amount: ${text.settlement_scope_too_large}`,
  ]);
});
