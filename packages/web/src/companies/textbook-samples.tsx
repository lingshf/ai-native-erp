import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TextbookCatalogueDto, TextbookGeneratedDto } from "@erp/core/contracts/demo-textbook";
import { MessageBar } from "../ui/components/index.tsx";
import type { CompanyText } from "../ui/company-labels.ts";
import { type RowShared, TextbookSampleRow } from "./textbook-sample-row.tsx";
import { generateFailureText, useGenerateTextbook, useTextbookCatalogue } from "./use-companies.ts";
import { type Blocked, useTextbookHost } from "./use-textbook-host.ts";

/** The notice every disabled "Open" is described by (TBLINK-01, D960). */
const NOTICE = "textbook-notice";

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
  const generate = useGenerateTextbook();
  const hosts = hostsBySample(catalogue.data);
  const { selected, active, blocked } = useTextbookHost(companies, catalogue);
  // MA-4's row opens its highest host (hosts are highest first), so that host decides the hint (D886).
  const legacy = catalogue.data?.hosts.find(({ samples }) => samples.includes("MA-4"))?.legacy;
  return (
    <section className="card textbook-samples" aria-labelledby="textbook-title">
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
      <TextbookNotice
        blocked={blocked}
        code={selected}
        retry={() => void catalogue.refetch()}
        t={t}
      />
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
          <tbody>
            {(catalogue.data?.samples ?? []).map((sample) => (
              <TextbookSampleRow
                key={sample.id}
                sample={sample}
                hosts={hosts.get(sample.id) ?? []}
                active={active}
                legacy={legacy}
                blocked={blocked && NOTICE}
                {...shared}
              />
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * TBLINK-01 (D960): one sentence above the catalogue while no sample may link — loading, a
 * `?company=` no company has (focus moves to the app bar's company select), or a failed read.
 */
function TextbookNotice({
  blocked,
  code,
  retry,
  t,
}: {
  blocked: Blocked | undefined;
  code: string | null;
  retry: () => void;
  t: CompanyText;
}) {
  const action = (name: "tb.chooseCompany" | "master.retry", onClick: () => void) => (
    <button type="button" className="btn btn-secondary btn-sm" onClick={onClick}>
      {t(name)}
    </button>
  );
  return (
    <div id={NOTICE}>
      {blocked === "loading" && (
        <MessageBar tone="info" role="status">
          {t("tb.loadingCompany")}
        </MessageBar>
      )}
      {blocked === "missing" && (
        <MessageBar tone="danger" role="alert">
          {t("tb.missingCompany", { code: code ?? "" })}{" "}
          {action("tb.chooseCompany", () => document.getElementById("workspace-company")?.focus())}
        </MessageBar>
      )}
      {blocked === "failed" && (
        <MessageBar tone="danger" role="alert">
          {t("master.error")} {action("master.retry", retry)}
        </MessageBar>
      )}
    </div>
  );
}
