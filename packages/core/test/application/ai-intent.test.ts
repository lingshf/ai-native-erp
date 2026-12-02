import { expect, it } from "vitest";
import { AiIntentService, type AiIntentReads } from "@erp/core/application";
import { DomainError, type AiIntentContext } from "@erp/core/domain";

// AI-02 AC2 (D851): a preview CONFLICT is an `invalid` result, never an error response.
const context: AiIntentContext = {
  company: { code: "AI", name: "Synthetic", currency: "CNY", scale: 2 },
  period: { month: "2026-01", date: "2026-01-01" },
  parties: [{ code: "V1", name: "Fictional", sides: ["AP"] }],
  products: [{ code: "RENT", name: "Fictional", type: "expense", sides: ["AP"], taxCode: "VAT" }],
  taxCodes: [{ code: "VAT", ratePercent: "13" }],
  currencies: ["CNY"],
  accounts: [],
  dimensions: [],
};
const input = { company: "AI", month: "2026-01", prompt: "向供应商赊购" };
const answers = {
  journal: JSON.stringify({
    kind: "journal",
    memo: "Rent",
    lines: [
      { account: "5000", side: "debit", amount: "1" },
      { account: "1000", side: "credit", amount: "1" },
    ],
  }),
  invoice: JSON.stringify({
    kind: "invoice",
    side: "AP",
    party: "V1",
    lines: [{ product: "RENT", quantity: "1", unitPrice: "1" }],
  }),
};

function service(answer: string, error: DomainError) {
  const reads: AiIntentReads = {
    context: async () => context,
    journalPreview: async () => {
      throw error;
    },
    invoicePreview: async () => {
      throw error;
    },
  };
  return new AiIntentService(reads, { complete: async () => answer }, { id: () => "ID-1" }, 1000);
}

it.each(["journal", "invoice"] as const)(
  "maps a %s preview CONFLICT to invalid with the preview's path and code",
  async (kind) => {
    const stale = new DomainError("CONFLICT", {
      scope: "trade",
      path: "lines.0.product",
      rule: "reference",
    });
    expect(await service(answers[kind], stale).intent(input)).toEqual({
      status: "invalid",
      kind,
      issues: [{ path: ["lines", 0, "product"], code: "api.error.trade.reference" }],
    });
    expect(await service(answers[kind], new DomainError("CONFLICT")).intent(input)).toEqual({
      status: "invalid",
      kind,
      issues: [{ path: [], code: "api.error.conflict" }],
    });
  },
);

it("still lets any other preview failure through as an error", async () => {
  await expect(
    service(answers.invoice, new DomainError("NOT_FOUND")).intent(input),
  ).rejects.toThrow(DomainError);
});

// D853: the invoice currency must be an active company currency; absent means the base currency.
it("checks the optional invoice currency against the context currencies", async () => {
  const commands: string[] = [];
  const reads: AiIntentReads = {
    context: async () => ({ ...context, currencies: ["CNY", "USD"] }),
    journalPreview: async () => ({}) as never,
    invoicePreview: async (command) => {
      commands.push(command.currency);
      return {} as never;
    },
  };
  const ask = (currency?: string) =>
    new AiIntentService(
      reads,
      { complete: async () => JSON.stringify({ ...JSON.parse(answers.invoice), currency }) },
      { id: () => "ID-1" },
      1000,
    ).intent(input);
  expect(await ask("USD")).toMatchObject({ status: "candidate", command: { currency: "USD" } });
  expect(await ask()).toMatchObject({ status: "candidate", command: { currency: "CNY" } });
  expect(await ask("EUR")).toEqual({
    status: "invalid",
    kind: "invoice",
    issues: [{ path: ["currency"], code: "invalid" }],
  });
  expect(commands).toEqual(["USD", "CNY"]);
});
