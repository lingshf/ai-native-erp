import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { aiIntentRedirects, type AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import { aiCommandLabels } from "../src/ai-command/ai-command-labels.ts";
import { IntentResult } from "../src/ai-command/intent-result.tsx";
import { label, type Language } from "../src/ui/index.ts";

// AI-07 (D865) AC7: the order and quote candidate cards reach their only button by Tab and carry
// complete zh and en text; the payment redirect reads the same in both languages.
const line = {
  lineId: "L1",
  product: "P",
  taxCode: "V13",
  quantity: "10",
  unitPrice: "20",
  discountPercent: "0",
  taxableCharge: "0",
};
const amounts = { net: 20000, tax: 2600, gross: 22600 };
const preview = { ...amounts, lines: [{ ...amounts, lineId: "L1" }] };
const id = "0B5C4E6A-7A3B-4C2D-9E1F-0A1B2C3D4E5F";
const base = { company: "AI", currency: "CNY", priceIncludesTax: false, rounding: "line" } as const;

const order = (side: "AP" | "AR") =>
  ({
    status: "candidate",
    kind: "order",
    target: { page: "tradeOrders", side },
    previewCommand: {
      ...base,
      orderId: id,
      side,
      party: "S",
      orderDate: "2026-01-01",
      lines: [line],
    },
    previewOnly: ["orderId"],
    preview,
    explanation: "",
  }) as unknown as AiIntentResultDto;
const quote = {
  status: "candidate",
  kind: "quote",
  target: { page: "tradeQuotes" },
  previewCommand: {
    ...base,
    quoteId: id,
    party: "C",
    quoteDate: "2026-01-01",
    validUntil: "2026-01-31",
    lines: [line],
  },
  previewOnly: ["quoteId"],
  preview,
  explanation: "",
} as unknown as AiIntentResultDto;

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

it.each(["zh", "en"] as const)(
  "tabs to the fill button of order and quote cards (%s)",
  (language) => {
    const text = aiCommandLabels[language];
    const cards = [
      [order("AP"), text.orderAP, text.fillOrder],
      [order("AR"), text.orderAR, text.fillOrder],
      [quote, text.quote, text.fillQuote],
    ] as const;
    for (const [result, title, fill] of cards) {
      const { unmount } = show(result, language);
      const card = screen.getByRole("region", { name: title });
      const buttons = within(card).getAllByRole("button");
      expect(buttons.map((button) => button.textContent)).toEqual([fill]);
      const [button] = buttons as HTMLButtonElement[];
      expect([button.tabIndex, button.disabled]).toEqual([0, false]);
      button.focus();
      expect(document.activeElement).toBe(button);
      // Labelled facts and the amounts at the company's scale; the preview-only number is not shown.
      for (const word of [text.party, text.product, text.quantity, text.unitPrice, text.gross])
        expect(card.textContent).toContain(word);
      expect(card.textContent).toContain("226.00");
      expect(card.textContent).not.toContain(id);
      if (result === quote) expect(card.textContent).toContain(`${text.validUntil} 2026-01-31`);
      unmount();
    }
  },
);

it("has every command bar label in both languages, Chinese only in zh", () => {
  const { zh, en } = aiCommandLabels;
  expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  // Every key, so each card's labels (orders, quotes, counts, settlements) are covered here once.
  for (const key of Object.keys(zh) as (keyof typeof zh)[]) {
    expect([zh[key].trim() !== "", en[key].trim() !== ""]).toEqual([true, true]);
    expect(zh[key]).not.toBe(en[key]);
    expect(en[key]).not.toMatch(/\p{Script=Han}/u);
  }
});

// AI-13 (D906): payments and receipts are candidates now; saving or reversing one stays redirected.
it.each(["zh", "en"] as const)(
  "shows the settlement workflow redirect as unsupported (%s)",
  (language) => {
    const reason = aiIntentRedirects[language].settlementWorkflow;
    show({ status: "unsupported", reason }, language);
    const card = screen.getByRole("region", { name: aiCommandLabels[language].unsupported });
    expect(card.textContent).toContain(reason);
  },
);
