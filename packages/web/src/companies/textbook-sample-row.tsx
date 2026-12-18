import { Link } from "react-router-dom";
import type { TextbookSampleDto } from "@erp/core/contracts/demo-textbook";
import { InterpretButton } from "../ai-interpret/interpret-button.tsx";
import { Badge } from "../ui/components/index.tsx";
import type { CompanyText } from "../ui/company-labels.ts";
import type { Language } from "../ui/index.ts";

export type RowShared = { t: CompanyText; teaching: boolean; language: Language };

/**
 * `?company=<code>` (codes are URL-safe) added to a path, plus `sample=<id>` for a calculator's
 * prefilled deep link, and `view=<view>&month=<month>` for a sample that opens on one view of its
 * month (FA-5, D922 ⑩; FA-3 and FA-4, D936). TBLINK-01 (D960): never without its company.
 */
function sampleLink({ route, kind, id, view, month }: TextbookSampleDto, company: string) {
  const query = [
    `company=${company}`,
    kind === "calculator" && `sample=${id}`,
    view && `view=${view}&month=${month}`,
  ].filter(Boolean);
  return `${route}?${query.join("&")}`;
}

/** The notice saying why no sample may link yet: its element id and its sentence. */
type RowNotice = { id: string; sentence: string };

/**
 * FAMA-09 (D880): one sample of the catalogue — its chapters, the company holding it (the
 * highest-numbered host; all of them on demand), the page it opens and "✦ Explain this example".
 * `hosts` are the codes hosting a ledger sample, highest first; `active` is the sandbox a
 * calculator's explanation and link use; `legacy` flags MA-4 in a pre-FAMA-09 company (D886).
 * TBLINK-01 (D960): while `notice` says why no company is known yet, or the row has no company,
 * "Open" is a disabled button described by the notice or the row's hint, and the ✦ is blocked
 * (D1110, D1277) with that same sentence as its reason; `away` is an existing `?company=` that is
 * not a sample company, which a calculator's hint names.
 */
export function TextbookSampleRow({
  sample,
  hosts,
  active,
  legacy,
  notice,
  away,
  t,
  teaching,
  language,
}: RowShared & {
  sample: TextbookSampleDto;
  hosts: readonly string[];
  active: string | undefined;
  legacy: boolean | undefined;
  notice: RowNotice | undefined;
  away: string | undefined;
}) {
  const calculator = sample.kind === "calculator";
  const company = notice ? undefined : calculator ? active : hosts[0];
  const hint = `tb-hint-${sample.id}`;
  const hintText = calculator && away ? t("tb.notSample", { code: away }) : t("tb.noHost");
  return (
    <tr>
      <SampleName sample={sample} t={t} />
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
        {legacy && sample.id === "MA-4" && <span className="ui-hint">{t("tb.noBudget")}</span>}
      </td>
      <td>
        <OpenSample sample={sample} company={company} describedBy={notice?.id ?? hint} t={t} />
      </td>
      <td>
        <InterpretButton
          key={company ? `${company}:${sample.id}` : `blocked:${sample.id}`}
          target={{
            company: company ?? "",
            month: sample.month,
            scope: { kind: "scenario", sample: sample.id },
          }}
          teaching={teaching}
          language={language}
          label={t("tb.explain")}
          blocked={company ? undefined : (notice?.sentence ?? hintText)}
        />
        {!company && !notice && (
          <span id={hint} className="ui-hint">
            {hintText}
          </span>
        )}
      </td>
    </tr>
  );
}

/** The sample's id and title, and what it opens: a calculator or a month of ledger steps. */
function SampleName({ sample, t }: { sample: TextbookSampleDto; t: CompanyText }) {
  return (
    <th scope="row">
      <strong>
        {sample.id} · {sample.title}
      </strong>
      <span className="ui-hint">
        {sample.kind === "calculator"
          ? t("tb.calculator")
          : t("tb.steps", { month: sample.month, steps: sample.steps })}
      </span>
    </th>
  );
}

/** The highest-numbered host as a switch link; the others behind a disclosure. */
function HostCell({ hosts, t }: { hosts: readonly string[]; t: CompanyText }) {
  const [first, ...others] = hosts;
  if (!first) return <span className="ui-hint">{t("tb.noHost")}</span>;
  const link = (code: string) => (
    <Link key={code} to={`?company=${code}`}>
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

/** TBLINK-01 (D960): a link once `company` is known, else a disabled button described by `describedBy`. */
function OpenSample({
  sample,
  company,
  describedBy,
  t,
}: {
  sample: TextbookSampleDto;
  company: string | undefined;
  describedBy: string;
  t: CompanyText;
}) {
  const name = `${t("co.open")} ${sample.id}`;
  return company ? (
    <Link className="btn btn-subtle btn-sm" to={sampleLink(sample, company)} aria-label={name}>
      {t("co.open")}
    </Link>
  ) : (
    <button
      type="button"
      className="btn btn-subtle btn-sm"
      disabled
      aria-label={name}
      aria-describedby={describedBy}
    >
      {t("co.open")}
    </button>
  );
}
