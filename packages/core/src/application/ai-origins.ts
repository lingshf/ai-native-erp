// AI-10 (D870): the user-reported "AI drafted" label of a saved document. Not audit evidence: the
// server cannot tell whether the content really came from an AI candidate. Written only on a save,
// in the document's own transaction; the first write of a document decides it, replays never change it.
export type AiDocumentKind = "journal" | "tradeInvoice" | "tradeOrder" | "tradeQuote";

export interface AiOriginRepository {
  aiOrigin(company: string, kind: AiDocumentKind, documentId: string): Promise<boolean>;
  insertAiOrigin(
    company: string,
    kind: AiDocumentKind,
    documentId: string,
    at: string,
  ): Promise<void>;
}

export type AiLabelled<T> = T & { readonly aiFilled: boolean };

/** `value` with the label of document `kind`/`documentId`. */
export async function withAiOrigin<T extends object>(
  repo: Pick<AiOriginRepository, "aiOrigin">,
  company: string,
  kind: AiDocumentKind,
  documentId: string,
  value: T,
): Promise<AiLabelled<T>> {
  return { ...value, aiFilled: await repo.aiOrigin(company, kind, documentId) };
}

/** Labels a document on its first write, inside that write's transaction. */
export async function recordAiOrigin(
  repo: Pick<AiOriginRepository, "insertAiOrigin">,
  company: string,
  kind: AiDocumentKind,
  documentId: string,
  at: string,
  aiFilled: boolean | undefined,
): Promise<void> {
  if (aiFilled === true) await repo.insertAiOrigin(company, kind, documentId, at);
}
