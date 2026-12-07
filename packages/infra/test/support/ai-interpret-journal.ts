import { randomUUID } from "node:crypto";
import type { Body, Call } from "./textbook-http.ts";
import { httpCall, postStep } from "./textbook-http.ts";
import type { SettlementIntentFixture } from "./ai-intent-settlement.ts";
import { textbookGenerator } from "./textbook-generator.ts";

// AI-14 (D981) test support: posted journals of company AI shaped for the `journalEntry` scope.
type Line = { account: string; debit: string; credit: string };

export const journalBody = (journalId: string, overrides: object = {}) => ({
  company: "AI",
  month: "2026-01",
  scope: { kind: "journalEntry", journalId },
  teaching: true,
  language: "zh",
  ...overrides,
});

/** Posts one manual journal of `lines` on 2026-01-20 and returns its id. */
export async function postLines(
  call: Call,
  lines: readonly Line[],
  { sourceRef, memo = "AI-14" }: { sourceRef?: string; memo?: string } = {},
) {
  const step = {
    id: randomUUID(),
    date: "2026-01-20",
    description: memo,
    kind: "normal" as const,
    lines,
  };
  const receipt = await postStep(call, "AI", step, sourceRef);
  return receipt.journalIds[0] as string;
}

/** The id of FA-1's posted step `step` in TB01, generated through the textbook service. */
export async function fa1Journal(fixture: SettlementIntentFixture, step: string) {
  const generator = textbookGenerator(fixture.store, fixture.master, fixture.tradeDocs);
  await generator.postSamples((await generator.create("FA-1")).code);
  const page = await httpCall(fixture.base)(
    "GET",
    "/api/v1/journals?company=TB01&status=posted&limit=100",
  );
  return page.items.find((item: Body) => item.sourceRef === `TEXTBOOK:FA-1:${step}`).id as string;
}

/** Saves (without posting) a draft of `lines` and returns its id. */
export async function draftLines(call: Call, lines: readonly Line[]) {
  const draft = await call("POST", "/api/v1/journals/drafts", {
    company: "AI",
    draft: {
      id: randomUUID(),
      revision: 0,
      sourceRef: `AI14-draft-${randomUUID()}`,
      date: "2026-01-20",
      memo: "draft",
      kind: "normal",
      operation: "journal",
      originalId: null,
      headerDimensions: {},
      lines: lines.map((line) => ({ ...line, dimensions: {}, suspense: null })),
    },
  });
  return draft.id as string;
}

/** Saves a reversal (no lines) or a replacement of `originalId`, previews and confirms it. */
export async function postCorrection(
  call: Call,
  operation: "reverse" | "replace",
  originalId: string,
  lines: readonly Line[] = [],
): Promise<string[]> {
  const body = {
    id: randomUUID(),
    revision: 0,
    sourceRef: `AI14-${operation}-${randomUUID()}`,
    date: "2026-01-20",
    memo: operation,
    kind: "normal",
    operation,
    originalId,
    headerDimensions: {},
    lines: lines.map((line) => ({ ...line, dimensions: {}, suspense: null })),
  };
  const { aiFilled: _, ...draft } = await call("POST", `/api/v1/journals/${operation}`, {
    company: "AI",
    draft: body,
  });
  const preview = await call("POST", "/api/v1/journals/preview", { company: "AI", draft });
  const receipt = await call("POST", "/api/v1/journals/confirm", {
    company: "AI",
    draftId: draft.id,
    revision: draft.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  return receipt.journalIds;
}

/** `count` expense accounts 7001.. copied from 5000 Rent, one debit and one credit line each. */
export async function wideJournal(
  fixture: Pick<SettlementIntentFixture, "master">,
  call: Call,
  count: number,
) {
  const template = await fixture.master.account("AI", "5000");
  const codes = Array.from({ length: count }, (_, index) => String(7001 + index));
  for (const code of codes)
    await fixture.master.saveAccount("AI", { ...template, code, name: `Wide ${code}` }, 0);
  const lines = codes.flatMap((account) => [
    { account, debit: "1.00", credit: "0" },
    { account, debit: "0", credit: "1.00" },
  ]);
  return { codes, id: await postLines(call, lines) };
}

/** Replaces `originalId` `times` times, each time the previous replacement; each adds two links. */
export async function replaceChain(call: Call, originalId: string, times: number) {
  let current = originalId;
  for (let index = 0; index < times; index += 1) {
    const ids = await postCorrection(call, "replace", current, rentLines("300.00"));
    const details: Body[] = await Promise.all(
      ids.map((id) => call("GET", `/api/v1/journals/${id}?company=AI`)),
    );
    current = details.find((detail) => detail.entry.role !== "reversal")?.entry.id;
  }
}

/** Rent paid in cash: debit 5000 and credit 1000 `amount`. */
export const rentLines = (amount: string): Line[] => [
  { account: "5000", debit: amount, credit: "0" },
  { account: "1000", debit: "0", credit: amount },
];

/** Pays INV-1 (1,130.00) in full with `paymentId`; returns the settlement journal's id. */
export async function payInvoice(fixture: SettlementIntentFixture, paymentId: string) {
  const command = {
    company: "AI",
    paymentId,
    side: "AR" as const,
    party: "C",
    currency: "CNY",
    accountingDate: "2026-01-25",
    documentDate: "2026-01-25",
    taxDate: "2026-01-25",
    items: [{ itemId: fixture.items.inv1, revision: 1, gross: 113_000, takeDiscount: false }],
  };
  const preview = await fixture.tradeDocs.previewSettlement(command);
  const receipt = await fixture.tradeDocs.confirmSettlement({
    command,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "POST",
  });
  return { id: receipt.journalIds[0] as string, sourceRef: receipt.sourceRef };
}
