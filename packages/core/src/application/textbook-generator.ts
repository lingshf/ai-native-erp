import type { Company, ReportGroup } from "@erp/core/domain";
import { textbooks, textbookScenarios, type JournalCycleScenario } from "@erp/core/textbook";
import type { JournalService } from "./journals.ts";
import type { MasterDataService, MasterDataStore } from "./master-data.ts";

/** FAMA-02b (D842): the fixed name of every generated teaching-sample company. */
export const textbookCompanyName = "教学样例公司 / Textbook sample company";
const codePattern = /^TB(\d{2,})$/u;

export interface TextbookSample {
  readonly id: string;
  readonly title: string;
  readonly month: string;
  readonly steps: number;
  readonly references: readonly { readonly book: string; readonly chapters: readonly string[] }[];
}

const bookTitle = (id: string) => textbooks.find((book) => book.id === id)?.title ?? id;
const sampleSummary = (sample: JournalCycleScenario): TextbookSample => ({
  id: sample.id,
  title: sample.title,
  month: sample.company.month,
  steps: sample.steps.length,
  references: sample.references.map(({ book, chapters }) => ({ book: bookTitle(book), chapters })),
});

/** The next free `TBnn` code after every existing one; never reuses a code. */
export function nextTextbookCode(codes: readonly string[]): string {
  const used = codes.map((code) => Number(codePattern.exec(code)?.[1] ?? 0));
  return `TB${String(Math.max(0, ...used) + 1).padStart(2, "0")}`;
}

/**
 * FAMA-02b (D842, D841): creates a new sandbox company, then posts every teaching sample through
 * the same application services a user drives (save → preview → confirm). It never overwrites or
 * deletes a company, and leaves the month open so the learner can close it. Two calls, so a caller
 * still knows the new code when posting fails after the company was committed (D856 ⑪).
 */
export class TextbookGeneratorService {
  private readonly store: MasterDataStore;
  private readonly masterData: MasterDataService;
  private readonly journals: JournalService;
  private readonly id: () => string;
  constructor(
    store: MasterDataStore,
    masterData: MasterDataService,
    journals: JournalService,
    tools: { id(): string },
  ) {
    this.store = store;
    this.masterData = masterData;
    this.journals = journals;
    this.id = () => tools.id();
  }
  catalogue(): Promise<{ samples: readonly TextbookSample[] }> {
    return Promise.resolve({ samples: textbookScenarios.map(sampleSummary) });
  }
  async create(): Promise<Company> {
    const { month: _, name: __, ...settings } = textbookScenarios[0].company;
    const code = nextTextbookCode(await this.companyCodes());
    return this.masterData.createCompany({
      code,
      name: textbookCompanyName,
      ...settings,
      sandbox: true,
    });
  }
  /** Posts every sample into `company`, which `create` just returned; the posted sample ids. */
  async postSamples(company: string): Promise<{ samples: readonly string[] }> {
    for (const sample of textbookScenarios) await this.post(company, sample);
    return { samples: textbookScenarios.map((sample) => sample.id) };
  }
  private companyCodes(): Promise<string[]> {
    return this.store.read(async (repo) => {
      const codes: string[] = [];
      let cursor: string | null = null;
      do {
        const page = await repo.companies({ limit: 500, ...(cursor ? { cursor } : {}) });
        codes.push(...page.items.map((company) => company.code));
        cursor = page.nextCursor;
      } while (cursor);
      return codes;
    });
  }
  private async post(company: string, sample: JournalCycleScenario) {
    for (const account of sample.accounts)
      await this.masterData.saveAccount(
        company,
        {
          ...account,
          reportGroup: account.reportGroup as ReportGroup,
          purpose: "general",
          controlModule: null,
          manualAllowed: true,
          active: true,
        },
        0,
      );
    for (const step of sample.steps) {
      const draft = await this.journals.save(company, {
        id: this.id(),
        revision: 0,
        sourceRef: `TEXTBOOK:${sample.id}:${step.id}`,
        date: step.date,
        memo: step.description,
        kind: step.kind,
        operation: "journal",
        originalId: null,
        headerDimensions: {},
        lines: step.lines.map((line) => ({ ...line, dimensions: {}, suspense: null })),
      });
      const { fingerprint } = await this.journals.preview(company, draft);
      await this.journals.confirm({
        company,
        draftId: draft.id,
        revision: draft.revision,
        fingerprint,
        idempotencyKey: this.id(),
        confirmation: "POST",
      });
    }
  }
}
