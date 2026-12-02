import { fireEvent, screen } from "@testing-library/react";
import { expect } from "vitest";
import { tradeActionCommandSchema, tradeActionConfirmSchema } from "@erp/core/contracts";
import { label, type LabelKey } from "../../src/ui/index.ts";
import { ids, items } from "./fx-interim-fixtures.ts";
import { uuid } from "./trade-invoice-fixtures.ts";

// FX-08a (a5): fills the adjustments form for a USD cancel, apply, credit or reversal, and states
// the command each one previews and confirms.

const t = (key: Exclude<LabelKey, "shell.httpError">) => label("zh", key);
const set = (name: string, value: string) =>
  fireEvent.change(screen.getByLabelText(name), { target: { value } });
const option = (name: RegExp) => screen.findByRole<HTMLOptionElement>("option", { name });
export const settlementId = uuid(90);

type Step = {
  firstPage: (typeof items)[keyof typeof items][];
  fill: () => Promise<void>;
  expected: Record<string, unknown>;
  /** The action's gross as the result KPI shows it, in the document currency. */
  gross: string;
  /** Whether the preview carries item shares with a realized difference (a credit does not). */
  realizes: boolean;
};
export const foreignActions: Record<"cancel" | "apply" | "credit" | "reverse", Step> = {
  cancel: {
    firstPage: [items.eur, items.jpy, items.usd],
    fill: async () => {
      const usd = await option(/INV-USD ·/u);
      expect(usd.disabled).toBe(false);
      expect(usd.textContent).toContain("1,234.50 USD");
      set(t("tadj.source"), ids.usd);
      set(t("tadj.reason"), "Fictional");
    },
    expected: { kind: "cancel", itemId: ids.usd, revision: 1, reason: "Fictional" },
    gross: "1,234.50 USD",
    realizes: true,
  },
  apply: {
    firstPage: [items.eur, items.usd, items.usdAdvance],
    fill: async () => {
      expect((await option(/ADV-USD ·/u)).textContent).toContain("1,234.50 USD");
      set(t("tadj.source"), ids.usdAdvance);
      set(t("tadj.target"), ids.usd);
      set(t("tadj.gross"), "1000");
    },
    expected: { kind: "apply", sourceId: ids.usdAdvance, targetId: ids.usd, gross: 1000 },
    gross: "10.00 USD",
    realizes: true,
  },
  credit: {
    firstPage: [items.eur, items.usd],
    fill: async () => {
      expect((await option(/INV-USD ·/u)).textContent).toContain("1,234.50 USD");
      set(t("tadj.source"), ids.usd);
      set(t("tadj.sourceLine"), "L1");
      set(t("tinv.quantity"), "1");
    },
    expected: {
      kind: "credit",
      invoiceId: ids.usd,
      lines: [{ sourceLineId: "L1", quantity: "1" }],
    },
    gross: "10.00 USD",
    realizes: false,
  },
  reverse: {
    firstPage: [items.eur, items.usd],
    fill: async () => {
      fireEvent.click(await screen.findByRole("checkbox", { name: /INV-USD ·/u }));
      set(t("tadj.settlementId"), settlementId);
      set(t("tadj.reason"), "Fictional");
    },
    expected: { kind: "reverse", settlementId, items: [{ itemId: ids.usd, revision: 1 }] },
    gross: "1,234.50 USD",
    realizes: true,
  },
};

export const previewed = (body: string | undefined) =>
  tradeActionCommandSchema.parse(JSON.parse(body ?? "null"));
export const confirmed = (body: string | undefined) =>
  tradeActionConfirmSchema.parse(JSON.parse(body ?? "null"));
