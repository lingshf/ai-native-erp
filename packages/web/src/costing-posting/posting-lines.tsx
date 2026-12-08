import type { ReactNode } from "react";
import type {
  CostingLineRole,
  CostingRole,
  ProcessCostingRole,
} from "@erp/core/contracts/costing-posting";
import type { JobCostingFigures } from "@erp/core/contracts/job-costing";
import { decimalText } from "../management/page-text.ts";
import type { Language } from "../ui/labels.ts";
import type { CostingText } from "./costing-labels.ts";
import "./costing-posting.css";

export interface ShownLine<Role extends CostingLineRole = CostingLineRole> {
  readonly role: Role;
  readonly account: string;
  readonly name?: string | undefined;
  readonly debit: string;
  readonly credit: string;
}
type Shown = { language: Language; t: CostingText };
type Difference = Pick<JobCostingFigures, "overheadDifference" | "differenceEffect">;

/** Under line 3: how the under- or over-applied overhead reaches cost of goods sold (§1, AC11). */
function DifferenceNote({ figures, language, t }: Shown & { figures: Difference }) {
  const amount = decimalText(figures.overheadDifference.replace(/^-/u, ""), language);
  return (
    <small className="costing-difference">
      {t(`costing.difference.${figures.differenceEffect}`, { amount })}
    </small>
  );
}

/** A job costing line's origin; under cost of goods sold, how the overhead difference reaches it. */
export const jobOrigin =
  ({ figures, language, t }: Shown & { figures: Difference }) =>
  (role: CostingRole): ReactNode => (
    <>
      {t(`costing.origin.${role}`)}
      {role === "costOfGoodsSold" && (
        <>
          <br />
          <DifferenceNote figures={figures} language={language} t={t} />
        </>
      )}
    </>
  );

/** GL-COST-02 §1: a process costing line's origin; the rounding note sits in the summary instead. */
export const processOrigin =
  ({ t }: Pick<Shown, "t">) =>
  (role: ProcessCostingRole): ReactNode =>
    t(`costing.processOrigin.${role}`);

/** The journal lines in §2's order: role, account (code and name), debit, credit; teaching adds each line's origin. */
export function PostingLines<Role extends CostingLineRole>({
  lines,
  origin,
  teaching,
  caption,
  language,
  t,
}: Shown & {
  lines: readonly ShownLine<Role>[];
  origin: (role: Role) => ReactNode;
  teaching: boolean;
  caption: string;
}) {
  const roleKey = (role: CostingLineRole) => `costing.role.${role}` as const;
  const amount = (value: string) => (value === "0.00" ? "" : decimalText(value, language));
  return (
    <div className="grid-wrap">
      <table className="grid costing-lines">
        <caption>{caption}</caption>
        <thead>
          <tr>
            <th scope="col">{t("costing.line.role")}</th>
            <th scope="col">{t("costing.line.account")}</th>
            <th scope="col" className="num">
              {t("costing.line.debit")}
            </th>
            <th scope="col" className="num">
              {t("costing.line.credit")}
            </th>
            {teaching && <th scope="col">{t("costing.line.origin")}</th>}
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.role}>
              <th scope="row">{t(roleKey(line.role))}</th>
              <td>{line.name ? `${line.account} · ${line.name}` : line.account}</td>
              <td className="num">{amount(line.debit)}</td>
              <td className="num">{amount(line.credit)}</td>
              {teaching && <td>{origin(line.role)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
