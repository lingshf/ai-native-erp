import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { aiIntentRedirects, type AiIntentResultDto } from "@erp/core/contracts/ai-intent";
import { aiCommandLabels } from "../src/ai-command/ai-command-labels.ts";
import { IntentResult } from "../src/ai-command/intent-result.tsx";
import { label, type Language } from "../src/ui/index.ts";

// AI-11 (D881) AC7: the count candidate card lists book, counted and difference, names shortage
// and surplus in words (not only colour), asks for the surplus cost on the counts page and reaches
// its only button by Tab in both languages; the workflow redirect reads as unsupported.
const previewLine = (product: string, book: number, counted: number) => ({
  product,
  bookQuantityMicros: book * 1e6,
  countedQuantityMicros: counted * 1e6,
  differenceMicros: (counted - book) * 1e6,
  needsSurplusCost: counted > book,
});
const count = (lines: ReturnType<typeof previewLine>[]) =>
  ({
    status: "candidate",
    kind: "count",
    target: { page: "inventoryCounts" },
    draft: {
      countDate: "2026-01-31",
      lines: lines.map((line) => ({
        product: line.product,
        countedQuantity: String(line.countedQuantityMicros / 1e6),
      })),
    },
    preview: {
      lines,
      shortageLines: lines.filter((line) => line.differenceMicros < 0).length,
      surplusLines: lines.filter((line) => line.differenceMicros > 0).length,
    },
    explanation: "",
  }) as AiIntentResultDto;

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
  "shows a count candidate with words and a Tab button (%s)",
  (language) => {
    const text = aiCommandLabels[language];
    show(count([previewLine("P", 10, 8), previewLine("Q", 4, 6)]), language);
    const card = screen.getByRole("region", { name: text.count });
    const buttons = within(card).getAllByRole("button") as HTMLButtonElement[];
    expect(buttons.map((button) => button.textContent)).toEqual([text.fillCount]);
    expect([buttons[0]?.tabIndex, buttons[0]?.disabled]).toEqual([0, false]);
    const rows = within(card)
      .getAllByRole("row")
      .map((row) => row.textContent);
    expect(rows).toEqual([
      `${text.product}${text.book}${text.counted}${text.difference}`,
      `P108-2 ${text.shortage}`,
      `Q46+2 ${text.surplus}`,
    ]);
    expect(within(card).getByText(text.shortage, { selector: ".badge" }).className).toContain(
      "danger",
    );
    expect(within(card).getByText(text.surplus, { selector: ".badge" }).className).toContain(
      "success",
    );
    expect(card.textContent).toContain(`${text.countDate}: 2026-01-31`);
    expect(within(card).getByRole("note").textContent).toBe(text.surplusHint);
  },
);

it("leaves out the surplus hint when no line is a surplus", () => {
  show(count([previewLine("P", 10, 8)]), "zh");
  expect(screen.queryByRole("note")).toBeNull();
});

it("has the count labels in both languages, Chinese only in zh", () => {
  const { zh, en } = aiCommandLabels;
  expect(zh.fillCount).toBe("填入盘点（不提交）");
  expect(zh.surplusHint).toBe("盘盈行需在盘点页填写盈余成本");
  for (const key of ["count", "fillCount", "book", "counted", "shortage", "surplus"] as const) {
    expect(zh[key]).not.toBe(en[key]);
    expect(en[key]).not.toMatch(/\p{Script=Han}/u);
  }
});

it.each(["zh", "en"] as const)(
  "shows the count workflow redirect as unsupported (%s)",
  (language) => {
    const reason = aiIntentRedirects[language].countWorkflow;
    show({ status: "unsupported", reason }, language);
    const card = screen.getByRole("region", { name: aiCommandLabels[language].unsupported });
    expect(card.textContent).toContain(reason);
  },
);
