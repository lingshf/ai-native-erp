import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TextbookSampleDto } from "@erp/core/contracts/demo-textbook";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { MessageBar } from "../ui/components/index.tsx";
import type { CompanyText } from "../ui/company-labels.ts";
import type { Language } from "../ui/index.ts";
import { generateFailureText, useGenerateTextbook, useTextbookCatalogue } from "./use-companies.ts";

type Shared = { t: CompanyText; teaching: boolean; language: Language };

/**
 * FAMA-02b (D842, D848): one click creates the next sandbox TBnn with every sample posted; each
 * sample of each teaching-sample company has "✦ Have AI explain this example" (scope `scenario`).
 */
export function TextbookSamples({
  companies,
  generated,
  ...shared
}: Shared & { companies: readonly CompanyDto[]; generated: (company: CompanyDto) => void }) {
  const { t } = shared;
  const catalogue = useTextbookCatalogue();
  const generate = useGenerateTextbook();
  const samples = catalogue.data?.samples ?? [];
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
            generate.mutate(undefined, { onSuccess: (data) => generated(data.company) })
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
          {t("tb.generated", {
            code: generate.data.company.code,
            count: generate.data.samples.length,
          })}
        </MessageBar>
      )}
      {catalogue.isError && (
        <MessageBar tone="danger" role="alert">
          {t("master.error")}
        </MessageBar>
      )}
      {companies.length === 0 ? (
        <p className="empty-state">{t("tb.none")}</p>
      ) : (
        companies.map((company) => (
          <SampleCompany key={company.code} company={company} samples={samples} {...shared} />
        ))
      )}
    </section>
  );
}

function SampleCompany({
  company,
  samples,
  t,
  teaching,
  language,
}: Shared & { company: CompanyDto; samples: readonly TextbookSampleDto[] }) {
  return (
    <section className="textbook-company" aria-label={t("tb.company", { code: company.code })}>
      <h4>{t("tb.company", { code: company.code })}</h4>
      <ul>
        {samples.map((sample) => (
          <li key={sample.id}>
            <div className="textbook-sample">
              <strong>
                {sample.id} · {sample.title}
              </strong>
              <span className="ui-hint">
                {t("tb.steps", { month: sample.month, steps: sample.steps })}
                {" · "}
                {t("tb.references", {
                  books: sample.references.map((reference) => reference.book).join("; "),
                })}
              </span>
            </div>
            <InterpretButton
              key={`${company.code}:${sample.id}`}
              target={{
                company: company.code,
                month: sample.month,
                scope: { kind: "scenario", sample: sample.id },
              }}
              teaching={teaching}
              language={language}
              label={t("tb.explain")}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
