import type { ReactNode } from "react";
import type {
  ActivityCostingRole,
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
  /** GL-COST-03: the activity row (from 1) a cost pool line credits. */
  readonly activity?: number | null;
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

/** GL-COST-03 §1: an activity costing line's origin. */
export const activityOrigin =
  ({ t }: Pick<Shown, "t">) =>
  (role: ActivityCostingRole): ReactNode =>
    t(`costing.activityOrigin.${role}`);

/** The journal lines in §2's order: role, account (code and name), debit, credit; teaching adds each line's origin. */
export function PostingLines<Role extends CostingLineRole>({
  lines,
  origin,
  teaching,
  caption,
  language,
  t,
  activities,
}: Shown & {
  lines: readonly ShownLine<Role>[];
  origin: (role: Role) => ReactNode;
  teaching: boolean;
  caption: string;
  /** GL-COST-03: activity names, so each cost pool line says which activity it closes. */
  activities?: readonly string[];
}) {
  const roleText = ({ role, activity }: ShownLine<Role>) => {
    const text = t(`costing.role.${role as CostingLineRole}`);
    const name = activity ? activities?.[activity - 1] : undefined;
    return name ? `${text} · ${name}` : text;
  };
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
          {lines.map((line, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a line is its position; cost pools repeat a role.
            <tr key={index}>
              <th scope="row">{roleText(line)}</th>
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
