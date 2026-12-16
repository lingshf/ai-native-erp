import type { ComponentProps } from "react";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import {
  type TextbookCatalogueDto,
  type TextbookGeneratedDto,
  type TextbookSampleGroup,
  textbookSampleGroups,
} from "@erp/core/contracts/demo-textbook";
import { MessageBar } from "../ui/components/index.tsx";
import type { CompanyKey, CompanyText } from "../ui/company-labels.ts";
import { type RowShared, TextbookSampleRow } from "./textbook-sample-row.tsx";
import { generateFailureText, useGenerateTextbook, useTextbookCatalogue } from "./use-companies.ts";
import { type Blocked, useTextbookHost } from "./use-textbook-host.ts";

/** The notice every disabled "Open" is described by (TBLINK-01, D960). */
const NOTICE = "textbook-notice";
/** The table's columns, which section and chapter headers span. */
const COLUMNS = 5;

/** "TB04（FA-1、FA-3、MA-4）、TB05（FA-2）、TB06（MA-3）" — what one generation created. */
function generatedList({ companies }: TextbookGeneratedDto, t: CompanyText) {
  const separator = t("tb.separator");
  return companies
    .map(({ company, samples }) =>
      t("tb.generatedItem", { code: company.code, samples: samples.join(separator) }),
    )
    .join(separator);
}

/** The codes hosting each sample, highest first (the catalogue lists hosts highest first). */
function hostsBySample(catalogue: TextbookCatalogueDto | undefined) {
  const hosts = new Map<string, string[]>();
  for (const { company, samples } of catalogue?.hosts ?? [])
    for (const sample of samples) hosts.set(sample, [...(hosts.get(sample) ?? []), company]);
  return hosts;
}

/**
 * FAMA-02b (D842), FAMA-09 (D880): one click creates the next three sandbox `TBnn` companies that
 * together hold all seven samples. The table lists every sample with the company holding it, the
 * page it opens (a calculator prefilled) and "✦ Explain this example" (scope `scenario`).
 */
export function TextbookSamples({
  companies,
  generated,
  ...shared
}: RowShared & { companies: readonly CompanyDto[]; generated: (company: CompanyDto) => void }) {
  const { t } = shared;
  const catalogue = useTextbookCatalogue();
  const hosts = hostsBySample(catalogue.data);
  const { selected, active, away, blocked, more } = useTextbookHost(companies, catalogue);
  // MA-4's row opens its highest host (hosts are highest first), so that host decides the hint (D886).
  const legacy = catalogue.data?.hosts.find(({ samples }) => samples.includes("MA-4"))?.legacy;
  return (
    <section className="card textbook-samples" aria-labelledby="textbook-title">
      <GenerateSamples generated={generated} t={t} />
      {blocked && (
        <TextbookNotice
          blocked={blocked}
          code={selected ?? ""}
          retry={() => void catalogue.refetch()}
          more={more}
          t={t}
        />
      )}
      {companies.length === 0 && <p className="empty-state">{t("tb.none")}</p>}
      <div className="grid-wrap">
        <table className="grid textbook-table" aria-label={t("tb.list")}>
          <thead>
            <tr>
              <th scope="col">{t("tb.sample")}</th>
              <th scope="col">{t("tb.chapters")}</th>
              <th scope="col">{t("tb.host")}</th>
              <th scope="col">{t("co.open")}</th>
              <th scope="col">{t("tb.explainColumn")}</th>
            </tr>
          </thead>
          {bySection(textbookSampleGroups(catalogue.data?.samples ?? [])).map(
            ([section, groups]) => (
              <SampleSection
                key={section}
                section={section}
                groups={groups}
                hosts={hosts}
                row={{ active, legacy, blocked: blocked && NOTICE, away, ...shared }}
              />
            ),
          )}
        </table>
      </div>
    </section>
  );
}

/** The props every sample row shares, apart from the sample and its hosts. */
type RowProps = Omit<ComponentProps<typeof TextbookSampleRow>, "sample" | "hosts">;

/** The groups of each section, sections in the order the groups come (D1257 ①). */
function bySection(groups: readonly TextbookSampleGroup[]) {
  const sections = new Map<string, TextbookSampleGroup[]>();
  for (const group of groups)
    sections.set(group.section, [...(sections.get(group.section) ?? []), group]);
  return [...sections];
}

const sectionNames: Readonly<Record<string, CompanyKey>> = {
  FA: "tb.sectionFa",
  MA: "tb.sectionMa",
};

/**
 * UI-20 (D1257 ②): one section — a `tbody` with its `h4` title and sample count — then one `tbody`
 * per chapter, headed by the chapter as written in the textbook (or "Other chapters").
 */
function SampleSection({
  section,
  groups,
  hosts,
  row,
}: {
  section: string;
  groups: readonly TextbookSampleGroup[];
  hosts: ReadonlyMap<string, string[]>;
  row: RowProps;
}) {
  const { t } = row;
  const name = sectionNames[section];
  const count = groups.reduce((sum, { samples }) => sum + samples.length, 0);
  return (
    <>
      <tbody className="textbook-section">
        <tr>
          <th scope="rowgroup" colSpan={COLUMNS}>
            <h4 className="textbook-section-title">
              {t("tb.sectionCount", { section: name ? t(name) : section, count })}
            </h4>
          </th>
        </tr>
      </tbody>
      {groups.map(({ chapter, samples }) => (
        <tbody key={chapter ?? ""} className="textbook-chapter">
          <tr>
            <th scope="rowgroup" colSpan={COLUMNS} className="textbook-chapter-title">
              {chapter ?? t("tb.otherChapter")}
            </th>
          </tr>
          {samples.map((sample) => (
            <TextbookSampleRow
              key={sample.id}
              sample={sample}
              hosts={hosts.get(sample.id) ?? []}
              {...row}
            />
          ))}
        </tbody>
      ))}
    </>
  );
}

/** The title, and the button generating the next three sample companies with what it created or why not. */
function GenerateSamples({
  generated,
  t,
}: {
  generated: (company: CompanyDto) => void;
  t: CompanyText;
}) {
  const generate = useGenerateTextbook();
  return (
    <>
      <div className="textbook-head">
        <div>
          <h3 id="textbook-title">{t("tb.title")}</h3>
          <p className="ui-hint">{t("tb.description")}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          disabled={generate.isPending}
          onClick={() =>
            generate.mutate(undefined, {
              onSuccess: ({ companies: [first] }) => first && generated(first.company),
            })
          }
        >
          {generate.isPending ? t("tb.generating") : t("tb.generate")}
        </button>
      </div>
      {generate.isError && (
        <MessageBar tone="danger" role="alert">
          {generateFailureText(generate.error, t)}
        </MessageBar>
      )}
      {generate.isSuccess && (
        <MessageBar tone="success" role="status">
          {t("tb.generated", { list: generatedList(generate.data, t) })}
        </MessageBar>
      )}
    </>
  );
}

/**
 * TBLINK-01 (D960): one sentence above the catalogue while no sample may link, and the way out —
 * loading (none), a `?company=` not on the pages loaded so far (load the next page), one no page has
 * (focus the app bar's company select), or a failed read (retry). Only the last two are errors.
 * The sentence alone carries the id every disabled "Open" is described by.
 */
function TextbookNotice({
  blocked,
  code,
  retry,
  more,
  t,
}: {
  blocked: Blocked;
  code: string;
  retry: () => void;
  more: () => void;
  t: CompanyText;
}) {
  const error = blocked === "missing" || blocked === "failed";
  const choose = () => document.getElementById("workspace-company")?.focus();
  // Each state's sentence, then its button's label and action (none while loading).
  const notices: Record<Blocked, [sentence: string, label?: string, run?: () => void]> = {
    loading: [t("tb.loadingCompany")],
    unlisted: [t("tb.unlistedCompany", { code }), t("master.loadMore"), more],
    missing: [t("tb.missingCompany", { code }), t("tb.chooseCompany"), choose],
    failed: [t("master.error"), t("master.retry"), retry],
  };
  const [sentence, label, run] = notices[blocked];
  return (
    <MessageBar tone={error ? "danger" : "info"} role={error ? "alert" : "status"}>
      <span id={NOTICE}>{sentence}</span>{" "}
      {run && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={run}>
          {label}
        </button>
      )}
    </MessageBar>
  );
}
