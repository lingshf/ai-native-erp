import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { type AiIntentResultDto, settlementCandidateSchema } from "@erp/core/contracts/ai-intent";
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

// Every label's presence in both languages is checked once, in ai-intent-trade-card.test.tsx.
it("names the fill button exactly in Chinese", () => {
  expect(aiCommandLabels.zh.fillSettlement).toBe("填入核销（不保存）");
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

// Page-layer bounds (D906): the command bar parses a reply with the strict contract schema, so a
// card shows at most 50 rows and an amount of at most 16 integer and 4 fraction digits; both
// limits pass at N and fail at N+1, and the card renders the largest amount exactly.
const { amount: amountSchema, lines: linesSchema } = settlementCandidateSchema.shape;
const row = (index: number) => ({
  externalNo: `INV-${index}`,
  dueDate: "2026-01-10",
  openGross: "1.00",
  gross: "1.00",
  partial: false,
});
const rows = (count: number) => Array.from({ length: count }, (_, index) => row(index + 1));

it("accepts 50 rows and rejects 51", () => {
  expect(linesSchema.safeParse(rows(50)).success).toBe(true);
  expect(linesSchema.safeParse(rows(51)).success).toBe(false);
});

it.each([
  ["9999999999999999.9999", true],
  ["10000000000000000", false],
  ["1.0000", true],
  ["1.00001", false],
  ["-1.00", false],
])("bounds a settlement amount by its text: %s → %s", (value, accepted) => {
  expect(amountSchema.safeParse(value).success).toBe(accepted);
  expect(linesSchema.element.shape.gross.safeParse(value).success).toBe(accepted);
});

it.each(["zh", "en"] as const)("renders 50 rows and a 16-digit total exactly (%s)", (language) => {
  const largest = "9999999999999999.99";
  const result = { ...settlement("AR"), amount: largest, lines: rows(50) } as AiIntentResultDto;
  show(result, language);
  const card = screen.getByRole("region", { name: aiCommandLabels[language].settlementAR });
  expect(within(card).getAllByRole("row")).toHaveLength(51);
  expect(card.textContent).toContain(
    `${aiCommandLabels[language].settlementTotal} 9,999,999,999,999,999.99`,
  );
});
