import type { JournalRepository } from "@erp/core/application";
import { StorageError } from "@erp/core/application/storage";
import { journalDraftSchema } from "@erp/core/contracts/journals";
import { journalDates } from "@erp/core/domain";
import { json } from "./journal-rows.ts";
import type { Connection } from "./types.ts";

export function journalDraftStore(
  db: Connection,
): Pick<
  JournalRepository,
  "journalDraft" | "journalDraftAiFilled" | "saveJournalDraft" | "deleteJournalDraft"
> {
  return {
    async journalDraft(company, id) {
      const rows = await db.query("SELECT data FROM journal_drafts WHERE company_id=? AND id=?", [
        company,
        id,
      ]);
      if (!rows[0]) return null;
      const draft = journalDraftSchema.parse(json(rows[0].data));
      return { ...draft, ...journalDates(draft) };
    },
    async journalDraftAiFilled(company, id) {
      const rows = await db.query(
        "SELECT ai_filled FROM journal_drafts WHERE company_id=? AND id=?",
        [company, id],
      );
      return Number(rows[0]?.ai_filled) === 1;
    },
    // AI-10 (D870): saving with `aiFilled` sets the label and a later ordinary save keeps it; a
    // resave as a reversal or replacement clears it, since derived output is never labelled.
    async saveJournalDraft(company, draft, expected, aiFilled = false) {
      const values = [
        draft.revision,
        draft.sourceRef,
        draft.date,
        draft.memo,
        draft.operation,
        JSON.stringify(draft),
        Number(aiFilled),
        company,
        draft.id,
      ];
      if (expected === 0)
        await db.query(
          "INSERT INTO journal_drafts(revision,source_ref,accounting_date,memo,operation,data,ai_filled,company_id,id) VALUES(?,?,?,?,?,?,?,?,?)",
          values,
        );
      else if (
        (
          await db.query(
            "UPDATE journal_drafts SET revision=?,source_ref=?,accounting_date=?,memo=?,operation=?,data=?,ai_filled=CASE WHEN ? THEN max(ai_filled,?) ELSE 0 END WHERE company_id=? AND id=? AND revision=? RETURNING id",
            [
              ...values.slice(0, 6),
              Number(draft.operation === "journal"),
              ...values.slice(6),
              expected,
            ],
          )
        ).length !== 1
      )
        throw new StorageError("CONFLICT");
    },
    async deleteJournalDraft(company, id, expected) {
      if (
        (
          await db.query(
            "DELETE FROM journal_drafts WHERE company_id=? AND id=? AND revision=? RETURNING id",
            [company, id, expected],
          )
        ).length !== 1
      )
        throw new StorageError("CONFLICT");
    },
  };
}
