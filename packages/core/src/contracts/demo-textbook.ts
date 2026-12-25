import { z } from "zod";
import { companySchema } from "./master-data.ts";

// FAMA-02b (D842): `/api/v1/demo/textbook`. A subpath export (D814): it stays out of the barrel
// and the first screen. The web app cannot import `@erp/core/textbook`, so GET serves the
// catalogue it shows; POST creates one new sandbox company with every sample posted.
// FAMA-09 (D880): all seven samples, each with its kind and page; the catalogue also says which
// sandbox `TBnn` companies host which samples; POST creates three companies (four from FA-37, D1304).
const sampleId = z.string().regex(/^[A-Z]{2,4}-\d{1,2}$/u);
export const textbookSampleSchema = z.strictObject({
  id: sampleId,
  title: z.string().min(1).max(200),
  month: z.string().regex(/^\d{4}-(?:0[1-9]|1[0-2])$/u),
  kind: z.enum(["ledger", "calculator"]),
  route: z.enum([
    "/journals",
    "/trade-reports",
    "/reports",
    "/management/cvp",
    "/management/variance",
    "/management/budget",
    "/management/segments",
    // FAMA-12 (D905 ⑥): MA-5 and MA-6, added together; nothing else may change this list.
    "/management/flexible-budget",
    "/management/capital-budgeting",
    // FAMA-87 (D1332): MA-40 joins MA-6's capital budgeting group; after MA-6.
    "/management/project-sensitivity",
    // FAMA-97 (D1362): MA-45 joins MA-40's group; after MA-40's page.
    "/management/unequal-life-projects",
    // FAMA-14 (D922 ⑩): FA-5's page and MA-7's, added together; FAMA-14 is the only editor.
    "/ledger-reports",
    "/management/activity-costing",
    // FAMA-16 (D938): FA-6's page and MA-8's, added together; FAMA-16 is the only editor.
    "/bank-reconciliation",
    "/management/process-costing",
    // FAMA-18 (D946): FA-7's page and MA-9's, added together; FAMA-18 is the only editor.
    "/bad-debt-allowance",
    "/management/special-order",
    // FAMA-20 (D957): FA-8's page and MA-10's, added together; FAMA-20 is the only editor.
    "/inventory-costing",
    "/management/make-or-buy",
    // FAMA-22 (D978): FA-9's page and MA-11's, added together; FAMA-22 is the only editor.
    "/inventory-write-down",
    "/management/keep-or-drop",
    // FAMA-24 (D992): MA-12's page and FA-10's, added together; FAMA-24 is the only editor.
    "/management/product-mix",
    "/profit-appropriation",
    // FAMA-26 (D1007): MA-13's page alone; FAMA-26 is the only editor in S46.
    "/management/investment-center",
    // FAMA-27 (D1017): MA-14's page alone; FAMA-27 is the only editor in S47.
    "/management/transfer-pricing",
    // FAMA-28 (D1025): FA-11's page alone; FAMA-28 is the only editor in S48.
    "/deferred-tax",
    // FAMA-29 (D1031): MA-15's page alone; FAMA-29 is the only editor after FAMA-28.
    "/management/job-costing",
    // FAMA-30 (D1042): FA-12's page alone; FAMA-30 holds the FA shared surface until it merges.
    "/equity-method",
    // FAMA-79 (D1315): FA-39's page, in its own business combination group; beside FA-12's.
    "/business-combination",
    // FAMA-86 (D1331): FA-42's page, in the long-term equity investment group with FA-12.
    "/equity-method-transition",
    // FAMA-31 (D1046): FA-13's page alone; FAMA-31 holds the FA shared surface until it merges.
    "/consolidation-elimination",
    // FAMA-32 (D1047): FA-14's page alone; appended after FA-13.
    "/lease-liability",
    // FAMA-33 (D1055): FA-15's page alone; appended after FA-14.
    "/debt-investment",
    // FAMA-34 (D1059): FA-16's page alone; appended after FA-15.
    "/fvoci-debt",
    // FAMA-35 (D1068): FA-17's page alone; appended after FA-16.
    "/fair-value-investment",
    // FAMA-82 (D1321): FA-40's page, in its own fair value measurement group; after FA-17's.
    "/fair-value-measurement",
    // FAMA-36 (D1070): FA-18's page alone; appended after FA-17.
    "/expected-credit-loss",
    // FAMA-37 (D1077): FA-19's page alone; appended after FA-18.
    "/bond-payable",
    // FAMA-38 (D1086): FA-20's page alone; appended after FA-19.
    "/fixed-asset-depreciation",
    // FAMA-39 (D1090): MA-16's page alone; appended after FA-20.
    "/management/variable-costing",
    // FAMA-41 (D1103): FA-21's page alone; appended after MA-16.
    "/revenue-recognition",
    // FAMA-42 (D1120): MA-17's page alone; appended after FA-21.
    "/management/support-allocation",
    // FAMA-43 (D1129): FA-22's page alone; appended after MA-17.
    "/intangible-assets",
    // FAMA-44 (D1130): MA-18's page alone; appended after FA-22.
    "/management/joint-products",
    // FAMA-46 (D1135): FA-23's page alone; appended after MA-18.
    "/earnings-per-share",
    // FAMA-47 (D1136): MA-19's page alone; appended after FA-23.
    "/management/cash-budget",
    // FAMA-48 (D1141): FA-24's page alone; appended after MA-19.
    "/provisions",
    // FAMA-49 (D1142): MA-20's page alone; appended after FA-24.
    "/management/economic-order-quantity",
    // FAMA-93 (D1348): MA-43 joins MA-20's group; after MA-20's page.
    "/management/safety-stock",
    // FAMA-95 (D1353): MA-44 joins MA-43's group; after MA-43's page.
    "/management/gradual-supply",
    // FAMA-50 (D1149): FA-25's page alone; appended after MA-20.
    "/borrowing-costs",
    // FAMA-51 (D1166): MA-21's page alone; appended after FA-25.
    "/management/high-low",
    // FAMA-53 (D1174): MA-22's page alone; appended after MA-21.
    "/management/sales-mix",
    // FAMA-52 (D1173): FA-26's page alone; appended after MA-22.
    "/government-grants",
    // FAMA-54 (D1183): FA-27's page alone; appended after FA-26.
    "/investment-property",
    // FAMA-55 (D1192): FA-28's page alone; appended after FA-27.
    "/asset-group-impairment",
    // FAMA-56 (D1195): MA-23's page alone; appended after FA-28.
    "/management/cost-of-capital",
    // FAMA-57 (D1213): MA-24's page alone; appended after MA-23.
    "/management/economic-value-added",
    // FAMA-60 (D1232): MA-25's page alone; appended after MA-24.
    "/management/credit-policy",
    // FAMA-61 (D1233): MA-26's page alone; appended after MA-25.
    "/management/optimal-cash-balance",
    // FAMA-81 (D1319): MA-37's page, in MA-26's group; after MA-26's page.
    "/management/short-term-financing",
    // FAMA-91 (D1341): MA-42 joins MA-37's group; after MA-37's page.
    "/management/working-capital-financing",
    // FAMA-65 (D1258): MA-27's page alone; appended after MA-26.
    "/management/financial-leverage",
    // FAMA-99 (D1365): MA-46 joins MA-27's group; after MA-27's page.
    "/management/capital-structure",
    // FAMA-68 (D1265): MA-28's page alone; appended after MA-27.
    "/management/dividend-policy",
    // FAMA-70 (D1278): MA-29's page alone; appended after MA-28.
    "/management/funding-need-forecast",
    // FAMA-80 (D1316): MA-36's page, in MA-29's group; after MA-29's page.
    "/management/sustainable-growth",
    // FAMA-89 (D1337): MA-41 joins MA-29's group; after MA-36's page.
    "/management/managerial-statement-analysis",
    // FAMA-83 (D1322): MA-38's page, the first of its own group; before bond valuation.
    "/management/portfolio-risk",
    // FAMA-71 (D1285): MA-30's page alone; appended after MA-29.
    "/management/bond-valuation",
    // FAMA-72 (D1290): MA-31's page alone; appended after MA-30.
    "/management/stock-valuation",
    // FAMA-73 (D1299): MA-32's page alone; appended after MA-31.
    "/management/enterprise-valuation",
    // FAMA-76 (D1310): MA-33's page, in the short-term decisions group; appended after MA-32.
    "/management/product-pricing",
    // FAMA-58 (D1217): FA-29's page alone; appended after MA-24.
    "/share-based-payment",
    // FAMA-84 (D1326): FA-41's page, in the employee compensation group.
    "/defined-benefit-plan",
    // FAMA-59 (D1225): FA-30's page alone; appended after FA-29.
    "/debt-restructuring",
    // FAMA-62 (D1240): FA-31's page alone; appended after FA-30.
    "/nonmonetary-exchange",
    // FAMA-63 (D1251): FA-32's page alone; appended after FA-31.
    "/fx-statement-translation",
    // FAMA-64 (D1256): FA-33's page alone; appended after FA-32.
    "/held-for-sale",
    // FAMA-66 (D1261): FA-34's page alone; appended after FA-33.
    "/subsequent-events",
    // FAMA-67 (D1263): FA-35's page alone; appended after FA-34.
    "/error-correction",
    // FAMA-69 (D1271): FA-36's page alone; appended after FA-35.
    "/accounting-policy-change",
    // FAMA-75 (D1309): FA-38's page, in the lease group; appended after FA-36.
    "/lessor-lease",
    // FAMA-88 (D1336): FA-43's page, in the lease group with FA-14 and FA-38.
    "/sale-leaseback",
    // FAMA-90 (D1340): FA-44's page, in FA-21's group 收入.
    "/variable-consideration",
    // FAMA-92 (D1347): FA-45's page, after FA-44 in group 收入.
    "/customer-loyalty-points",
    // FAMA-94 (D1352): FA-46's page, after FA-45 in group 收入.
    "/sales-with-right-of-return",
    // FAMA-96 (D1361): FA-47's page, after FA-46 in group 收入.
    "/contract-costs",
    // FAMA-98 (D1364): FA-48's page, after FA-47 in group 收入.
    "/significant-financing",
    // FAMA-77 (D1311): MA-34's page, opening the long-term financing group; appended after FA-38.
    "/management/lease-or-buy",
    // FAMA-85 (D1327): MA-39's page, in MA-34's long-term financing group; after MA-34's page.
    "/management/convertible-bond",
    // FAMA-78 (D1312): MA-35's page, in its own option valuation group; appended after MA-34.
    "/management/option-valuation",
  ]),
  /** The page's view to open on, as `?view=`: FA-5's ratios, FA-3 and FA-4's cash flow (D936). */
  view: z.enum(["ratios", "cash-flow"]).optional(),
  steps: z.number().int().min(0).max(30),
  references: z
    .array(z.strictObject({ book: z.string().max(200), chapters: z.array(z.string().max(200)) }))
    .max(10),
});
/** A sandbox company and the samples it hosts (derived from its posted `TEXTBOOK:` journals). */
export const textbookHostSchema = z.strictObject({
  company: companySchema.shape.code,
  samples: z.array(sampleId).max(20),
  /** Generated before FAMA-09 (named without a sample company): hosts MA-4 without budget rows (D886). */
  legacy: z.boolean(),
});
export const textbookCatalogueSchema = z.strictObject({
  // FAMA-45 (D1134): the cap guards the response size; it is not a product rule. UI-20 (D1257)
  // groups the page by FA / MA and chapter; at 100 samples, re-assess paging or filtering.
  samples: z.array(textbookSampleSchema).max(100),
  /** The 200 highest-numbered sandbox `TBnn` companies, highest first. */
  hosts: z.array(textbookHostSchema).max(200),
});
export const textbookGenerateSchema = z.strictObject({});
export const textbookGeneratedSchema = z.strictObject({
  companies: z
    .array(z.strictObject({ company: companySchema, samples: z.array(sampleId).min(1).max(20) }))
    .length(4),
});
export type TextbookHostDto = z.infer<typeof textbookHostSchema>;
export type TextbookSampleDto = z.infer<typeof textbookSampleSchema>;
export type TextbookCatalogueDto = z.infer<typeof textbookCatalogueSchema>;
export type TextbookGeneratedDto = z.infer<typeof textbookGeneratedSchema>;

export type TextbookSampleGroup = {
  /** The id prefix: "FA", "MA", or any other prefix the sample id pattern allows. */
  section: string;
  /** The normalized chapter, or null when the sample has no chapter to group by. */
  chapter: string | null;
  samples: TextbookSampleDto[];
};

export type TextbookSampleSection = {
  section: string;
  /** The samples in all of the section's groups. */
  count: number;
  groups: TextbookSampleGroup[];
};

/** Each section's books, most preferred first, matched by title prefix (UI-20, D1257 ①). */
const preferredBooks: Readonly<Record<string, readonly string[]>> = {
  FA: ["《会计》", "《财务成本管理》"],
  MA: ["《财务成本管理》", "《会计》"],
};
const sectionOrder = Object.keys(preferredBooks);
const chapterNumber = /^第\s*[0-9〇一二三四五六七八九十百]+\s*章\s*/u;
const trailingNote = /（[^（）]*）$/u;

const sectionOf = (sample: TextbookSampleDto) => sample.id.slice(0, sample.id.indexOf("-"));

/** "第二章 存货（期末计量）" → "存货"; null when nothing is left. */
function normalizeChapter(chapter: string) {
  return chapter.replace(chapterNumber, "").replace(trailingNote, "").trim() || null;
}

/** The first chapter of the section's preferred book, else the other one, else the first reference. */
function chapterOf(sample: TextbookSampleDto, section: string) {
  const { references } = sample;
  const preferred = (preferredBooks[section] ?? [])
    .map((title) => references.find(({ book }) => book.startsWith(title)))
    .find(Boolean);
  const chapter = (preferred ?? references[0])?.chapters[0];
  return chapter === undefined ? null : normalizeChapter(chapter);
}

/** Section rank: FA, MA, then other prefixes in first-appearance order. */
function rankSections(sections: readonly string[]) {
  const known = (section: string) => sectionOrder.indexOf(section);
  const rank = (section: string) => (known(section) >= 0 ? known(section) : sectionOrder.length);
  return [...sections].sort((a, b) => rank(a) - rank(b));
}

/**
 * UI-20 (D1257 ①): the catalogue grouped by section (id prefix), then by chapter within each section.
 * Groups keep their first appearance within a section and samples keep catalogue order; every sample
 * appears exactly once.
 */
export function textbookSampleSections(
  samples: readonly TextbookSampleDto[],
): TextbookSampleSection[] {
  const sections = new Map<string, Map<string | null, TextbookSampleDto[]>>();
  for (const sample of samples) {
    const section = sectionOf(sample);
    const chapters = sections.get(section) ?? new Map<string | null, TextbookSampleDto[]>();
    sections.set(section, chapters);
    const chapter = chapterOf(sample, section);
    chapters.set(chapter, [...(chapters.get(chapter) ?? []), sample]);
  }
  return rankSections([...sections.keys()]).map((section) => {
    const chapters = [...(sections.get(section) ?? [])];
    return {
      section,
      count: chapters.reduce((sum, [, grouped]) => sum + grouped.length, 0),
      groups: chapters.map(([chapter, grouped]) => ({ section, chapter, samples: grouped })),
    };
  });
}

/** The groups of {@link textbookSampleSections}, section by section. */
export function textbookSampleGroups(samples: readonly TextbookSampleDto[]): TextbookSampleGroup[] {
  return textbookSampleSections(samples).flatMap(({ groups }) => groups);
}
