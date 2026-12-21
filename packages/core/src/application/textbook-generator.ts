import { type Company, DomainError } from "@erp/core/domain";
import {
  type TextbookCatalogueEntry,
  type TextbookHostSample,
  fa1ServiceCycle,
  fa2Merchandising,
  fa37EmployeeCompensation,
  ma3Allocation,
  textbookCatalogue,
  textbooks,
} from "@erp/core/textbook";
import type { MasterDataStore, MasterDataRepository } from "./master-data.ts";
import {
  postFa1,
  postFa37,
  postMa3,
  type TextbookSegmentLedger,
} from "./textbook-generator-samples.ts";
import { postFa2, type TextbookTradeLedger } from "./textbook-generator-trade.ts";

/** FAMA-02b (D842): the name of every generated company; FAMA-09 adds "：<sample company>". */
export const textbookCompanyName = "教学样例公司 / Textbook sample company";
const codePattern = /^TB(\d{2,})$/u;
const textbookNumber = (code: string) => Number(codePattern.exec(code)?.[1] ?? 0);
/** FAMA-09 (D880): the catalogue lists at most this many host companies, highest code first. */
export const textbookHostLimit = 200;

export interface TextbookSample {
  readonly id: string;
  readonly title: string;
  readonly month: string;
  readonly kind: TextbookCatalogueEntry["kind"];
  readonly route: TextbookCatalogueEntry["route"];
  readonly view?: TextbookCatalogueEntry["view"];
  readonly steps: number;
  readonly references: readonly { readonly book: string; readonly chapters: readonly string[] }[];
}
export interface TextbookHost {
  readonly company: string;
  readonly samples: readonly string[];
  /** Generated before FAMA-09: named exactly `textbookCompanyName`, so no MA-4 budget (D886). */
  readonly legacy: boolean;
}
export type TextbookGeneratorDeps = Omit<TextbookTradeLedger & TextbookSegmentLedger, "id">;

const bookTitle = (id: string) => textbooks.find((book) => book.id === id)?.title ?? id;
const sampleSummary = (sample: TextbookCatalogueEntry): TextbookSample => ({
  id: sample.id,
  title: sample.title,
  month: sample.month,
  kind: sample.kind,
  route: sample.route,
  ...(sample.view && { view: sample.view }),
  steps: sample.steps.length,
  references: sample.references.map(({ book, chapters }) => ({ book: bookTitle(book), chapters })),
});
const refs = (sample: string, steps: readonly { readonly id: string }[]) =>
  steps.map((step) => `TEXTBOOK:${sample}:${step.id}`);
/** Each posted sample's company settings, and the journal source refs that mark its host. */
const hostSamples = {
  "FA-1": { company: fa1ServiceCycle.company, markers: refs("FA-1", fa1ServiceCycle.steps) },
  "FA-2": { company: fa2Merchandising.company, markers: refs("FA-2", [fa2Merchandising.opening]) },
  "MA-3": { company: ma3Allocation.company, markers: refs("MA-3", ma3Allocation.steps) },
  "FA-37": {
    company: fa37EmployeeCompensation.company,
    markers: refs("FA-37", fa37EmployeeCompensation.steps),
  },
} as const;
const hostOrder = Object.keys(hostSamples) as TextbookHostSample[];
type HostLedger = TextbookSegmentLedger & TextbookTradeLedger;
/** How each host company's samples are posted. */
const posters: Readonly<
  Record<TextbookHostSample, (ledger: HostLedger, company: string) => Promise<void>>
> = { "FA-1": postFa1, "FA-2": postFa2, "MA-3": postMa3, "FA-37": postFa37 };
const hostedBy = (host: TextbookHostSample) =>
  textbookCatalogue.filter((sample) => sample.host === host).map((sample) => sample.id);
const companyName = (host: TextbookHostSample) =>
  `${textbookCompanyName}：${hostSamples[host].company.name}`;

/** The next free `TBnn` code after every existing one; never reuses a code. */
export function nextTextbookCode(codes: readonly string[]): string {
  return `TB${String(Math.max(0, ...codes.map(textbookNumber)) + 1).padStart(2, "0")}`;
}

async function allCompanies(repo: MasterDataRepository): Promise<Company[]> {
  const companies: Company[] = [];
  let cursor: string | null = null;
  do {
    const page = await repo.companies({ limit: 500, ...(cursor ? { cursor } : {}) });
    companies.push(...page.items);
    cursor = page.nextCursor;
  } while (cursor);
  return companies;
}

/** The samples `company` hosts, from its posted `TEXTBOOK:` journals (D880). */
export async function textbookHostedSamples(repo: MasterDataRepository, company: string) {
  for (const host of hostOrder)
    for (const marker of hostSamples[host].markers)
      if (await repo.journalSourceExists(company, marker)) return hostedBy(host);
  return [];
}

/**
 * FAMA-02b (D842, D841), FAMA-09 (D880): creates new sandbox companies and posts the teaching
 * samples into them through the same application services a user drives (save → preview →
 * confirm). It never overwrites or deletes a company, and leaves the month open so the learner
 * can close it. Two calls per company, so a caller still knows the new code when posting fails
 * after the company was committed (D856 ⑪).
 */
export class TextbookGeneratorService {
  private readonly store: MasterDataStore;
  private readonly deps: TextbookGeneratorDeps;
  private readonly id: () => string;
  constructor(store: MasterDataStore, deps: TextbookGeneratorDeps, tools: { id(): string }) {
    this.store = store;
    this.deps = deps;
    this.id = () => tools.id();
  }
  /** All seven samples, and the sandbox `TBnn` companies with the samples each hosts. */
  catalogue(): Promise<{ samples: readonly TextbookSample[]; hosts: readonly TextbookHost[] }> {
    return this.store.read(async (repo) => {
      const sandboxes = (await allCompanies(repo))
        .filter((company) => company.sandbox && codePattern.test(company.code))
        .sort((a, b) => textbookNumber(b.code) - textbookNumber(a.code))
        .slice(0, textbookHostLimit);
      const hosts: TextbookHost[] = [];
      for (const { code, name } of sandboxes)
        hosts.push({
          company: code,
          samples: await textbookHostedSamples(repo, code),
          legacy: name === textbookCompanyName,
        });
      return { samples: textbookCatalogue.map(sampleSummary), hosts };
    });
  }
  /** A new empty sandbox company for `host`, named after its sample company. */
  async create(host: TextbookHostSample = "FA-1"): Promise<Company> {
    const { month: _, name: __, ...settings } = hostSamples[host].company;
    const codes = await this.store.read(async (repo) =>
      (await allCompanies(repo)).map((company) => company.code),
    );
    return this.deps.masterData.createCompany({
      code: nextTextbookCode(codes),
      name: companyName(host),
      ...settings,
      sandbox: true,
    });
  }
  /** Posts the samples of the company `create` just returned; the sample ids it now hosts. */
  async postSamples(company: string): Promise<{ samples: readonly string[] }> {
    const owner = await this.store.read((repo) => repo.company(company));
    const host = hostOrder.find((candidate) => owner?.name === companyName(candidate));
    if (!host) throw new DomainError("INVALID_INPUT");
    await posters[host]({ ...this.deps, id: this.id }, company);
    return { samples: hostedBy(host) };
  }
}

/** The posted samples in the order POST creates their companies (D880). */
export const textbookHostOrder: readonly TextbookHostSample[] = hostOrder;
