import type { CompanyDto } from "@erp/core/contracts/master-data";
import type { Language } from "../ui/index.ts";
import { CompanySwitcher } from "../companies/company-switcher.tsx";
import { LoadMoreButton } from "./load-more-button.tsx";
import type { T } from "./types.ts";

export function CompanySelector({
  items,
  company,
  locked,
  hasNextPage,
  onSelect,
  onLoadMore,
  t,
  language,
}: {
  items: CompanyDto[];
  company: CompanyDto | undefined;
  locked: boolean;
  hasNextPage: boolean;
  onSelect: (code: string) => void;
  onLoadMore: () => void;
  t: T;
  language: Language;
}) {
  return (
    <>
      <CompanySwitcher
        id="ledger-company"
        label={t("master.company")}
        language={language}
        companies={items}
        value={company?.code ?? ""}
        disabled={locked}
        onChange={onSelect}
      />
      {hasNextPage && <LoadMoreButton onClick={onLoadMore} t={t} />}
    </>
  );
}
