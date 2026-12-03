import type { AiDocumentKind, AiOriginRepository } from "@erp/core/application";
import type { Connection } from "./types.ts";

// AI-10 (D870): one primary-key row per labelled document (034, insert-only).
export function aiOriginRepository(db: Pick<Connection, "query">): AiOriginRepository {
  return {
    async aiOrigin(company, kind, documentId) {
      const rows = await db.query(
        "SELECT 1 FROM ai_document_origins WHERE company_id=? AND document_kind=? AND document_id=?",
        [company, kind, documentId],
      );
      return rows.length === 1;
    },
    async insertAiOrigin(company, kind, documentId, at) {
      await db.query(
        "INSERT INTO ai_document_origins(company_id,document_kind,document_id,created_at) VALUES(?,?,?,?)",
        [company, kind, documentId, at],
      );
    },
  };
}

/**
 * A SELECT expression, 1 or 0, for whether the document `company`.`documentId` (SQL expressions of
 * the outer query) is labelled; a primary-key lookup per row.
 */
export const aiFilledColumn = (kind: AiDocumentKind, company: string, documentId: string) =>
  `EXISTS(SELECT 1 FROM ai_document_origins ao WHERE ao.company_id=${company} AND ao.document_kind='${kind}' AND ao.document_id=${documentId}) AS ai_filled`;

export const aiFilled = (row: Record<string, unknown>): boolean => Number(row.ai_filled) === 1;
