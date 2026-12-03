-- AI-10 (D870; design/tasks/AI-NATIVE-epic.md §AI-10). A user-reported "AI drafted" label: a saved
-- document the user filled from an AI candidate and reviewed. Not audit evidence. One insert-only
-- row per labelled document, written in the document's own transaction; no foreign key because the
-- kinds live in different tables, so the write path guarantees the document exists. The labelled
-- tables are already insert-only, so none is rebuilt. Editable journal drafts carry the flag inline.
CREATE TABLE ai_document_origins (
  company_id TEXT NOT NULL,
  document_kind TEXT NOT NULL CHECK(document_kind IN('journal','tradeInvoice','tradeOrder','tradeQuote')),
  document_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY(company_id,document_kind,document_id)
) WITHOUT ROWID;
CREATE TRIGGER ai_document_origins_no_update BEFORE UPDATE ON ai_document_origins BEGIN SELECT RAISE(ABORT,'immutable ai document origin'); END;
CREATE TRIGGER ai_document_origins_no_delete BEFORE DELETE ON ai_document_origins BEGIN SELECT RAISE(ABORT,'immutable ai document origin'); END;
ALTER TABLE journal_drafts ADD COLUMN ai_filled INTEGER NOT NULL DEFAULT 0 CHECK(ai_filled IN(0,1));
