import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Badge } from "../ui/components/index.tsx";
import type { TaxPosition as Position, TaxReconciliation as Reconciliation } from "./tax-api.ts";
import { Problem, type TaxPage } from "./tax-parts.tsx";

/** Payable and carried-forward credits, named in words (never by colour), and the ledger check. */
export function PositionSection({
  page,
  position,
  reconciliation,
}: {
  page: TaxPage;
  position: Position;
  reconciliation: UseQueryResult<Reconciliation>;
}) {
  const { t, money } = page;
  const credits = position.credits.filter((credit) => credit.remainingMinor > 0);
  return (
    <section aria-labelledby="tax-position-title">
      <h3 id="tax-position-title">{t("tax.position")}</h3>
      <p>
        {t("tax.position.payable")} {money(position.payableMinor)}
        {" | "}
        {t("tax.position.credit")}{" "}
        {credits.length === 0
          ? money(0)
          : credits
              .map((credit) => `${credit.taxPeriod} ${money(credit.remainingMinor)}`)
              .join("; ")}
      </p>
      {reconciliation.isError && (
        <Problem
          page={page}
          error={reconciliation.error}
          onRetry={() => reconciliation.refetch()}
        />
      )}
      {reconciliation.data && <Agreement page={page} reconciliation={reconciliation.data} />}
    </section>
  );
}

function Agreement({ page, reconciliation }: { page: TaxPage; reconciliation: Reconciliation }) {
  const { t, company } = page;
  if (reconciliation.balanced) return <Badge tone="success">{t("tax.reconcile.ok")}</Badge>;
  const differing = reconciliation.accounts.filter((row) => row.differenceMinor !== 0);
  return (
    <p>
      <Badge tone="warning">{t("tax.reconcile.diff", { count: differing.length })}</Badge>{" "}
      {differing.map((row) => (
        <Link
          key={row.account}
          to={`/ledger?${new URLSearchParams({ company: company.code, account: row.account })}`}
        >
          {row.account}
        </Link>
      ))}
    </p>
  );
}
