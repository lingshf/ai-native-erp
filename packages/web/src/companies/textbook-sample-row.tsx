import { Link } from "react-router-dom";
import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { TextbookSampleDto } from "@erp/core/contracts/demo-textbook";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { Badge } from "../ui/components/index.tsx";
import type { CompanyText } from "../ui/company-labels.ts";
import type { Language } from "../ui/index.ts";

export type RowShared = { t: CompanyText; teaching: boolean; language: Language };

/** `?company=<code>` added to a path, plus `sample=<id>` for a calculator's prefilled deep link. */
function sampleLink(sample: TextbookSampleDto, company: string | undefined) {
  const search = new URLSearchParams();
  if (company) search.set("company", company);
  if (sample.kind === "calculator") search.set("sample", sample.id);
  const query = search.toString();
  return query ? `${sample.route}?${query}` : sample.route;
}

/**
 * Companies generated before FAMA-09 are named exactly the textbook company name, without the
 * "：<sample company>" suffix (D886); they host FA-1 but have no MA-4 budget rows.
 */
const isLegacy = (company: CompanyDto | undefined) => !!company && !company.name.includes("：");

/**
 * FAMA-09 (D880): one sample of the catalogue — its chapters, the company holding it (the
 * highest-numbered host; all of them on demand), the page it opens and "✦ Explain this example".
 * `hosts` are the codes hosting a ledger sample, highest first; `active` is the sandbox a
 * calculator's explanation and link use.
 */
export function TextbookSampleRow({
  sample,
  hosts,
  active,
  companies,
  t,
  teaching,
  language,
}: RowShared & {
  sample: TextbookSampleDto;
  hosts: readonly string[];
  active: string | undefined;
  companies: readonly CompanyDto[];
}) {
  const calculator = sample.kind === "calculator";
  const company = calculator ? active : hosts[0];
  const legacy = sample.id === "MA-4" && isLegacy(companies.find((item) => item.code === company));
  return (
    <tr>
      <th scope="row">
        <strong>
          {sample.id} · {sample.title}
        </strong>
        <span className="ui-hint">
          {calculator
            ? t("tb.calculator")
            : t("tb.steps", { month: sample.month, steps: sample.steps })}
        </span>
      </th>
      <td>
        <ul className="textbook-chapters">
          {sample.references.map(({ book, chapters }) => (
            <li key={book}>
              {book}: {chapters.join("; ")}
            </li>
          ))}
        </ul>
      </td>
      <td>
        {calculator ? (
          <Badge tone="info">{t("tb.noData")}</Badge>
        ) : (
          <HostCell hosts={hosts} t={t} />
        )}
        {legacy && <span className="ui-hint">{t("tb.noBudget")}</span>}
      </td>
      <td>
        <Link
          className="btn btn-subtle btn-sm"
          to={sampleLink(sample, company)}
          aria-label={t("tb.openSample", { sample: sample.id })}
        >
          {t("tb.open")}
        </Link>
      </td>
      <td>
        {company ? (
          <InterpretButton
            key={`${company}:${sample.id}`}
            target={{
              company,
              month: sample.month,
              scope: { kind: "scenario", sample: sample.id },
            }}
            teaching={teaching}
            language={language}
            label={t("tb.explain")}
          />
        ) : (
          <>
            <button type="button" className="btn btn-secondary" disabled>
              ✦ {t("tb.explain")}
            </button>
            <span className="ui-hint">{t("tb.noHost")}</span>
          </>
        )}
      </td>
    </tr>
  );
}

/** The highest-numbered host as a switch link; the others behind a disclosure. */
function HostCell({ hosts, t }: { hosts: readonly string[]; t: CompanyText }) {
  const [first, ...others] = hosts;
  if (!first) return <span className="ui-hint">{t("tb.noHost")}</span>;
  const link = (code: string) => (
    <Link key={code} to={`?company=${encodeURIComponent(code)}`}>
      {code}
    </Link>
  );
  return (
    <>
      {link(first)}
      {others.length > 0 && (
        <details className="textbook-hosts">
          <summary>{t("tb.allHosts", { count: hosts.length })}</summary>
          <p>{hosts.map(link)}</p>
        </details>
      )}
    </>
  );
}
