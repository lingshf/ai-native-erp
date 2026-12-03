import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import { expect } from "vitest";
import { BusinessEventService, JournalService } from "@erp/core/application";
import type { JournalDraft } from "@erp/core/domain";
import { closeChecklistSchema } from "@erp/core/contracts/close-checklist";
import { closePreviewSchema } from "@erp/core/contracts/period-close";
import { journalTools } from "../../src/storage/journals.ts";
import type { aiHttpFixture } from "./ai-http.ts";

// AI-09 (D867) test support: the task book's hand-built close fixtures, M (monthly) and Y (annual).
type Fixture = Awaited<ReturnType<typeof aiHttpFixture>>;

/** A balanced 10.00 cash-sales journal draft dated `date`. */
export const closeDraft = (date: string): JournalDraft => ({
  id: randomUUID(),
  revision: 0,
  sourceRef: randomUUID(),
  date,
  memo: "Synthetic close checklist",
  kind: "normal",
  operation: "journal",
  originalId: null,
  headerDimensions: {},
  lines: [
    { account: "1000", debit: "10", credit: "", dimensions: {}, suspense: null },
    { account: "4000", debit: "", credit: "10", dimensions: {}, suspense: null },
  ],
});

/** M: 2026-01 open; 2026-02 has 2 journal drafts and 1 pending queue event. Returns the drafts. */
export async function seedMonthly(fixture: Fixture) {
  await fixture.master.createCompany({
    code: "M",
    name: "Synthetic monthly",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "monthly-teaching",
  });
  const journals = new JournalService(fixture.store, journalTools);
  const drafts = [
    await journals.save("M", closeDraft("2026-02-05")),
    await journals.save("M", closeDraft("2026-02-06")),
  ];
  const queued = await journals.save("M", closeDraft("2026-02-07"));
  const preview = await journals.preview("M", queued);
  await new BusinessEventService(fixture.store, journalTools).enqueue({
    company: "M",
    draftId: queued.id,
    revision: queued.revision,
    fingerprint: preview.fingerprint,
    idempotencyKey: randomUUID(),
    confirmation: "QUEUE",
  });
  return {
    async removeDrafts() {
      for (const saved of drafts) await journals.remove("M", saved.id, saved.revision);
    },
  };
}

const annualStatuses: Record<string, "open" | "frozen"> = {
  "2025-11": "frozen",
  "2026-03": "open",
  "2026-05": "frozen",
  "2026-12": "open",
};

/** Y (annual, year 2026): 2025-11 frozen, 2026-03 open, 2026-05 frozen, the rest closed; 2026-12 is this month. */
export async function seedAnnual(fixture: Fixture) {
  await fixture.master.createCompany({
    code: "Y",
    name: "Synthetic annual",
    currency: "CNY",
    scale: 2,
    year: 2026,
    closeMode: "annual",
  });
  const db = new Database(fixture.filename);
  try {
    const insert = db.prepare(
      "INSERT INTO periods(company_id,month,status,revision) VALUES('Y',?,'closed',1)",
    );
    for (let month = 1; month <= 12; month++) insert.run(`2025-${String(month).padStart(2, "0")}`);
    db.prepare("UPDATE periods SET status='closed' WHERE company_id='Y'").run();
    const update = db.prepare("UPDATE periods SET status=? WHERE company_id='Y' AND month=?");
    for (const [month, status] of Object.entries(annualStatuses)) update.run(status, month);
  } finally {
    db.close();
  }
}

/** The months counted in `priorPeriods`, enumerated with the condition from the task book. */
export function blockingPriorMonths(
  filename: string,
  company: string,
  month: string,
  annual: boolean,
) {
  const start = annual ? `${month.slice(0, 4)}-01` : month;
  const db = new Database(filename, { readonly: true });
  try {
    const rows = db
      .prepare(
        "SELECT month FROM periods WHERE company_id=? AND month<? AND (status='open' OR (month<? AND status<>'closed')) ORDER BY month",
      )
      .all(company, month, start) as { month: string }[];
    return rows.map((row) => row.month);
  } finally {
    db.close();
  }
}

export async function getChecklist(fixture: Fixture, company: string, month: string) {
  const response = await fetch(
    `${fixture.base}/api/v1/periods/close-checklist?${new URLSearchParams({ company, month })}`,
  );
  expect(response.status).toBe(200);
  return closeChecklistSchema.parse(await response.json());
}

export async function previewBlockers(fixture: Fixture, company: string, month: string) {
  const response = await fetch(`${fixture.base}/api/v1/periods/${month}/close-preview`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ company, revision: 1, commandId: randomUUID() }),
  });
  expect(response.status).toBe(200);
  return closePreviewSchema.parse(await response.json()).blockers;
}
