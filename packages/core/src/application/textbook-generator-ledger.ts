// FAMA-09 (D880, D884): what every generated sample company shares — its accounts and its
// journals, each saved, previewed and confirmed like a user's (D841).
import type { DimensionMap, JournalDraft, ReportGroup } from "@erp/core/domain";
import type { TextbookAccount } from "@erp/core/textbook";
import type { JournalService } from "./journals.ts";
import type { MasterDataService } from "./master-data.ts";

export interface TextbookLedger {
  readonly masterData: MasterDataService;
  readonly journals: JournalService;
  readonly id: () => string;
}
type ControlModule = "AR" | "AP" | "TAX" | "INVENTORY" | null;
/** One journal the generator posts; `sourceRef` is `TEXTBOOK:<sample>:<step>` (D880). */
export interface TextbookJournal {
  readonly sourceRef: string;
  readonly date: string;
  readonly description: string;
  readonly kind: JournalDraft["kind"];
  readonly lines: readonly {
    readonly account: string;
    readonly debit: string;
    readonly credit: string;
    readonly dimensions?: DimensionMap;
  }[];
}

/** Saves `accounts`; a module control account is a `control` account no journal may post to. */
export async function saveTextbookAccounts(
  { masterData }: TextbookLedger,
  company: string,
  accounts: readonly (TextbookAccount & { readonly controlModule?: ControlModule })[],
) {
  for (const { controlModule = null, ...account } of accounts)
    await masterData.saveAccount(
      company,
      {
        ...account,
        reportGroup: account.reportGroup as ReportGroup,
        purpose: controlModule ? "control" : "general",
        controlModule,
        manualAllowed: !controlModule,
        active: true,
      },
      0,
    );
}

/** Saves `journal` as a draft, previews it and confirms the previewed fingerprint. */
export async function postTextbookJournal(
  { journals, id }: TextbookLedger,
  company: string,
  journal: TextbookJournal,
) {
  const draft = await journals.save(company, {
    id: id(),
    revision: 0,
    sourceRef: journal.sourceRef,
    date: journal.date,
    memo: journal.description,
    kind: journal.kind,
    operation: "journal",
    originalId: null,
    headerDimensions: {},
    lines: journal.lines.map(({ dimensions = {}, ...line }) => ({
      ...line,
      dimensions,
      suspense: null,
    })),
  });
  const { fingerprint } = await journals.preview(company, draft);
  await journals.confirm({
    company,
    draftId: draft.id,
    revision: draft.revision,
    fingerprint,
    idempotencyKey: id(),
    confirmation: "POST",
  });
}
